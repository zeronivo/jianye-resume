# 简页 · Jianye Resume

[![CI](https://github.com/zeronivo/jianye-resume/actions/workflows/ci.yml/badge.svg)](https://github.com/zeronivo/jianye-resume/actions/workflows/ci.yml)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

本地单页简历编辑器。只处理一份当前草稿，支持手动编辑、DeepSeek 结构化导入、A4 PDF 和 Word 导出。

![简页编辑器的双栏预览，使用虚构的前端开发简历](docs/preview.png)

## 快速开始

安装 [Node.js 24 LTS](https://nodejs.org/)（含 npm）。可直接[下载源码 ZIP](https://github.com/zeronivo/jianye-resume/archive/refs/heads/main.zip) 并解压，也可以使用 Git 克隆仓库。已下载 ZIP 的用户只需在解压后的项目目录执行最后两行。

```sh
git clone https://github.com/zeronivo/jianye-resume.git
cd jianye-resume
npm ci
npm start
```

Windows 也可以直接双击「启动简历.bat」。首次启动会安装依赖。服务仅绑定本机，访问 http://127.0.0.1:3000 ，保留终端窗口，按 Ctrl+C 停止。端口可用 PORT 环境变量修改。设置 NO_OPEN=1 可禁用 Windows 启动时打开浏览器。

PDF 导出依次尝试 Playwright Chromium、Edge、Chrome。如果都不可用，启动脚本会尝试联网安装 Chromium。Linux 可能还需要系统字体及浏览器运行库。排版使用本机字体，缺失的字体会回退。编辑器预览是连续纸面，PDF 按 A4 自动分页。Word 是可编辑文档，换行和分页可能不同。

## 编辑与数据

- 首页包含示例。点击「清空重填」从空白简历开始，点击左侧个人信息填写姓名。拖动点阵手柄调整章节顺序，个人信息固定显示在页首。
- 当前草稿自动保存到同一浏览器、同一地址的 IndexedDB。清理网站数据、使用隐私窗口或切换端口可能导致草稿不可见。请及时导出。撤销替换会回到操作前的快照，包括放弃之后的修改。
- 手动编辑、文件提取、导出均在本机完成。只导入可信文件。支持 UTF-8 TXT、Markdown、DOCX 和有文字层的 PDF，文件上限 5 MB，PDF 至多 50 页。扫描件请先自行转文字。
- 点击设置，填写自己的 DeepSeek API Key，或在启动前设置 DEEPSEEK_API_KEY。网页输入的密钥只保留在本地服务进程内存中，重启失效。不要向仓库提交密钥和私人简历。
- 测试连接和主动解析会调用官方 DeepSeek 接口并可能收费。解析发送的是弹窗内的全部文本（最多 30000 字），可先移除联系方式。确认填充前请核对结果，特别是姓名、时间及项目指标。未编辑的示例在首次确认导入后清空。已有草稿仅替换选中的同名模块。

## 开发与验证

Vue 3、TypeScript、Pinia、Tiptap、Dexie 和 Fastify。前端入口为 src/App.vue，模型校验与提示词见 schema.mjs，导出与预览共享 paper.mjs 和 src/paper.css。

- npm run check 检查类型
- npm test 验证模型结果校验、预览转义
- npm run build 生成 dist
- npm run test:ui 在构建后执行，使用本地 31987 端口和独立浏览器上下文验证编辑、导入和导出。AI 响应为模拟数据，不产生 API 费用。

## 参与项目

欢迎提交 [Issue](https://github.com/zeronivo/jianye-resume/issues) 或阅读[贡献指南](CONTRIBUTING.md)。发现安全问题请参阅[安全说明](SECURITY.md)。项目按 [MIT 许可证](LICENSE) 发布。
