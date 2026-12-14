import test from "node:test";
import assert from "node:assert/strict";
import { ask, example } from "../schema.mjs";
import { html } from "../paper.mjs";
const mock = (content) => async () =>
  Response.json({ choices: [{ message: { content } }] });
test("AI 数据校验", async () => {
  assert.deepEqual(
    await ask({}, "mock", false, mock(JSON.stringify(example))),
    example,
  );
  for (const s of [" ", "{}", "{", '{"profile":null}'])
    await assert.rejects(ask({}, "mock", false, mock(s)));
});
test("预览转义", () =>
  assert(
    !html([{ kind: "body", runs: [{ text: "<img src=x>" }] }]).includes("<img"),
  ));
