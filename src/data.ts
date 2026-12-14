import { defineStore } from "pinia";
import { fields, titles } from "../schema.mjs";
import type { JSONContent } from "@tiptap/vue-3";
export function rich(text = ""): JSONContent {
  const content: JSONContent[] = [];
  for (const line of text.split(/\r?\n/)) {
    const bullet = /^[-•] /.test(line);
    const p = {
      type: "paragraph",
      content: line
        .replace(/^[-•] /, "")
        .split("**")
        .map((text, i) => ({
          type: "text",
          text,
          marks: i % 2 ? [{ type: "bold" }] : [],
        }))
        .filter((n) => n.text),
    };
    if (!bullet) {
      content.push(p);
      continue;
    }
    if (content.at(-1)?.type !== "bulletList")
      content.push({ type: "bulletList", content: [] });
    content.at(-1)!.content!.push({ type: "listItem", content: [p] });
  }
  return { type: "doc", content };
}
export function entry(title = "", role = "", date = "", body = "") {
  return { title, role, date, body: rich(body), id: crypto.randomUUID() };
}
export function section(name: string, item = entry()) {
  return { name, id: crypto.randomUUID(), items: [item] };
}
export const defaults = {
  font: "微软雅黑",
  size: 10.5,
  line: 1.45,
  margin: 12,
  gap: 12,
  color: "#1677ff",
  heading: 14,
};
export function initial(sample = true) {
  const profile: Record<string, string> = Object.fromEntries(
    fields.map((k) => [k, ""]),
  );
  const sections = titles.slice(0, 4).map((k) => section(k));
  if (sample) {
    Object.assign(profile, {
      姓名: "许知夏",
      求职意向: "前端开发工程师",
      邮箱: "zhixia@example.com",
      所在城市: "杭州",
    });
    sections[0].items = [
      entry(
        "",
        "",
        "",
        `- **前端基础**　熟悉 HTML、CSS 和 TypeScript，能够使用 Grid 和 Flexbox 实现响应式布局，处理常见的浏览器兼容问题。
- **框架与组件**　使用 Vue 3、Vue Router 和 Pinia 开发单页应用，能将表单校验、筛选和分页逻辑封装为可复用组件。
- **数据可视化**　使用 ECharts 绘制折线图和热力图，支持日期筛选、图表联动及数据导出。
- **工程与测试**　使用 Vite 构建项目，熟悉 Git 协作流程，能用 Vitest 和 Playwright 编写单元测试与端到端测试。`,
      ),
    ];
    sections[1].items = [
      entry(
        "栖屿数字科技有限公司",
        "前端开发实习生",
        "2026.03 - 2026.08",
        `**项目简介：** 参与连锁书店库存管理平台开发，负责门店调拨、库存盘点和异常订单查询页面。
**技术栈：** Vue 3、TypeScript、Pinia、Element Plus、Vite
**核心工作：**
- **调拨单编辑**　实现扫码添加图书、批量调整数量和库存校验，提交失败时保留填写内容，方便店员修正后重新提交。
- **查询状态管理**　将门店、日期和页码同步到地址栏，从订单详情返回时恢复筛选条件及列表位置。
- **大列表优化**　为盘点明细引入虚拟滚动，在一万行测试数据下，将首屏渲染耗时从 1.8 秒降至 420 毫秒。`,
      ),
    ];
    sections[2].items = [
      entry(
        "拾光 · 城市漫步路线规划工具",
        "独立开发",
        "2025.10 - 2026.01",
        `**项目简介：** 帮助用户在地图上收藏地点、调整游览顺序，并生成适合手机查看的行程清单。
**技术栈：** Vue 3、TypeScript、Leaflet、IndexedDB、Playwright
**项目亮点：**
- **地图与列表联动**　拖动地点卡片即可更新地图标记序号和路线连线，点击标记可定位到对应卡片。
- **离线草稿**　将行程、地点备注和排序保存到浏览器，网络中断时仍可编辑清单，刷新后自动恢复。
- **交互测试**　覆盖添加地点、调整顺序、删除和恢复草稿等操作，按桌面和手机两种视口验证页面布局。`,
      ),
    ];
    sections[3].items = [
      entry(
        "澄湖理工大学",
        "软件工程 · 本科",
        "2022.09 - 2026.06",
        "**主修课程：** 数据结构与算法、计算机网络、数据库原理、人机交互、软件测试",
      ),
    ];
  }
  return { profile, sections, style: { ...defaults } };
}
export const useResume = defineStore("resume", { state: () => initial() });
