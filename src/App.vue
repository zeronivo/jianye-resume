<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import Dexie from "dexie";
import draggable from "vuedraggable";
import {
  Settings,
  Sparkles,
  Download,
  ChevronDown,
  ChevronUp,
  GripVertical,
  Plus,
  Trash2,
  Palette,
  FileText,
  CircleCheck,
  RotateCcw,
  FileDown,
  Minus,
  SquarePen,
} from "lucide-vue-next";
import Editor from "./Editor.vue";
import ImportDialog from "./Import.vue";
import { initial, defaults, section, entry, useResume } from "./data";
import { titles, fields } from "../schema.mjs";
import { fonts, limits, html, variables } from "../paper.mjs";
import { rows } from "./rows";
import { api } from "./api";
import "./paper.css";
const d = useResume(),
  tab = ref("内容"),
  open = ref(""),
  modal = ref(""),
  menu = ref(""),
  save = ref(""),
  undo = ref(""),
  working = ref(false);
const zoom = ref(1),
  width = ref(0),
  canvas = ref<HTMLElement>(),
  paper = ref<HTMLElement>(),
  height = ref(1123);
const scale = computed(
  () => Math.max(0.2, (width.value - 48) / 793.7) * zoom.value,
);
const content = computed(() => rows(d.$state));
const labels = {
  size: "正文字号 (pt)",
  heading: "标题字号 (pt)",
  line: "行高",
  margin: "页边距 (mm)",
  gap: "模块间距 (pt)",
};
const db = new Dexie("jianye");
db.version(1).stores({ draft: "id" });
function snapshot() {
  return JSON.stringify(d.$state);
}
onMounted(async () => {
  new ResizeObserver(() => {
    width.value = canvas.value!.clientWidth;
    height.value = paper.value!.offsetHeight;
  }).observe(canvas.value!);
  new ResizeObserver(() => (height.value = paper.value!.offsetHeight)).observe(
    paper.value!,
  );
  try {
    const draft = await db.table("draft").get(1);
    if (draft) {
      d.$state = JSON.parse(draft.json);
      save.value = "已从本机恢复";
    } else save.value = "示例简历";
    d.$subscribe(async () => {
      save.value = "保存中…";
      try {
        await db.table("draft").put({ id: 1, json: snapshot() });
        save.value = "已自动保存 " + new Date().toTimeString().slice(0, 5);
      } catch {
        save.value = "本地保存失败";
      }
    });
  } catch {
    save.value = "无法访问本地存储";
  }
  open.value = d.sections[0]?.id || "profile";
});
function beforeImport() {
  const sample = initial();
  const strip = (d: any) =>
    JSON.stringify(d, (key, value) => (key === "id" ? undefined : value));
  backup();
  if (strip(d.$state) === strip(sample)) d.$state = initial(false);
}
function backup() {
  undo.value = snapshot();
  open.value = "";
}
function restore() {
  d.$state = JSON.parse(undo.value);
  undo.value = "";
  open.value = "";
}
function reset() {
  if (confirm("清空当前内容并开始填写？可撤销本次操作。")) {
    backup();
    d.$state = initial(false);
    open.value = "profile";
  }
}
function add(k: string) {
  menu.value = "";
  const name = k || prompt("输入模块名称")?.trim();
  if (!name) return;
  if (name === "个人信息" || d.sections.some((s) => s.name === name))
    return alert("模块已存在");
  const s = section(name);
  d.sections.push(s);
  open.value = s.id;
}
async function download(format: string) {
  menu.value = "";
  working.value = true;
  try {
    const blob = await api("export/" + format, {
      style: d.style,
      rows: content.value,
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = (d.profile.姓名 || "个人") + "简历." + format;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } catch (e: any) {
    alert(e.message);
  } finally {
    working.value = false;
  }
}
</script>
<template>
  <main
    @click="menu = ''"
    @keydown.esc="
      menu = '';
      modal = '';
    "
  >
    <nav>
      <strong
        ><svg width="34" height="34" viewBox="0 0 34 34">
          <path fill="#52a6ff" d="M2 9 32 2 12 20Z" />
          <path fill="#146bfa" d="M32 2 25 29 12 20Z" />
          <path fill="#0048ca" d="M32 2 3 31 7 17Z" /></svg
        >简页</strong
      >
      <span class="saved"><CircleCheck />{{ save }}</span>
      <button v-if="undo" @click="restore"><RotateCcw />撤销替换</button>
      <button title="模型设置" @click="modal = 'settings'">
        <Settings /><span>设置</span>
      </button>
      <button class="outline" @click="modal = 'import'">
        <Sparkles />AI 导入
      </button>
      <div class="dropdown">
        <button
          class="primary"
          :disabled="working || !content.length"
          @click.stop="menu = menu === 'export' ? '' : 'export'"
        >
          <Download />{{ working ? "导出中" : "导出简历" }}<ChevronDown />
        </button>
        <div class="pop" v-if="menu === 'export'">
          <button @click="download('pdf')"><FileDown />下载 PDF</button
          ><button @click="download('docx')"><FileText />下载 Word</button>
        </div>
      </div>
    </nav>
    <aside>
      <div class="tabs">
        <button
          v-for="k in ['内容', '样式']"
          :class="{ active: tab === k }"
          @click="tab = k"
        >
          <component :is="k === '内容' ? FileText : Palette" />{{ k }}
        </button>
      </div>
      <div class="scroll">
        <template v-if="tab === '内容'">
          <div class="between">
            <h2>简历内容</h2>
            <button class="subtle" @click="reset">清空重填</button>
            <div class="dropdown">
              <button
                class="outline"
                @click.stop="menu = menu === 'add' ? '' : 'add'"
              >
                <Plus />添加模块
              </button>
              <div class="pop" v-if="menu === 'add'">
                <button
                  v-for="k in titles.filter(
                    (t) => !d.sections.some((s) => s.name === t),
                  )"
                  @click="add(k)"
                >
                  {{ k }}</button
                ><button @click="add('')">自定义模块</button>
              </div>
            </div>
          </div>
          <draggable
            v-model="d.sections"
            item-key="id"
            handle=".grip"
            :animation="150"
          >
            <template #item="{ element: s, index }"
              ><article>
                <button class="bar" @click="open = open === s.id ? '' : s.id">
                  <GripVertical class="grip" />{{ s.name
                  }}<component :is="open === s.id ? ChevronUp : ChevronDown" />
                </button>
                <div class="inner" v-if="open === s.id">
                  <div
                    class="record"
                    v-for="(item, i) in s.items"
                    :key="item.id"
                  >
                    <div
                      v-if="
                        s.name !== '专业技能' ||
                        item.title ||
                        item.role ||
                        item.date
                      "
                      class="grid"
                    >
                      <input
                        v-model="item.title"
                        placeholder="公司 / 学校 / 项目名称"
                      /><input
                        v-model="item.role"
                        placeholder="岗位 / 专业"
                      /><input v-model="item.date" placeholder="起止时间" />
                    </div>
                    <Editor v-model="item.body" />
                    <button
                      v-if="s.items.length > 1"
                      @click="s.items.splice(i, 1)"
                    >
                      删除本条
                    </button>
                  </div>
                  <div class="actions">
                    <button
                      v-if="s.name !== '专业技能'"
                      @click="s.items.push(entry())"
                    >
                      <Plus />添加一条</button
                    ><button
                      title="删除模块"
                      @click="
                        backup();
                        d.sections.splice(index, 1);
                      "
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div></article></template
          ></draggable>
          <article>
            <button
              class="bar"
              @click="open = open === 'profile' ? '' : 'profile'"
            >
              <SquarePen />个人信息<ChevronDown />
            </button>
            <div class="inner grid" v-if="open === 'profile'">
              <label v-for="k in fields"
                >{{ k }}<input v-model="d.profile[k]"
              /></label>
            </div>
          </article>
        </template>
        <template v-else>
          <div class="between">
            <h2>排版设置</h2>
            <button class="outline" @click="d.style = { ...defaults }">
              恢复默认
            </button>
          </div>
          <label
            >字体<select v-model="d.style.font">
              <option v-for="f in fonts">{{ f }}</option>
            </select></label
          >
          <label v-for="(value, k) in labels"
            >{{ value }} <b>{{ d.style[k] }}</b><input
              type="range"
              v-model.number="d.style[k]"
              :min="limits[k][0]"
              :max="limits[k][1]"
              :step="limits[k][2]"
          /></label>
          <label>主题色<input type="color" v-model="d.style.color" /></label>
        </template>
      </div>
    </aside>
    <div class="canvas" ref="canvas">
      <div
        class="sheet"
        :style="{ width: 794 * scale + 'px', height: height * scale + 'px' }"
      >
        <div
          ref="paper"
          class="paper"
          :style="variables(d.style) + ';transform:scale(' + scale + ')'"
          v-html="html(content)"
        ></div>
      </div>
    </div>
    <div class="zoom">
      <button title="缩小" @click="zoom = Math.max(0.5, zoom - 0.1)">
        <Minus /></button
      ><button @click="zoom = 1">{{ Math.round(zoom * 100) }}%</button
      ><button title="放大" @click="zoom = Math.min(2, zoom + 0.1)">
        <Plus />
      </button>
    </div>
    <ImportDialog
      v-if="modal"
      :mode="modal"
      @apply="beforeImport"
      @close="modal = ''"
    />
  </main>
</template>
