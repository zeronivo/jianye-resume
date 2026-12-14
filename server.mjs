import Fastify from "fastify";
import files from "@fastify/static";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { ask } from "./schema.mjs";
import { printable } from "./paper.mjs";
import { pdf, word } from "./export.mjs";
const app = Fastify({ bodyLimit: 8 * 1024 * 1024 });
const port = Number(process.env.PORT || 3000);
const host = "127.0.0.1";
const base = "http://" + host + ":" + port;
app.addHook("onRequest", async (req, reply) => {
  if (
    req.headers.host !== host + ":" + port ||
    (req.headers.origin && req.headers.origin !== base) ||
    (req.url.startsWith("/api/") && req.headers["x-jianye"] !== "1")
  )
    return reply.code(403).send({ message: "仅允许本机应用访问" });
  reply.header(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
  );
  reply.header("Cache-Control", "no-store");
});
app.setErrorHandler((e, req, reply) => {
  const msg =
    e instanceof z.ZodError
      ? "数据格式不正确"
      : e.name === "TimeoutError"
        ? "请求超时，请重试"
        : e.message === "fetch failed"
          ? "连接 DeepSeek 失败，请检查网络"
          : e.message;
  reply.code(400).send({ message: msg.slice(0, 180) });
});
await app.register(files, {
  root: fileURLToPath(new URL("./dist", import.meta.url)),
});
let settings = {
  key: process.env.DEEPSEEK_API_KEY || "",
  model: "deepseek-flash",
};
const info = () => ({ configured: !!settings.key, model: settings.model });
app.get("/api/settings", async () => info());
app.post("/api/settings", async (req) => {
  const input = z
    .object({
      action: z.enum(["clear", "save", "test"]),
      key: z.string().max(512),
      model: z.enum(["deepseek-flash", "deepseek-v4-pro"]),
    })
    .parse(req.body);
  if (input.action === "clear") {
    settings.key = "";
    return info();
  }
  const next = { model: input.model, key: input.key || settings.key };
  if (!next.key) throw Error("请填写 DeepSeek API Key");
  if (input.action === "test") return ask(next, "test", true);
  settings = next;
  return info();
});
app.post("/api/parse", async (req) => {
  if (!settings.key) throw Error("请先配置 DeepSeek API Key");
  return ask(
    settings,
    z.string().trim().min(1).max(30000).parse(req.body?.text),
  );
});
app.post("/api/extract", async (req) => {
  const { name, data } = z
    .object({ name: z.string(), data: z.string() })
    .parse(req.body);
  const buffer = Buffer.from(data, "base64");
  if (buffer.length > 5 * 1024 * 1024) throw Error("文件超过 5 MB");
  let text = "";
  if (/\.(txt|md)$/i.test(name)) text = buffer.toString("utf8");
  else if (/\.docx$/i.test(name)) {
    const mammoth = await import("mammoth");
    text = (await mammoth.extractRawText({ buffer })).value;
  } else if (/\.pdf$/i.test(name)) {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const job = pdfjs.getDocument({
      data: new Uint8Array(buffer),
      isEvalSupported: false,
      useSystemFonts: true,
    });
    try {
      const doc = await job.promise;
      if (doc.numPages > 50) throw Error("请上传 50 页以内的文件");
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const { items } = await page.getTextContent();
        text +=
          items
            .map((item) => (item.str || "") + (item.hasEOL ? "\n" : ""))
            .join("") + "\n";
      }
    } finally {
      await job.destroy();
    }
  } else throw Error("不支持的文件类型");
  if (!text.trim()) throw Error("没有提取到文字，暂不支持扫描件");
  return { text: text.trim() };
});
app.post("/api/export/pdf", async (req, reply) =>
  reply.type("application/pdf").send(await pdf(printable.parse(req.body))),
);
app.post("/api/export/docx", async (req, reply) =>
  reply
    .type(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )
    .send(await word(printable.parse(req.body))),
);
await app.listen({ host, port });
console.log("简页已启动 " + base);
export default app;
