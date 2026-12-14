<script setup lang="ts">
import { ref, onMounted } from "vue";
import { X, Upload, Settings2 } from "lucide-vue-next";
import { api } from "./api";
import { entry, section, useResume } from "./data";
const props = defineProps<{ mode: string }>();
const emit = defineEmits(["close", "apply"]);
const page = ref(props.mode),
  key = ref(""),
  model = ref("deepseek-flash"),
  configured = ref(false),
  text = ref(""),
  status = ref(""),
  busy = ref(false),
  result = ref<any>(),
  chosen = ref<string[]>([]);
const d = useResume();
async function task(fn: () => Promise<void>) {
  if (busy.value) return;
  busy.value = true;
  status.value = "";
  try {
    await fn();
  } catch (e: any) {
    status.value = e.message;
  } finally {
    busy.value = false;
  }
}
function switchTo(p: string) {
  status.value = "";
  page.value = p;
}
onMounted(() =>
  task(async () => {
    const s = await api("settings");
    configured.value = s.configured;
    model.value = s.model;
  }),
);
function config(action: string) {
  task(async () => {
    const s = await api("settings", {
      model: model.value,
      key: key.value.trim(),
      action,
    });
    if (action === "test") {
      status.value = "连接正常";
      return;
    }
    configured.value = s.configured;
    key.value = "";
    status.value = s.configured ? "配置已保存" : "已清除密钥";
    if (props.mode === "import" && s.configured) switchTo("import");
  });
}
function upload(event: Event) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0];
  if (!file) return;
  input.value = "";
  task(async () => {
    if (file.size > 5 * 1024 * 1024) throw Error("文件不能超过 5 MB");
    const data = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(",")[1]);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    text.value = (await api("extract", { name: file.name, data })).text;
  });
}
function parse() {
  task(async () => {
    const r = await api("parse", { text: text.value });
    result.value = r;
    chosen.value = r.sections.map((s: any) => s.name);
    if (Object.values(r.profile).some(Boolean))
      chosen.value.unshift("个人信息");
    switchTo("review");
  });
}
function apply() {
  emit("apply");
  const r = result.value;
  if (chosen.value.includes("个人信息")) d.profile = r.profile;
  for (const s of r.sections) {
    if (!chosen.value.includes(s.name)) continue;
    const replacement = section(s.name);
    replacement.items = s.items.map((i: any) =>
      entry(i.title, i.role, i.date, i.body),
    );
    const index = d.sections.findIndex((x) => x.name === s.name);
    if (index < 0) d.sections.push(replacement);
    else d.sections.splice(index, 1, replacement);
  }
  emit("close");
}
</script>
<template>
  <div class="overlay" @click.self="!busy && emit('close')">
    <section role="dialog" aria-modal="true">
      <header>
        <h2>
          {{
            page === "settings"
              ? "模型设置"
              : page === "review"
                ? "确认导入内容"
                : "AI 智能导入"
          }}
        </h2>
        <button title="关闭" @click="emit('close')"><X /></button>
      </header>
      <fieldset :disabled="busy">
        <template v-if="page === 'settings'">
          <label
            >DeepSeek API Key
            <a
              href="https://platform.deepseek.com/api_keys"
              target="_blank"
              rel="noreferrer"
              >获取密钥 ↗</a
            >
            <input
              type="password"
              autocomplete="off"
              v-model="key"
              :placeholder="configured ? '已配置，留空沿用原密钥' : 'sk-…'"
          /></label>
          <label
            >模型<select v-model="model">
              <option>deepseek-flash</option>
              <option>deepseek-v4-pro</option>
            </select></label
          >
          <p>
            密钥仅保存在本地服务内存中，重启后需重新填写。测试连接会发起一次简短的计费请求。
          </p>
          <footer>
            <button v-if="configured" @click="config('clear')">清除密钥</button
            ><button @click="config('test')">测试连接</button
            ><button v-if="mode === 'import'" @click="switchTo('import')">
              返回</button
            ><button class="primary" @click="config('save')">保存配置</button>
          </footer>
        </template>
        <template v-else-if="page === 'import'">
          <div class="between">
            <label class="outline"
              ><Upload /> 上传文件<input
                hidden
                type="file"
                accept=".txt,.md,.pdf,.docx"
                @change="upload" /></label
            ><button @click="switchTo('settings')">
              <Settings2 />{{ configured ? model : "配置 DeepSeek" }}
            </button>
          </div>
          <p>支持 TXT、Markdown、DOCX 和文字型 PDF，最大 5 MB。</p>
          <textarea
            v-model="text"
            placeholder="在这里粘贴简历或个人经历，也可以上传文件后检查提取的文字…"
          ></textarea>
          <p>
            {{ text.length }} / 30000 字 · 点击开始解析后，上方文本将发送至
            DeepSeek，按你的 API 账户计费。
          </p>
          <footer>
            <button @click="emit('close')">取消</button
            ><button
              class="primary"
              :disabled="!text.trim() || text.length > 30000"
              @click="configured ? parse() : switchTo('settings')"
            >
              {{ configured ? "开始解析" : "设置 API Key" }}
            </button>
          </footer>
        </template>
        <template v-else>
          <p>
            请核对内容。首次导入会移除未编辑的示例。选中的模块会整体替换同名模块，未选中的内容将保留。
          </p>
          <label v-if="Object.values(result.profile).some(Boolean)"
            ><input type="checkbox" v-model="chosen" value="个人信息" />
            个人信息 ·
            {{
              Object.values(result.profile).filter(Boolean).join(" / ")
            }}</label
          >
          <div v-for="s in result.sections" :key="s.name" class="review">
            <label
              ><input type="checkbox" v-model="chosen" :value="s.name" />
              {{ s.name }} · {{ s.items.length }} 条</label
            >
            <details>
              <summary>查看内容</summary>
              <p v-for="i in s.items">
                {{ i.title }} {{ i.role }} {{ i.date }}<br />{{ i.body }}
              </p>
            </details>
          </div>
          <footer>
            <button @click="switchTo('import')">返回原文</button
            ><button class="primary" :disabled="!chosen.length" @click="apply">
              确认填充
            </button>
          </footer>
        </template>
        <div class="notice" v-if="busy || status">
          {{ busy ? "处理中…" : status }}
        </div>
      </fieldset>
    </section>
  </div>
</template>
