import { z } from "zod";
export const fonts = ["微软雅黑", "宋体", "思源黑体", "苹方"];
export const limits = {
  size: [8, 16, 0.5],
  heading: [10, 22, 1],
  line: [1, 2, 0.05],
  margin: [6, 25, 1],
  gap: [2, 28, 1],
};
const run = z.object({
  text: z.string(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  strike: z.boolean().optional(),
  underline: z.boolean().optional(),
  href: z
    .string()
    .regex(/^(https?:\/\/|mailto:)/i)
    .optional(),
});
export const printable = z.object({
  style: z.object({
    font: z.enum(fonts),
    color: z.string().regex(/^#[a-f0-9]{6}$/i),
    ...Object.fromEntries(
      Object.entries(limits).map(([k, [min, max]]) => [
        k,
        z.number().min(min).max(max),
      ]),
    ),
  }),
  rows: z
    .array(
      z.object({
        kind: z.enum(["name", "contact", "section", "title", "body"]),
        date: z.string().optional(),
        prefix: z.string().optional(),
        runs: z.array(run),
      }),
    )
    .max(5000),
});
function esc(s = "") {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
export function html(rows) {
  return rows
    .map(
      (r) =>
        '<div class="row ' +
        r.kind +
        (r.prefix ? " indent" : "") +
        '">' +
        (r.prefix ? '<span class="bullet">' + esc(r.prefix) + "</span>" : "") +
        (r.date ? '<span class="date">' + esc(r.date) + "</span>" : "") +
        (r.runs
          .map((t) => {
            let a = esc(t.text);
            if (t.bold) a = "<b>" + a + "</b>";
            if (t.italic) a = "<i>" + a + "</i>";
            if (t.strike) a = "<s>" + a + "</s>";
            if (t.underline) a = "<u>" + a + "</u>";
            if (t.href)
              a =
                '<a target="_blank" rel="noreferrer" href="' +
                esc(t.href) +
                '">' +
                a +
                "</a>";
            return a;
          })
          .join("") || "<br>") +
        "</div>",
    )
    .join("");
}
export function variables(s) {
  return (
    '--font:"' +
    s.font +
    '","Microsoft YaHei",sans-serif;--size:' +
    s.size +
    "pt;--line:" +
    s.line +
    ";--heading:" +
    s.heading +
    "pt;--gap:" +
    s.gap +
    "pt;--accent:" +
    s.color +
    ";--margin:" +
    s.margin +
    "mm"
  );
}
