import type { JSONContent } from "@tiptap/vue-3";
import type { initial } from "./data";
export function rows(d: ReturnType<typeof initial>) {
  const out: any[] = [];
  function add(kind: string, text: string, date = "") {
    if (text || date) out.push({ kind, runs: [{ text }], date });
  }
  add("name", d.profile.姓名);
  add(
    "contact",
    Object.entries(d.profile)
      .filter(([k, v]) => k !== "姓名" && v)
      .map(([, v]) => v)
      .join("   |   "),
  );
  function walk(node: JSONContent, prefix = "") {
    if (node.type === "paragraph") {
      const runs = (node.content || []).map((n) => {
        const has = (type: string) => n.marks?.some((m) => m.type === type);
        const href = n.marks?.find((m) => m.type === "link")?.attrs?.href;
        return {
          text: n.type === "hardBreak" ? "\n" : n.text || "",
          bold: has("bold"),
          italic: has("italic"),
          underline: has("underline"),
          strike: has("strike"),
          href: /^(https?:\/\/|mailto:)/i.test(href) ? href : undefined,
        };
      });
      out.push({ kind: "body", runs, prefix });
    } else
      node.content?.forEach((n, i) =>
        walk(
          n,
          node.type === "bulletList"
            ? "•"
            : node.type === "orderedList"
              ? String(i + 1) + "."
              : i === 0
                ? prefix
                : "",
        ),
      );
  }
  for (const s of d.sections) {
    const start = out.length;
    add("section", s.name);
    for (const item of s.items) {
      add(
        "title",
        [item.title, item.role].filter(Boolean).join("  ·  "),
        item.date,
      );
      walk(item.body);
    }
    if (
      !out
        .slice(start + 1)
        .some((r) => r.date || r.runs.some((a: any) => a.text.trim()))
    )
      out.splice(start);
  }
  return out;
}
