import { browser } from "../export.mjs";
import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
await mkdir(".tools", { recursive: true });
process.env.PORT = "31987";
const { default: app } = await import("../server.mjs");
const b = await browser().catch(async (e) => {
  await app.close();
  throw e;
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 980 } });
  p.on("pageerror", (e) => console.log(e));
  p.on("dialog", (d) => d.accept());
  p.setDefaultTimeout(8000);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.goto("http://127.0.0.1:" + (process.env.PORT || 3000));
  await p.waitForSelector(".tiptap");
  await p.screenshot({ path: ".tools/ui.png" });
  for (const ext of ["pdf", "docx"]) {
    await click("导出简历");
    const [download] = await Promise.all([
      p.waitForEvent("download", { timeout: 30000 }),
      click(ext === "pdf" ? "下载 PDF" : "下载 Word"),
    ]);
    const data = (await readFile(await download.path())).toString("base64");
    const res = await p.request.post(new URL("/api/extract", p.url()).href, {
      headers: { "X-Jianye": "1" },
      data: { name: "test." + ext, data },
    });
    const result = await res.json();
    console.log(ext, result.text?.slice(0, 70) || result);
    assert(result.text?.includes("许知夏"));
    assert(result.text?.includes("澄湖理工大学"));
  }
  await click("清空重填");
  await p.locator(".grid input").first().fill("用户甲");
  await p.waitForSelector("text=已自动保存");
  await p.reload();
  await p.waitForSelector('.name:text("用户甲")');
  await click("AI 导入");
  // setInputFiles can fire before the settings request unlocks the fieldset.
  await p.locator("input[type=file]:enabled").setInputFiles({
    name: "test.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("测试简历"),
  });
  await p.waitForFunction(
    () => document.querySelector("textarea")?.value === "测试简历",
  );
  await p.route("**/api/settings", (route) =>
    route.fulfill({ json: { configured: true, model: "deepseek-flash" } }),
  );
  await p.route("**/api/parse", (route) =>
    route.fulfill({
      json: {
        profile: { 姓名: "用户乙" },
        sections: [{ name: "专业技能", items: [{ body: "- **测试** 文字" }] }],
      },
    }),
  );
  await click("关闭");
  await click("AI 导入");
  await p.fill("textarea", "测试简历");
  await click("开始解析");
  await click("确认填充");
  await p.waitForSelector('.name:text("用户乙")');
  await click("撤销替换");
  await p.waitForSelector('.name:text("用户甲")');
  console.log("UI OK");
} finally {
  await b.close();
  await app.close();
}
