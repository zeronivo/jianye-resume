<script setup lang="ts">
import { EditorContent, useEditor, type JSONContent } from "@tiptap/vue-3";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  Link2,
  Undo2,
  Redo2,
} from "lucide-vue-next";
const model = defineModel<JSONContent>({ required: true });
const editor = useEditor({
  extensions: [
    StarterKit.configure({
      link: { openOnClick: false },
      heading: false,
      codeBlock: false,
      code: false,
      horizontalRule: false,
      blockquote: false,
    }),
  ],
  content: model.value,
  onUpdate: ({ editor }) => (model.value = editor.getJSON()),
});
const buttons = [
  ["bold", "加粗", Bold, "toggleBold"],
  ["italic", "斜体", Italic, "toggleItalic"],
  ["underline", "下划线", Underline, "toggleUnderline"],
  ["strike", "删除线", Strikethrough, "toggleStrike"],
  ["bulletList", "无序列表", List, "toggleBulletList"],
  ["orderedList", "有序列表", ListOrdered, "toggleOrderedList"],
  ["link", "链接", Link2, "link"],
  ["undo", "撤销", Undo2, "undo"],
  ["redo", "重做", Redo2, "redo"],
] as const;
function run(action: string) {
  const chain: any = editor.value!.chain().focus();
  if (action === "link") {
    const url = prompt(
      "输入链接，留空移除",
      editor.value!.getAttributes("link").href || "https://",
    );
    if (url === null) return;
    if (!url) return chain.unsetLink().run();
    if (!/^(https?:\/\/|mailto:)/i.test(url))
      return alert("请使用 https://、http:// 或 mailto: 链接");
    return chain.setLink({ href: url }).run();
  }
  chain[action]().run();
}
</script>
<template>
  <div v-if="editor" class="rich">
    <div class="tools">
      <button
        v-for="[key, label, icon, action] of buttons"
        :key="key"
        :title="label"
        :class="{ active: editor.isActive(key) }"
        @click="run(action)"
      >
        <component :is="icon" />
      </button>
      <button
        @click="editor.chain().focus().unsetAllMarks().clearNodes().run()"
      >
        清除格式
      </button>
    </div>
    <EditorContent :editor="editor" /><small
      >{{ editor.getText().length }} 字</small
    >
  </div>
</template>
