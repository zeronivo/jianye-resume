import { execFileSync, spawn } from "node:child_process";
import { browser } from "./export.mjs";
try {
  const b = await browser();
  await b.close();
} catch {
  console.log(
    "未检测到可用的 Chromium、Edge 或 Chrome，正在安装 PDF 导出组件…",
  );
  try {
    execFileSync(
      process.execPath,
      ["node_modules/playwright/cli.js", "install", "chromium", "--only-shell"],
      { stdio: "inherit" },
    );
  } catch {
    console.warn(
      "安装未成功，仍可编辑和导出 Word。可稍后执行 npx playwright install chromium",
    );
  }
}
const { default: app } = await import("./server.mjs");
if (process.platform === "win32" && !process.env.NO_OPEN)
  spawn("explorer.exe", [app.listeningOrigin], {
    windowsHide: true,
    stdio: "ignore",
  }).on("error", () =>
    console.log("请手动在浏览器访问 " + app.listeningOrigin),
  );
