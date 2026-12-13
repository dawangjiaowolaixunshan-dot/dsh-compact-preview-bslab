import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { apply } from "./index.js";
import {
  registerFinderRevealDshGoNative,
  buildStripPayload,
  buildLivePanelData,
  buildToolsPanelData,
} from "./dsh-go-native.js";

function createFakeBridgeCtx({ withDshGo = true, sessions = new Map() } = {}) {
  const panels = new Map();
  const strips = new Map();
  const handlers = new Map();
  const listeners = new Map();
  const effects = [];

  const dshGo = {
    v: 1,
    bridge: "test",
    panel(id, def) {
      panels.set(id, def);
      return () => panels.delete(id);
    },
    strip(id, def) {
      strips.set(id, typeof def === "function" ? def : def.data);
      return () => strips.delete(id);
    },
    on(id, handler) {
      handlers.set(id, handler);
      return () => handlers.delete(id);
    },
  };

  const ctx = {
    get(name) {
      if (name === "sessions") return sessions;
      if (name === "dshGo" && withDshGo) return dshGo;
      return null;
    },
    inject(deps, cb) {
      if (deps.includes("dshGo")) {
        if (withDshGo) cb({ get: (k) => (k === "dshGo" ? dshGo : null), dshGo });
      }
    },
    on(ev, fn) {
      if (!listeners.has(ev)) listeners.set(ev, new Set());
      listeners.get(ev).add(fn);
      return () => listeners.get(ev)?.delete(fn);
    },
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === "function") effects.push(cleanup);
    },
  };

  return {
    ctx,
    panels,
    strips,
    handlers,
    emit(ev, ...args) {
      for (const fn of listeners.get(ev) || []) fn(...args);
    },
    dispose() {
      for (const fn of effects) fn();
    },
  };
}

test("dsh-finder-reveal package.json declares valid dshGo v1 manifest", () => {
  const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  assert.equal(pkg.dshGo?.v, 1);
  assert.equal(pkg.dshGo?.icon, "bolt");
  assert.equal(pkg.dshGo?.contributes?.["composer.strip"]?.length, 1);
  assert.equal(pkg.dshGo?.contributes?.["composer.actions"]?.length, 2);
  assert.equal(pkg.dshGo?.contributes?.panels?.length, 2);
  const allIds = [
    ...pkg.dshGo.contributes["composer.strip"].map((x) => x.id),
    ...pkg.dshGo.contributes["composer.actions"].map((x) => x.id),
    ...pkg.dshGo.contributes.panels.map((x) => x.id),
  ];
  assert.equal(new Set(allIds).size, allIds.length);
});

test("dsh-finder-reveal stays silent on pure desktop host without dshGo service", () => {
  const host = createFakeBridgeCtx({ withDshGo: false });
  assert.doesNotThrow(() => apply(host.ctx, {}));
  assert.equal(host.panels.size, 0);
  assert.equal(host.strips.size, 0);
  host.dispose();
});

