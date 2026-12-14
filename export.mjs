import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  TabStopType,
  ExternalHyperlink,
} from "docx";
import { html, variables } from "./paper.mjs";
export async function browser() {
  for (const opts of [{}, { channel: "msedge" }, { channel: "chrome" }]) {
    try {
      return await chromium.launch(opts);
    } catch {}
  }
  throw Error("未找到可用浏览器，请执行 npx playwright install chromium");
}
const css = readFileSync(new URL("./src/paper.css", import.meta.url), "utf8");
export async function pdf({ rows, style: s }) {
  const instance = await browser();
  try {
    const page = await instance.newPage({ javaScriptEnabled: false });
    await page.route("**/*", (route) => route.abort());
    await page.setContent(
      '<!doctype html><meta charset="utf-8"><style>' +
        css +
        "@page{size:A4;margin:" +
        s.margin +
        'mm}</style><main class="paper" style=\'' +
        variables(s) +
        "'>" +
        html(rows) +
        "</main>",
    );
    return await page.pdf({ preferCSSPageSize: true, printBackground: true });
  } finally {
    await instance.close();
  }
}
export function word({ rows, style: s }) {
  const mm = (n) => Math.round((n * 1440) / 25.4);
  const m = mm(s.margin);
  const children = rows.map(({ kind, runs, date, prefix }) => {
    const heading = kind === "section";
    const bold = ["section", "name", "title"].includes(kind);
    const size = Math.round(
      2 * (heading ? s.heading : kind === "name" ? 22 : s.size),
    );
    const font = s.font;
    const parts = prefix
      ? [new TextRun({ text: prefix + "  ", font, size })]
      : [];
    for (const r of runs) {
      r.text.split("\n").forEach((text, i) => {
        const run = new TextRun({
          text,
          font,
          size,
          bold: bold || r.bold,
          italics: r.italic,
          strike: r.strike,
          underline: r.underline || r.href ? {} : undefined,
          break: i ? 1 : 0,
        });
        parts.push(
          r.href
            ? new ExternalHyperlink({ link: r.href, children: [run] })
            : run,
        );
      });
    }
    if (date) parts.push(new TextRun({ text: "\t" + date, font, size }));
    return new Paragraph({
      children: parts,
      keepNext: bold,
      indent: prefix ? { left: 340, hanging: 340 } : undefined,
      tabStops: [{ type: TabStopType.RIGHT, position: mm(210) - 2 * m }],
      spacing: {
        line: Math.round(240 * s.line),
        before: heading ? s.gap * 20 : kind === "title" ? 80 : 0,
        after: heading ? 80 : 0,
      },
      border: heading
        ? {
            bottom: {
              style: "single",
              size: 8,
              color: s.color.slice(1),
              space: 2,
            },
          }
        : undefined,
    });
  });
  return Packer.toBuffer(
    new Document({
      sections: [
        {
          properties: {
            page: {
              size: { width: mm(210), height: mm(297) },
              margin: { top: m, bottom: m, left: m, right: m },
            },
          },
          children,
        },
      ],
    }),
  );
}
