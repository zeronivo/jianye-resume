# 参与简页

提交问题时请附上系统、浏览器、Node.js 版本、复现步骤、预期和实际结果。使用虚构的简历复现，删除截图中的联系方式和密钥。

1. Fork 仓库，从 main 新建分支。使用 Node.js 24 和 `npm ci` 安装依赖。
2. 每次只处理一个问题，为改动补充相应测试。运行 `npm run check`、`npm test` 和 `npm run build`。
3. 改动编辑器、导入或导出时，在本机安装 Edge、Chrome 或 Playwright Chromium 后运行 `npm run test:ui`。测试不需要 DeepSeek 密钥。
4. 提交 Pull Request，说明改动原因和验证结果。界面调整请附使用示例数据的截图。

提交的贡献按本仓库的 MIT 许可证发布。