test("dsh-finder-reveal registers native strip, panels, data stream, and actions on dshGo bridge", async () => {
  const fakeSession = {
    id: "sess-live-1",
    title: "重构测试任务",
    snapshotEvents() {
      return [
        { seq: 1, type: "turn/start", time: Date.now() - 4000, data: { turn: 1 } },
        {
          seq: 2,
          type: "tool/call",
          time: Date.now() - 3000,
          data: { callId: "c1", name: "read", arguments: JSON.stringify({ file_path: "index.js" }) },
        },
        { seq: 3, type: "tool/result", time: Date.now() - 1500, data: { callId: "c1", isError: false } },
      ];
    },
  };
  const sessions = new Map([["sess-live-1", fakeSession]]);
  const host = createFakeBridgeCtx({ withDshGo: true, sessions });
  apply(host.ctx, {});

  assert.equal(host.strips.has("live-strip"), true);
  assert.equal(host.panels.has("live-panel"), true);
  assert.equal(host.panels.has("tools-panel"), true);

  const stripEvents = [];
  const stopStrip = host.strips.get("live-strip")(
    { sessionId: "sess-live-1" },
    (d) => stripEvents.push(d),
    { protocol: 1, locale: "zh-CN" },
  );
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(stripEvents.length >= 1);
  assert.ok(typeof stripEvents[0].text === "string" && [...stripEvents[0].text].length <= 24);
  stopStrip();

  const livePanel = host.panels.get("live-panel");
  const zhView = livePanel.view({ sessionId: "sess-live-1" }, { protocol: 1, locale: "zh-CN" });
  const enView = livePanel.view({ sessionId: "sess-live-1" }, { protocol: 1, locale: "en-US" });
  assert.equal(zhView.type, "stack");
  assert.equal(zhView.title, "实时进度");
  assert.equal(enView.title, "Live Monitor");

  const panelData = [];
  const stopPanel = livePanel.data(
    { sessionId: "sess-live-1" },
    (d) => panelData.push(d),
    { protocol: 1, locale: "zh-CN" },
  );
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(panelData.length >= 1);
  assert.equal(panelData[0].statusLabel, "执行中");
  assert.ok(Array.isArray(panelData[0].steps));
  stopPanel();

  const refreshResult = await livePanel.actions.refresh({ sessionId: "sess-live-1" }, { locale: "zh-CN" });
  assert.equal(refreshResult.toast, "进度已刷新");
  assert.ok(refreshResult.patch && typeof refreshResult.patch === "object");
  assert.deepEqual(livePanel.actions.compact(), { command: "acompact" });
  assert.deepEqual(livePanel.actions.title(), { command: "title" });

  const toolsPanel = host.panels.get("tools-panel");
  assert.deepEqual(toolsPanel.actions["run-plan"](), { command: "plan" });
  assert.deepEqual(toolsPanel.actions["run-goal"](), { command: "goal" });
  host.dispose();
});

test("dsh-finder-reveal tolerates malformed payloads, null entries, non-finite numbers, and control chars", () => {
  const malformedPayload = {
    current: {
      status: "running",
      phaseLabel: "执行\u0000\u0007任务",
      stats: { totalTools: Infinity, doneTools: NaN, editedFiles: -5 },
      progress: { total: 4, done: Infinity, percent: NaN, estimatedRemainingMs: Infinity },
      todos: [null, undefined, "bad", { content: "第一步\u0007验证", status: "in_progress" }],
      steps: [null, { actionLabel: "读取", target: "a.js", status: "done", durationMs: Infinity }],
    },
    sessions: [null, undefined, "corrupt", { sessionId: "s1", status: "running", totalTools: NaN }],
  };

  assert.doesNotThrow(() => buildStripPayload(malformedPayload, "zh-CN"));
  const strip = buildStripPayload(malformedPayload, "zh-CN");
  assert.ok([...strip.text].length <= 24);

  const liveData = buildLivePanelData(malformedPayload, "zh-CN");
  assert.equal(liveData.editedFiles, "0");
  assert.equal(liveData.steps.length, 1);
  assert.equal(liveData.steps[0].label, "第一步 验证");

  const toolsData = buildToolsPanelData(malformedPayload, {}, "zh-CN");
  assert.equal(toolsData.activeCount, "1");
  assert.equal(toolsData.trackedCount, "1");

  // Null/primitive root payloads degrade safely
  assert.deepEqual(buildStripPayload(null, "zh-CN"), { text: null });
  assert.equal(buildLivePanelData("invalid", "zh-CN").statusLabel, "空闲");
  assert.equal(buildToolsPanelData(undefined, null, "zh-CN").trackedCount, "0");
});

