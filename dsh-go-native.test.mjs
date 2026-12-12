import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { apply } from "./index.js";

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