test("dsh-finder-reveal coalesces concurrent stream updates, prevents out-of-order overwrites, and cleans up on dispose", async () => {
  const host = createFakeBridgeCtx({ withDshGo: true });
  const changeSubs = new Set();
  let buildCall = 0;
  let releaseFirst;
  let currentStepText = "阶段1";

  const fakeMonitor = {
    subscribeChange(cb) {
      changeSubs.add(cb);
      return () => changeSubs.delete(cb);
    },
    buildPayload() {
      buildCall += 1;
      const callIdx = buildCall;
      if (callIdx === 1) {
        return new Promise((resolve) => {
          releaseFirst = () =>
            resolve({
              current: { status: "running", phaseLabel: "旧阶段1", stats: { totalTools: 1, doneTools: 0 } },
              sessions: [],
            });
        });
      }
      return Promise.resolve({
        current: { status: "idle", phaseLabel: currentStepText, stats: { totalTools: 2, doneTools: 2 } },
        sessions: [],
      });
    },
  };

  const bridge = registerFinderRevealDshGoNative(host.ctx, { liveMonitor: fakeMonitor });
  const livePanel = host.panels.get("live-panel");
  const emits = [];
  const stop = livePanel.data({ sessionId: "sess\u0000-1" }, (d) => emits.push(d), { locale: "zh-CN" });

  // While call #1 is still pending, trigger 2 change notifications rapidly
  for (const cb of changeSubs) cb();
  for (const cb of changeSubs) cb();
  currentStepText = "最新阶段2";
  releaseFirst();

  await new Promise((r) => setTimeout(r, 25));

  // Must have coalesced and ended with the latest state ("最新阶段2"), never reverted to stale state
  assert.ok(emits.length >= 1);
  assert.equal(emits[emits.length - 1].calloutText, "最新阶段2");

  // Duplicate identical notification must not re-emit
  const countBeforeDup = emits.length;
  for (const cb of changeSubs) cb();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(emits.length, countBeforeDup);

  // Stop & dispose removes monitor listener and suppresses further emits
  stop();
  assert.equal(changeSubs.size, 0);
  currentStepText = "销毁后状态";
  bridge.dispose();
  host.dispose();
});

test("dsh-finder-reveal guards command actions and async refresh against rapid taps and requestId replay", async () => {
  let now = 1_000;
  let payloadCalls = 0;
  let releasePayload;
  let shouldThrow = false;

  const host = createFakeBridgeCtx({ withDshGo: true });
  registerFinderRevealDshGoNative(host.ctx, {
    nowFn: () => now,
    liveMonitor: {
      subscribeChange: () => () => {},
      buildPayload: () => {
        payloadCalls += 1;
        if (shouldThrow) return Promise.reject(new Error("monitor disconnected"));
        return new Promise((resolve) => {
          releasePayload = () => resolve({ current: { status: "idle", stats: { totalTools: 3, doneTools: 3 } } });
        });
      },
    },
  });

  const livePanel = host.panels.get("live-panel");
  const toolsPanel = host.panels.get("tools-panel");

  // Command action: first tap emits command, rapid second tap or same requestId is blocked with toast
  const c1 = livePanel.actions.compact({ sessionId: "s1" }, { locale: "zh-CN", requestId: "req-cmp-1" });
  assert.deepEqual(c1, { command: "acompact" });

  const cReplay = livePanel.actions.compact({ sessionId: "s1" }, { locale: "zh-CN", requestId: "req-cmp-1" });
  assert.equal(cReplay.command, undefined);
  assert.ok(typeof cReplay.toast === "string" && [...cReplay.toast].length <= 40);

  now += 500;
  const cRapid = livePanel.actions.compact({ sessionId: "s1" }, { locale: "zh-CN", requestId: "req-cmp-2" });
  assert.equal(cRapid.command, undefined);
  assert.match(cRapid.toast, /勿重复/);

  // Different sessionId is isolated; after cooldown s1 recovers too
  const cOtherSession = livePanel.actions.compact({ sessionId: "s2" }, { locale: "zh-CN", requestId: "req-cmp-3" });
  assert.deepEqual(cOtherSession, { command: "acompact" });

  now += 2_000;
  const cAfterCooldown = livePanel.actions.compact({ sessionId: "s1" }, { locale: "zh-CN", requestId: "req-cmp-4" });
  assert.deepEqual(cAfterCooldown, { command: "acompact" });

  // Same protection on tools-panel run-plan
  assert.deepEqual(toolsPanel.actions["run-plan"]({}, { requestId: "p1" }), { command: "plan" });
  assert.equal(toolsPanel.actions["run-plan"]({}, { requestId: "p1" }).command, undefined);

  // Async refresh single-flight lock + error isolation
  const r1P = livePanel.actions.refresh({ sessionId: "s1" }, { locale: "zh-CN" });
  const r2 = await livePanel.actions.refresh({ sessionId: "s1" }, { locale: "zh-CN" });
  assert.equal(payloadCalls, 1);
  assert.match(r2.toast, /正在刷新/);
  releasePayload();
  const r1 = await r1P;
  assert.equal(r1.toast, "进度已刷新");

  now += 600;
  shouldThrow = true;
  const rErr = await livePanel.actions.refresh({ sessionId: "s1" }, { locale: "zh-CN" });
  assert.equal(rErr.toast, "进度已刷新"); // readPayload catches and returns null fallback safely
  host.dispose();
});
