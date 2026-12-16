import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { Readable } from "node:stream";
import {
  apply,
  buildLiveSessionSnapshot,
  checkDshConnectionRejection,
  cleanGeneratedTitle,
  computeWorkspacePinOperation,
  computeWorkspaceReconcileMoves,
  createSessionAutoPinController,
  extractSessionDialogSnippet,
  fallbackSummarizeTitle,
  forwardCompactCommand,
  generateThreadTopicTitle,
  guardDshRouteHandler,
  handleAutoPinsRequest,
  handleComposerDiagRequest,
  handleOpenRequest,
  handleViewRequest,
  handleWorkspacePinsRequest,
  handleZipRequest,
  normalizeLocalPath,
  readPinnedWorkspaceIds,
  readWorkspacePinState,
  resolveExistingTarget,
  writePinnedWorkspaceIds,
  writeWorkspacePinState,
} from "./index.js";

test("normalizeLocalPath handles file:// URLs, encodings, tilde, and line suffixes", () => {
  assert.equal(
    normalizeLocalPath("file:///Users/demo/Documents/dsh%E8%B0%83%E4%BC%98/notes.md#L10-L20"),
    "/Users/demo/Documents/dsh调优/notes.md",
  );
  assert.equal(normalizeLocalPath("~/Documents/demo.txt:42:8"), join(homedir(), "Documents/demo.txt"));
  assert.equal(normalizeLocalPath("`/Users/demo/a.png`"), "/Users/demo/a.png");
  assert.equal(normalizeLocalPath("relative/path.txt"), "");
});

test("resolveExistingTarget falls back to parent directory for reveal", () => {
  const existing = new Set(["/Users/demo/Documents"]);
  const res = resolveExistingTarget("/Users/demo/Documents/missing.pdf", {
    reveal: true,
    exists: (p) => existing.has(p),
  });
  assert.equal(res.ok, true);
  assert.equal(res.path, "/Users/demo/Documents");
  assert.equal(res.fallbackParent, true);
});

test("handleOpenRequest enforces POST, origin check, and invokes opener", async () => {
  let called = null;
  const mockRes = () => {
    let status = 0;
    let body = "";
    return {
      writeHead(code) {
        status = code;
      },
      end(chunk) {
        body = String(chunk || "");
      },
      get status() {
        return status;
      },
      get json() {
        return JSON.parse(body);
      },
    };
  };

  const r1 = mockRes();
  await handleOpenRequest({ method: "GET", url: "/plugins/finder-reveal/open?path=/tmp/a", headers: {} }, r1);
  assert.equal(r1.status, 405);

  const r2 = mockRes();
  await handleOpenRequest(
    {
      method: "POST",
      url: "/plugins/finder-reveal/open?path=%2FUsers%2Fdemo%2Fdemo.apk&reveal=1",
      headers: { origin: "http://127.0.0.1:3000" },
    },
    r2,
    {
      exists: () => true,
      runOpener: async (target, reveal) => {
        called = { target, reveal };
        return { ok: true };
      },
    },
  );
  assert.equal(r2.status, 200);
  assert.deepEqual(called, { target: "/Users/demo/demo.apk", reveal: true });
});

test("handleViewRequest only serves existing HTML files", () => {
  const mockRes = () => {
    let status = 0;
    let body = "";
    let headers = {};
    return {
      writeHead(code, h) {
        status = code;
        headers = h || {};
      },
      end(chunk) {
        body = String(chunk || "");
      },
      get status() {
        return status;
      },
      get headers() {
        return headers;
      },
      get body() {
        return body;
      },
    };
  };

  const r1 = mockRes();
  handleViewRequest({ method: "GET", url: "/plugins/finder-reveal/view?path=/Users/demo/secret.txt", headers: {} }, r1, {
    exists: () => true,
  });
  assert.equal(r1.status, 403);

  const r2 = mockRes();
  handleViewRequest({ method: "GET", url: "/plugins/finder-reveal/view?path=/Users/demo/demo.html", headers: {} }, r2, {
    exists: () => true,
    stat: () => ({ isFile: () => true, size: 24 }),
    readFile: () => Buffer.from("<h1>Hello HTML</h1>"),
  });
  assert.equal(r2.status, 200);
  assert.match(r2.headers["Content-Type"], /text\/html/);
  assert.equal(r2.body, "<h1>Hello HTML</h1>");

  let pipedRange = null;
  const r3 = {
    status: 0,
    headers: {},
    writeHead(code, h) {
      this.status = code;
      this.headers = h || {};
    },
    end() {},
    on() {},
    once() {},
    emit() {},
    write() {},
  };
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/Users/demo/clip.mp4", headers: { range: "bytes=0-99" } },
    r3,
    {
      exists: () => true,
      stat: () => ({ isFile: () => true, size: 1000 }),
      createStream: (_p, opts) => {
        pipedRange = opts;
        return { pipe() {} };
      },
    },
  );
  assert.equal(r3.status, 206);
  assert.equal(r3.headers["Content-Range"], "bytes 0-99/1000");
  assert.deepEqual(pipedRange, { start: 0, end: 99 });
});

test("handleZipRequest creates zip and reveals it in Finder", async () => {
  let zippedArgs = null;
  let revealedArgs = null;
  const res = {
    status: 0,
    body: "",
    writeHead(code) {
      this.status = code;
    },
    end(chunk) {
      this.body = String(chunk || "");
    },
  };
  await handleZipRequest(
    { method: "POST", url: "/plugins/finder-reveal/zip?path=/Users/demo/report.md", headers: {} },
    res,
    {
      exists: () => true,
      runZip: async (src, dst) => {
        zippedArgs = { src, dst };
        return { ok: true };
      },
      runOpener: async (target, reveal) => {
        revealedArgs = { target, reveal };
        return { ok: true };
      },
    },
  );
  assert.equal(res.status, 200);
  assert.deepEqual(zippedArgs, { src: "/Users/demo/report.md", dst: "/Users/demo/report.md.zip" });
  assert.deepEqual(revealedArgs, { target: "/Users/demo/report.md.zip", reveal: true });
});

test("cleanGeneratedTitle and fallbackSummarizeTitle distill core topic without filler", () => {
  assert.equal(cleanGeneratedTitle("标题：「DSH 表格零横滑改造」。"), "DSH 表格零横滑改造");
  assert.equal(
    fallbackSummarizeTitle("麻烦帮我把表格排版改成手机端不要左右滑动", ""),
    "表格排版改成手机端不要左右滑动",
  );
  assert.equal(
    fallbackSummarizeTitle("看看这个", "### 修复多选卡片误判单选问题\n已经定位到根因。"),
    "修复多选卡片误判单选问题",
  );
});

test("generateThreadTopicTitle uses lightweight LLM stream and falls back safely", async () => {
  const llm = {
    async *stream(opts) {
      assert.equal(opts.purpose, undefined);
      assert.equal(opts.reasoningEffort, "low");
      assert.match(opts.sessionId, /^dsh-title-/);
      yield { type: "reasoning-delta", text: "思考过程不应混入标题" };
      yield { delta: "“DSH 双端自动起标题”" };
    },
  };
  const t1 = await generateThreadTopicTitle({
    llm,
    userText: "帮我加一个像 Codex 一样总结线程中心思想的标题功能",
    assistantText: "已规划双端同步自动起标题方案",
  });
  assert.equal(t1, "DSH 双端自动起标题");

  const brokenLlm = {
    async *stream() {
      throw new Error("quota exceeded");
    },
  };
  const t2 = await generateThreadTopicTitle({
    llm: brokenLlm,
    userText: "看看这个",
    assistantText: "### 修复输入框遮挡定位\n已改用原生插槽",
  });
  assert.equal(t2, "修复输入框遮挡定位");
});

test("extractSessionDialogSnippet parses DSH 0.2 snapshotEvents() and filters system messages", () => {
  const snippet = extractSessionDialogSnippet({
    snapshotEvents: () => [
      { type: "user/message", data: { source: { kind: "system" }, content: [{ type: "text", text: "System prompt" }] } },
      { type: "user/message", data: { source: { kind: "user" }, content: [{ type: "text", text: "你好" }] } },
      { type: "assistant/message", data: { content: [{ type: "text", text: "你好，有什么可以帮到你？" }] } },
      { type: "turn/end" },
    ],
  });
  assert.equal(snippet.turnCount, 1);
  assert.equal(snippet.firstUserIsGreeting, true);
  assert.equal(snippet.userText, "你好");
  assert.equal(snippet.assistantText, "你好，有什么可以帮到你？");
});

test("forwardCompactCommand bridges /compact to /acompact or /acp", async () => {
  let calledWith = null;
  const mockSvc = {
    get(name) {
      if (name === "acompact") {
        return {
          name: "acompact",
          handler: async (inv) => {
            calledWith = inv;
            return { kind: "success", text: "compacted via acompact" };
          },
        };
      }
      return null;
    },
  };
  const res = await forwardCompactCommand(mockSvc, { rawInput: "保留配置", sessionId: "s1" });
  assert.equal(res.kind, "success");
  assert.equal(calledWith.name, "acompact");
  assert.equal(calledWith.rawInput, "保留配置");
});

test("buildLiveSessionSnapshot folds DSH events into live timeline, todos, goal, and file stats", () => {
  const base = 1_700_000_000_000;
  const events = [
    { type: "turn/start", seq: 1, time: base, data: {} },
    {
      type: "tool/call",
      seq: 2,
      time: base + 100,
      data: {
        callId: "c1",
        name: "create_goal",
        arguments: JSON.stringify({ objective: "重构 DSH 原生实时进度面板" }),
      },
    },
    { type: "tool/result", seq: 3, time: base + 180, data: { callId: "c1" } },
    {
      type: "tool/call",
      seq: 4,
      time: base + 200,
      data: {
        callId: "c2",
        name: "todo_write",
        arguments: JSON.stringify({
          todos: [
            { content: "后端事件流聚合", status: "completed" },
            { content: "前端原生主题重写", status: "in_progress" },
          ],
        }),
      },
    },
    { type: "tool/result", seq: 5, time: base + 250, data: { callId: "c2" } },
    {
      type: "tool/call",
      seq: 6,
      time: base + 300,
      data: {
        callId: "c3",
        name: "edit",
        arguments: JSON.stringify({ file_path: "/Users/demo/project/client.js" }),
      },
    },
  ];

  const liveSnap = buildLiveSessionSnapshot("sess-abc", events, { title: "插件重构" });
  assert.equal(liveSnap.status, "running");
  assert.equal(liveSnap.phaseLabel, "正在改代码");
  assert.equal(liveSnap.goal?.title, "重构 DSH 原生实时进度面板");
  assert.equal(liveSnap.todos.length, 2);
  assert.equal(liveSnap.todos[0].status, "done");
  assert.equal(liveSnap.todos[1].status, "in_progress");
  assert.equal(liveSnap.progress?.mode, "todos");
  assert.equal(liveSnap.progress?.total, 2);
  assert.equal(liveSnap.progress?.done, 1);
  assert.equal(liveSnap.progress?.remaining, 1);
  assert.equal(liveSnap.progress?.inProgress, 1);
  assert.equal(liveSnap.progress?.percent, 50);
  assert.equal(liveSnap.progress?.etaConfidence, "measured");
  assert.ok(liveSnap.progress?.estimatedRemainingMs >= 5000);
  assert.ok(liveSnap.progress?.etaTargetAt > base);
  assert.equal(liveSnap.stats.totalTools, 3);
  assert.equal(liveSnap.stats.runningTools, 1);
  assert.equal(liveSnap.stats.editedFiles, 1);
  assert.equal(liveSnap.steps[0].callId, "c3");
  assert.equal(liveSnap.steps[0].stepIndex, 3);
  assert.equal(liveSnap.steps[0].filePath, "/Users/demo/project/client.js");
  assert.equal(liveSnap.steps[0].status, "running");

  const settledSnap = buildLiveSessionSnapshot(
    "sess-abc",
    [
      ...events,
      { type: "tool/result", seq: 7, time: base + 900, data: { callId: "c3", isError: true } },
      { type: "turn/end", seq: 8, time: base + 1000, data: { reason: { kind: "completed" } } },
    ],
    { title: "插件重构" },
  );
  assert.equal(settledSnap.status, "idle");
  assert.equal(settledSnap.stats.runningTools, 0);
  assert.equal(settledSnap.stats.failedTools, 1);
  assert.equal(settledSnap.steps[0].status, "error");
  assert.equal(settledSnap.steps[0].durationMs, 600);
});

test("handleOpenRequest blocks directory when reveal=0&expectFile=1 and opens docx directly", async () => {
  const mkRes = () => {
    let status = 0;
    let body = "";
    return {
      writeHead(code) {
        status = code;
      },
      end(chunk = "") {
        body = String(chunk);
      },
      json() {
        return { status, body: JSON.parse(body || "{}") };
      },
    };
  };

  let opened = null;
  const rDir = mkRes();
  await handleOpenRequest(
    {
      method: "POST",
      url: "/plugins/finder-reveal/open?path=%2FUsers%2Fdemo%2Fdocs&reveal=0&expectFile=1",
      headers: { origin: "http://127.0.0.1:51673" },
    },
    rDir,
    {
      exists: () => true,
      stat: () => ({ isDirectory: () => true }),
      runOpener: async (p, rev) => {
        opened = { p, rev };
        return { ok: true };
      },
    },
  );
  assert.equal(rDir.json().status, 400);
  assert.equal(rDir.json().body.isDirectory, true);
  assert.equal(opened, null);

  const rDocx = mkRes();
  await handleOpenRequest(
    {
      method: "POST",
      url: "/plugins/finder-reveal/open?path=%2FUsers%2Fdemo%2Freport.docx&reveal=0&expectFile=1",
      headers: { origin: "http://127.0.0.1:51673" },
    },
    rDocx,
    {
      exists: () => true,
      stat: () => ({ isDirectory: () => false }),
      runOpener: async (p, rev) => {
        opened = { p, rev };
        return { ok: true };
      },
    },
  );
  assert.equal(rDocx.json().status, 200);
  assert.deepEqual(opened, { p: "/Users/demo/report.docx", rev: false });
});

test("buildLiveSessionSnapshot unwraps agy_tool calls and estimates stage countdown when no checklist exists", () => {
  const base = 1_700_000_000_000;
  // 1) agy_tool 包裹的 update_steps + edit_file
  const agyEvents = [
    { type: "turn/start", seq: 1, time: base, data: {} },
    {
      type: "tool/call",
      seq: 2,
      time: base + 10_000,
      data: {
        callId: "a1",
        name: "agy_tool",
        arguments: JSON.stringify({
          tool: "update_steps",
          input: {
            steps: [
              { title: "排查日志", status: "done" },
              { title: "修复接口", status: "in_progress" },
              { title: "运行测试", status: "pending" },
            ],
          },
        }),
      },
    },
    { type: "tool/result", seq: 3, time: base + 10_100, data: { callId: "a1" } },
    {
      type: "tool/call",
      seq: 4,
      time: base + 12_000,
      data: {
        callId: "a2",
        name: "agy_tool",
        arguments: JSON.stringify({
          tool: "edit_file",
          input: { Path: "/Users/demo/project/index.js" },
        }),
      },
    },
  ];
  const agySnap = buildLiveSessionSnapshot("sess-agy", agyEvents, { title: "反重力会话" });
  assert.equal(agySnap.todos.length, 3);
  assert.equal(agySnap.progress.mode, "todos");
  assert.equal(agySnap.progress.done, 1);
  assert.equal(agySnap.progress.remaining, 2);
  assert.equal(agySnap.progress.percent, 33);
  assert.equal(agySnap.progress.etaConfidence, "measured");
  assert.ok(agySnap.progress.estimatedRemainingMs >= 10_000);
  assert.equal(agySnap.stats.editedFiles, 1);
  assert.equal(agySnap.steps[0].actionLabel, "改代码");
  assert.equal(agySnap.steps[0].filePath, "/Users/demo/project/index.js");

  // 2) 无 update_steps 时自动生成智能阶段估步与倒计时
  const noTodoEvents = [
    { type: "turn/start", seq: 1, time: base, data: {} },
    {
      type: "tool/call",
      seq: 2,
      time: base + 5_000,
      data: { callId: "n1", name: "agy_tool", arguments: JSON.stringify({ tool: "read_file", input: { Path: "/Users/demo/a.js" } }) },
    },
    { type: "tool/result", seq: 3, time: base + 6_000, data: { callId: "n1" } },
    {
      type: "tool/call",
      seq: 4,
      time: base + 12_000,
      data: { callId: "n2", name: "agy_tool", arguments: JSON.stringify({ tool: "edit_file", input: { Path: "/Users/demo/a.js" } }) },
    },
  ];
  const estSnap = buildLiveSessionSnapshot("sess-est", noTodoEvents, { title: "无清单会话" });
  assert.equal(estSnap.progress.mode, "estimated");
  assert.equal(estSnap.progress.total, 4);
  assert.equal(estSnap.progress.done, 1);
  assert.equal(estSnap.progress.remaining, 3);
  assert.equal(estSnap.todos.length, 4);
  assert.ok(estSnap.progress.estimatedRemainingMs > 0);
  assert.ok(estSnap.progress.etaTargetAt > base + 12_000);
});

test("buildLiveSessionSnapshot isolates current turn steps and derives readable thread titles", () => {
  const base = 1_700_000_000_000;
  const events = [
    // 第 1 轮旧任务
    { type: "user/message", seq: 1, time: base, data: { text: "帮我修一下昨天的旧问题" } },
    { type: "turn/start", seq: 2, time: base + 100, data: {} },
    { type: "tool/call", seq: 3, time: base + 200, data: { callId: "old1", name: "read_file", arguments: JSON.stringify({ Path: "/tmp/old.js" }) } },
    { type: "tool/result", seq: 4, time: base + 400, data: { callId: "old1" } },
    { type: "turn/end", seq: 5, time: base + 500, data: { reason: { kind: "completed" } } },
    // 第 2 轮当前新任务
    { type: "user/message", seq: 6, time: base + 10_000, data: { text: "优化实时进度面板倒计时" } },
    { type: "turn/start", seq: 7, time: base + 10_100, data: {} },
    { type: "tool/call", seq: 8, time: base + 10_200, data: { callId: "new1", name: "edit_file", arguments: JSON.stringify({ Path: "/tmp/new.js" }) } },
  ];

  const snap = buildLiveSessionSnapshot("session-076e986a-3bb9-41e2-8518-7ce9e2ea0dc7", events, {
    title: "会话 session-",
    cwd: "/Users/demo/Documents/dsh调优",
  });
  assert.equal(snap.turnCount, 2);
  // 只统计本轮任务，不把第 1 轮的 old1 混进来
  assert.equal(snap.stats.totalTools, 1);
  assert.equal(snap.steps.length, 1);
  assert.equal(snap.steps[0].callId, "new1");
  assert.equal(snap.steps[0].stepIndex, 1);
  // 标题不再是“会话 session-”，而是本轮任务摘要
  assert.equal(snap.title, "优化实时进度面板倒计时");

  // 既无标题也无用户消息时，用项目目录名 + 去前缀短 ID
  const fallbackSnap = buildLiveSessionSnapshot("session-076e986a-3bb9-41e2-8518-7ce9e2ea0dc7", [], {
    cwd: "/Users/demo/Documents/dsh调优",
  });
  assert.equal(fallbackSnap.title, "dsh调优 · 076e98");
});

test("healStaleContextSurface clears leaked data-lc-surface without affecting visible context views", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  runInNewContext(src, {
    window: {
      __ModuleLoader__: {
        load: (m) => {
          modMap = m;
        },
      },
      getComputedStyle: (el) => el._style ?? { display: "block", visibility: "visible" },
    },
  });
  const mod = modMap.factory(() => null);
  assert.equal(typeof mod.healStaleContextSurface, "function");

  const makeScroller = (surfaces) => {
    const attrs = new Set(["data-lc-surface"]);
    return {
      attrs,
      removeAttribute: (name) => attrs.delete(name),
      querySelectorAll: () => surfaces,
    };
  };

  const activeSurfaceScroller = makeScroller([
    { hidden: false, _style: { display: "block", visibility: "visible" }, getBoundingClientRect: () => ({ width: 600, height: 400 }) },
  ]);
  const hiddenSurfaceScroller = makeScroller([
    { hidden: false, _style: { display: "none", visibility: "visible" }, getBoundingClientRect: () => ({ width: 0, height: 0 }) },
  ]);
  const staleEmptyScroller = makeScroller([]);

  const mockDoc = {
    querySelectorAll: (sel) => {
      assert.equal(sel, "[data-conversation-scroll][data-lc-surface]");
      return [activeSurfaceScroller, hiddenSurfaceScroller, staleEmptyScroller];
    },
  };

  const healed = mod.healStaleContextSurface(mockDoc);
  assert.equal(healed, 2);
  assert.equal(activeSurfaceScroller.attrs.has("data-lc-surface"), true);
  assert.equal(hiddenSurfaceScroller.attrs.has("data-lc-surface"), false);
  assert.equal(staleEmptyScroller.attrs.has("data-lc-surface"), false);
});

test("handleComposerDiagRequest persists blackbox snapshots and reads them back", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const dir = mkdtempSync(join(tmpdir(), "dfr-diag-"));
  const logFile = join(dir, "composer-blackbox.ndjson");
  try {
    const makeRes = () => {
      let status = 0;
      let body = "";
      return {
        writeHead(code) {
          status = code;
        },
        end(chunk) {
          body = String(chunk || "");
        },
        result: () => ({ status, json: JSON.parse(body) }),
      };
    };

    const postReq = Readable.from([JSON.stringify({ event: "auto-detected-missing", snapshot: { missingReason: "seat-offscreen" } })]);
    postReq.method = "POST";
    postReq.headers = { origin: "dsh-app://app" };
    const postRes = makeRes();
    await handleComposerDiagRequest(postReq, postRes, { logFile });
    assert.equal(postRes.result().status, 200);
    assert.equal(postRes.result().json.ok, true);

    const getReq = Readable.from([]);
    getReq.method = "GET";
    getReq.headers = { origin: "dsh-app://app" };
    const getRes = makeRes();
    await handleComposerDiagRequest(getReq, getRes, { logFile });
    assert.equal(getRes.result().status, 200);
    assert.equal(getRes.result().json.count, 1);
    assert.equal(getRes.result().json.entries[0].event, "auto-detected-missing");
    assert.equal(getRes.result().json.entries[0].snapshot.missingReason, "seat-offscreen");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("inspectComposerHealth detects missing composer seat and skips when approval/context view is active", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  runInNewContext(src, {
    window: {
      innerWidth: 1440,
      innerHeight: 900,
      __ModuleLoader__: { load: (m) => { modMap = m; } },
      getComputedStyle: (el) => el._style ?? { display: "flex", visibility: "visible", opacity: "1", position: "sticky", bottom: "0px" },
    },
  });
  const mod = modMap.factory(() => null);

  const makeDoc = ({ seatEl = null, cardEl = null, slotError = null, approvalVisible = false } = {}) => {
    const scrollEl = {
      attributes: [{ name: "data-conversation-scroll", value: "" }],
      scrollTop: 0,
      scrollHeight: 2000,
      clientHeight: 800,
      querySelector: (sel) => (sel === "[data-composer-seat]" ? seatEl : null),
      querySelectorAll: () => [],
    };
    const contentEl = {
      getAttribute: (n) => (n === "data-content-phase" ? "active" : "sess-1"),
      closest: () => ({ getAttribute: () => "active" }),
    };
    return {
      querySelector: (sel) => {
        if (sel === "[data-conversation-content]") return contentEl;
        if (sel === "[data-conversation-scroll]") return scrollEl;
        if (sel === "[data-composer-card]") return cardEl;
        if (sel.includes("[data-approval-key]")) {
          return approvalVisible
            ? { hidden: false, _style: { display: "block", visibility: "visible" }, getBoundingClientRect: () => ({ width: 500, height: 120 }) }
            : null;
        }
        return null;
      },
      querySelectorAll: (sel) => {
        if (sel === "[data-slot-error]") return slotError ? [{ getAttribute: () => slotError }] : [];
        return [];
      },
    };
  };

  const absent = mod.inspectComposerHealth(makeDoc({ seatEl: null }));
  assert.equal(absent.missing, true);
  assert.equal(absent.missingReason, "seat-absent");

  const offscreenSeat = {
    attributes: [{ name: "data-composer-seat", value: "" }],
    _style: { display: "flex", visibility: "visible", opacity: "1", position: "static" },
    getBoundingClientRect: () => ({ top: 1200, bottom: 1320, left: 100, right: 900, width: 800, height: 120 }),
    querySelector: () => null,
    querySelectorAll: () => [],
    children: [],
  };
  const offscreen = mod.inspectComposerHealth(makeDoc({ seatEl: offscreenSeat }));
  assert.equal(offscreen.missing, true);
  assert.ok(offscreen.missingReason.startsWith("seat-offscreen:"));

  const withApproval = mod.inspectComposerHealth(makeDoc({ seatEl: null, approvalVisible: true }));
  assert.equal(withApproval.missing, false);
});

test("installComposerSlotGuard prevents permanent abdicate of composer bar and captures raw error stack", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  runInNewContext(src, {
    window: {
      __ModuleLoader__: { load: (m) => { modMap = m; } },
    },
  });
  const mod = modMap.factory(() => null);
  assert.equal(typeof mod.installComposerSlotGuard, "function");

  const calls = [];
  const origFn = function (key, entry, error, info) {
    calls.push({ key, info });
  };
  const mockSlots = { _core: { reportEntryError: origFn } };
  const reported = [];

  const dispose = mod.installComposerSlotGuard(mockSlots, (d) => reported.push(d));
  const boom = new TypeError("Cannot read properties of undefined (reading 'some')");
  mockSlots._core.reportEntryError("conversation.composer.bar", { id: "bar" }, boom, { abdicate: true });
  mockSlots._core.reportEntryError("sidebar.tab", { id: "tab" }, boom, { abdicate: true });

  assert.equal(calls.length, 2);
  assert.equal(calls[0].key, "conversation.composer.bar");
  assert.equal(calls[0].info.abdicate, false);
  assert.equal(calls[1].key, "sidebar.tab");
  assert.equal(calls[1].info.abdicate, true);
  assert.equal(reported.length, 1);
  assert.equal(reported[0].errorName, "TypeError");
  assert.ok(reported[0].errorMessage.includes("reading 'some'"));
  assert.ok(typeof reported[0].errorStack === "string" && reported[0].errorStack.length > 0);
  assert.equal(reported[0].originalAbdicate, true);

  dispose();
  assert.equal(mockSlots._core.reportEntryError, origFn);
});

test("extractSessionDialogSnippet strips leading slash command while keeping prompt body", async () => {
  const { extractSessionDialogSnippet } = await import("./index.js");

  const withSlashPrompt = extractSessionDialogSnippet({
    events: [
      { type: "user/message", data: { content: "/grill-me 向内止血：先把产品唯一真相底库立起来" } },
      { type: "turn/end" },
    ],
  });
  assert.equal(withSlashPrompt.userText, "向内止血：先把产品唯一真相底库立起来");

  const bareCmdOnly = extractSessionDialogSnippet({
    events: [
      { type: "user/message", data: { content: "/compact" } },
      { type: "user/message", data: { content: "/title 自定义标题" } },
      { type: "turn/end" },
    ],
  });
  assert.equal(bareCmdOnly.userText, "");
});

test("generateThreadTopicTitle respects configured titleProvider/titleModel and falls back locally without touching antigravity", async () => {
  const { generateThreadTopicTitle } = await import("./index.js");
  const called = [];
  const llm = {
    listModels: async () => [{ provider: "antigravity", id: "gemini-4-hydrogen" }],
    stream: async function* (opts) {
      called.push({ provider: opts.provider, model: opts.model });
      throw new Error("simulated deepseek timeout");
    },
  };
  const title = await generateThreadTopicTitle({
    llm,
    provider: "deepseek-official",
    model: "deepseek-flash",
    userText: "帮我修复桌面端插件日志膨胀问题",
    assistantText: "已为日志器补充 512KB 自动轮转上限。",
  });
  assert.deepEqual(called, [{ provider: "deepseek-official", model: "deepseek-flash" }]);
  assert.ok(title.length >= 3, "configured provider failure should degrade to local summary instead of calling antigravity");
});

test("HMR cleanup never removes React-managed #dsh-finder-reveal-dock DOM node", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  let dockRemoved = false;
  let styleRemoved = false;
  let slotDisposed = false;
  const mockElements = {
    "dsh-finder-reveal-dock": { remove: () => { dockRemoved = true; } },
    "dsh-finder-reveal-style": { remove: () => { styleRemoved = true; } },
  };
  const mockDoc = {
    head: { appendChild: () => {} },
    body: { appendChild: () => {} },
    createElement: () => ({ id: "", textContent: "" }),
    getElementById: (id) => mockElements[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const mockWin = {
    __ModuleLoader__: { load: (m) => { modMap = m; } },
    addEventListener: () => {},
    removeEventListener: () => {},
    location: { origin: "http://127.0.0.1:62606", href: "http://127.0.0.1:62606/" },
  };
  runInNewContext(src, {
    window: mockWin,
    document: mockDoc,
    console,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval: () => {},
  });
  const mod = modMap.factory((id) => (id === "react" ? { createElement: () => null, useState: (v) => [v, () => {}], useEffect: () => {}, useCallback: (f) => f } : null));
  let cleanupFn = null;
  mod.apply({
    effect: (fn) => { cleanupFn = fn(); },
    slots: {
      inject: (_slot, cb) => { cb(); return () => { slotDisposed = true; }; },
      register: () => () => {},
      _core: { reportEntryError: () => {} },
    },
  });
  assert.equal(typeof cleanupFn, "function");
  cleanupFn();
  assert.equal(slotDisposed, true, "disposeDockSlot must run on HMR cleanup");
  assert.equal(dockRemoved, false, "React-managed #dsh-finder-reveal-dock must NEVER be manually removed");
  assert.equal(styleRemoved, true, "imperative style tag should still be cleaned up");
});

test("reviveComposerBarSlot clears abdicated composer bar entry and marks slot dirty", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  runInNewContext(src, {
    window: { __ModuleLoader__: { load: (m) => { modMap = m; } } },
    setTimeout,
    clearTimeout,
  });
  const mod = modMap.factory(() => null);
  const entry = { id: "official-input-bar" };
  const abdicated = new WeakSet([entry]);
  const rec = { entries: [entry], version: 1 };
  const dirtyCalls = [];
  const slots = {
    _core: {
      abdicated,
      records: new Map([["conversation.composer.bar", rec]]),
      markDirty: (key, r) => dirtyCalls.push({ key, r }),
    },
  };
  const count = mod.reviveComposerBarSlot(slots);
  assert.equal(count, 1);
  assert.equal(abdicated.has(entry), false);
  assert.equal(dirtyCalls.length, 1);
  assert.equal(dirtyCalls[0].key, "conversation.composer.bar");
});

test("HTTP routes enforce DSH connection admission (requestRejection / admit) and fail closed", () => {
  globalThis.__DSH_FINDER_ROUTES_MOUNTED__ = false;

  // 1) 无 connection 服务时绝不裸奔挂载
  const unguardedRoutes = [];
  apply({
    webServer: { register: (r) => { unguardedRoutes.push(r); return () => {}; } },
    effect: (fn) => fn(),
  });
  assert.equal(unguardedRoutes.length, 0);

  // 2) 通过 ctx.inject(["webServer", "connection"]) 挂载后，全部路由必须经过 requestRejection 门禁
  const mountedRoutes = [];
  let injectDeps = null;
  let currentRejection = 401;
  const disposers = [];
  apply({
    inject(deps, cb) {
      injectDeps = deps;
      cb({
        webServer: {
          register: (r) => {
            mountedRoutes.push(r);
            return () => {};
          },
        },
        connection: {
          requestRejection: () => currentRejection,
        },
        effect: (fn) => {
          const d = fn();
          if (typeof d === "function") disposers.push(d);
        },
      });
    },
    effect: (fn) => {
      const d = fn();
      if (typeof d === "function") disposers.push(d);
    },
  });

  assert.deepEqual(injectDeps, ["webServer", "connection"]);
  assert.ok(mountedRoutes.length >= 6);

  const invokeRoute = (route, req) => {
    let status = 0;
    let body = "";
    const res = {
      writeHead(code) { status = code; },
      end(chunk = "") { body += String(chunk); },
    };
    route.handler(req, res);
    return { status, body };
  };

  // 401 未认证拦截
  currentRejection = 401;
  for (const r of mountedRoutes) {
    const out = invokeRoute(r, { method: "GET", url: r.path, headers: {} });
    assert.equal(out.status, 401, `${r.path} must reject 401`);
    assert.equal(out.body, "unauthorized");
  }

  // 403 跨站拦截
  currentRejection = 403;
  const openRoute = mountedRoutes.find((r) => r.path === "/plugins/finder-reveal/open");
  const out403 = invokeRoute(openRoute, { method: "POST", url: "/plugins/finder-reveal/open", headers: {} });
  assert.equal(out403.status, 403);
  assert.equal(out403.body, "forbidden");

  // 3) 兼容仅提供 connection.admit 的宿主与正常放行
  assert.equal(checkDshConnectionRejection({ admit: () => ({ rejection: 403 }) }, {}), 403);
  assert.equal(checkDshConnectionRejection({ admit: () => ({ peer: {} }) }, {}), undefined);
  let called = false;
  const guarded = guardDshRouteHandler({ requestRejection: () => undefined }, () => { called = true; });
  guarded({}, { writeHead() {}, end() {} });
  assert.equal(called, true);

  for (const d of disposers) d();
});

test("readContextPercent ignores dge-quota-btn 100% badge and reads native ContextMeter accurately", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  runInNewContext(src, {
    window: { __ModuleLoader__: { load: (m) => { modMap = m; } } },
    setTimeout,
    clearTimeout,
  });
  const mod = modMap.factory(() => null);
  assert.equal(typeof mod.readContextPercent, "function");

  const makeEl = ({ tag = "button", className = "", id = "", attrs = {}, text = "", top = 860, width = 48, parent = null } = {}) => ({
    tagName: tag.toUpperCase(),
    className,
    id,
    textContent: text,
    parentElement: parent,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    getBoundingClientRect: () => ({ top, width, height: 22 }),
  });

  const quotaBtn = makeEl({
    className: "dge-quota-btn",
    attrs: {
      "data-dge-quota-badge": "1",
      "data-metric-kind": "quota",
      "aria-label": "Google · 外环 5小时池 100% · 内环 周总额度 25%｜点击查看各模型池详情",
    },
    text: "100%",
  });
  const quotaSpan = makeEl({ tag: "span", text: "100%", parent: quotaBtn });
  const nativeZhMeter = makeEl({
    className: "X0HXfW_trigger",
    attrs: { "aria-haspopup": "dialog", "aria-label": "上下文已用 24%" },
    text: "24%",
  });
  const nativeEnMeter = makeEl({
    className: "X0HXfW_trigger",
    attrs: { "aria-haspopup": "dialog", "aria-label": "37% of context used" },
    text: "37%",
  });

  const fakeWin = { innerHeight: 900 };

  // 场景 1：quota 100% 排在原生 ContextMeter 之前，必须精准读到 24 而非 100
  const docWithBoth = {
    querySelectorAll: (sel) => {
      if (sel.includes('aria-haspopup="dialog"')) return [quotaBtn, nativeZhMeter];
      return [quotaBtn, quotaSpan, nativeZhMeter];
    },
  };
  assert.equal(mod.readContextPercent(docWithBoth, fakeWin), 24);

  // 场景 2：空会话尚未出现原生 ContextMeter，仅有 quota 100%，必须返回 null 而非 100
  const docQuotaOnly = {
    querySelectorAll: (sel) => {
      if (sel.includes('aria-haspopup="dialog"')) return [];
      return [quotaBtn, quotaSpan];
    },
  };
  assert.equal(mod.readContextPercent(docQuotaOnly, fakeWin), null);

  // 场景 3：英文界面原生 ContextMeter 同样精准识别
  const docEn = {
    querySelectorAll: (sel) => {
      if (sel.includes('aria-haspopup="dialog"')) return [nativeEnMeter];
      return [nativeEnMeter];
    },
  };
  assert.equal(mod.readContextPercent(docEn, fakeWin), 37);
});

test("createAutoCompactController prevents repeated /acompact loops until occupancy drops", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  runInNewContext(src, {
    window: { __ModuleLoader__: { load: (m) => { modMap = m; } } },
    setTimeout,
    clearTimeout,
  });
  const mod = modMap.factory(() => null);
  const ctrl = mod.createAutoCompactController({ sweetSpot: 65, resetPct: 60, cooldownMs: 90_000 });

  // 首次达到 68% 触发一次
  assert.equal(
    ctrl.evaluate({ sessionId: "s1", pct: 68, autoEnabled: true, backendManaged: false, busy: false, now: 100_000 }),
    true,
  );
  // 即使过了 10 分钟，由于 /acompact 后未发新消息 pct 仍停在 68%，绝不死循环重复触发
  assert.equal(
    ctrl.evaluate({ sessionId: "s1", pct: 68, autoEnabled: true, backendManaged: false, busy: false, now: 700_000 }),
    false,
  );
  // 切到另一会话 s2 若确实达到 70% 且已过冷却可独立触发
  assert.equal(
    ctrl.evaluate({ sessionId: "s2", pct: 70, autoEnabled: true, backendManaged: false, busy: false, now: 800_000 }),
    true,
  );
  // s1 收到新轮次上下文回落至 18% 后自动解锁，后续再次涨到 66% 才允许再次触发
  assert.equal(
    ctrl.evaluate({ sessionId: "s1", pct: 18, autoEnabled: true, backendManaged: false, busy: false, now: 850_000 }),
    false,
  );
  assert.equal(ctrl.isLocked("s1"), false);
  assert.equal(
    ctrl.evaluate({ sessionId: "s1", pct: 66, autoEnabled: true, backendManaged: false, busy: false, now: 950_000 }),
    true,
  );
  // 刷新页面后末尾已有 Session Compacted 时，直接锁定不重复压缩
  assert.equal(
    ctrl.evaluate({ sessionId: "s3", pct: 72, autoEnabled: true, backendManaged: false, busy: false, tailAlreadyCompacted: true, now: 1_200_000 }),
    false,
  );
  assert.equal(ctrl.isLocked("s3"), true);
});

test("computeWorkspacePinOperation and reconcileMoves keep pinned workspaces on top accurately", () => {
  const applyMoves = (order, moves) => {
    const arr = [...order];
    for (const m of moves) {
      const without = arr.filter((x) => x !== m.id);
      const at = m.beforeId === undefined ? without.length : without.indexOf(m.beforeId);
      arr.splice(0, arr.length, ...without.slice(0, at), m.id, ...without.slice(at));
    }
    return arr;
  };

  // 1) 置顶 w3 -> 移至第 1 位
  const r1 = computeWorkspacePinOperation({ currentOrder: ["w1", "w2", "w3", "w4"], pinnedIds: [], targetId: "w3", action: "toggle" });
  assert.equal(r1.ok, true);
  assert.equal(r1.pinned, true);
  assert.deepEqual(r1.pinnedIds, ["w3"]);
  assert.deepEqual(applyMoves(["w1", "w2", "w3", "w4"], r1.moves), ["w3", "w1", "w2", "w4"]);

  // 2) 再置顶 w4 -> w4 成为第 1 位，w3 紧随其后第 2 位
  const r2 = computeWorkspacePinOperation({ currentOrder: ["w3", "w1", "w2", "w4"], pinnedIds: ["w3"], targetId: "w4", action: "toggle" });
  assert.deepEqual(r2.pinnedIds, ["w4", "w3"]);
  assert.deepEqual(applyMoves(["w3", "w1", "w2", "w4"], r2.moves), ["w4", "w3", "w1", "w2"]);

  // 3) 把置顶第 2 位的 w3 移到最顶 -> [w3, w4, w1, w2]
  const r3 = computeWorkspacePinOperation({ currentOrder: ["w4", "w3", "w1", "w2"], pinnedIds: ["w4", "w3"], targetId: "w3", action: "move-top" });
  assert.deepEqual(r3.pinnedIds, ["w3", "w4"]);
  assert.deepEqual(applyMoves(["w4", "w3", "w1", "w2"], r3.moves), ["w3", "w4", "w1", "w2"]);

  // 4) 取消置顶 w3 -> 留在剩余置顶 w4 之后的非置顶第 1 位 [w4, w3, w1, w2]
  const r4 = computeWorkspacePinOperation({ currentOrder: ["w3", "w4", "w1", "w2"], pinnedIds: ["w3", "w4"], targetId: "w3", action: "unpin" });
  assert.equal(r4.pinned, false);
  assert.deepEqual(r4.pinnedIds, ["w4"]);
  assert.deepEqual(applyMoves(["w3", "w4", "w1", "w2"], r4.moves), ["w4", "w3", "w1", "w2"]);

  // 5) 新建项目 wNew 被插到最前面时，reconcile 把已置顶项目拉回顶部且保持未置顶顺序
  const recMoves = computeWorkspaceReconcileMoves({ currentOrder: ["wNew", "w4", "w3", "w1", "w2"], pinnedIds: ["w4"] });
  assert.deepEqual(applyMoves(["wNew", "w4", "w3", "w1", "w2"], recMoves), ["w4", "wNew", "w3", "w1", "w2"]);

  // 6) 封板沉底：把普通项目 w1 直接落到最底 -> [w4, w3, w2, w1]
  const r5 = computeWorkspacePinOperation({ currentOrder: ["w4", "w3", "w1", "w2"], pinnedIds: ["w4"], archivedIds: [], targetId: "w1", action: "archive" });
  assert.equal(r5.ok, true);
  assert.equal(r5.pinned, false);
  assert.equal(r5.archived, true);
  assert.deepEqual(r5.pinnedIds, ["w4"]);
  assert.deepEqual(r5.archivedIds, ["w1"]);
  assert.deepEqual(applyMoves(["w4", "w3", "w1", "w2"], r5.moves), ["w4", "w3", "w2", "w1"]);

  // 7) 把正在置顶的 w4 直接封板沉底 -> 自动取消置顶并落到最后一位（已有封板 w1 之后）
  const r6 = computeWorkspacePinOperation({ currentOrder: ["w4", "w3", "w2", "w1"], pinnedIds: ["w4"], archivedIds: ["w1"], targetId: "w4", action: "toggle-archive" });
  assert.equal(r6.pinned, false);
  assert.equal(r6.archived, true);
  assert.deepEqual(r6.pinnedIds, []);
  assert.deepEqual(r6.archivedIds, ["w1", "w4"]);
  assert.deepEqual(applyMoves(["w4", "w3", "w2", "w1"], r6.moves), ["w3", "w2", "w1", "w4"]);

  // 8) 把已封板但不在最底的 w1 移到最底 -> [w3, w2, w4, w1]
  const r7 = computeWorkspacePinOperation({ currentOrder: ["w3", "w2", "w1", "w4"], pinnedIds: [], archivedIds: ["w1", "w4"], targetId: "w1", action: "move-bottom" });
  assert.deepEqual(r7.archivedIds, ["w4", "w1"]);
  assert.deepEqual(applyMoves(["w3", "w2", "w1", "w4"], r7.moves), ["w3", "w2", "w4", "w1"]);

  // 9) 取消封板 w1 -> 恢复到置顶区之后的普通区第 1 位，剩余封板 w4 仍稳居最底
  const r8 = computeWorkspacePinOperation({ currentOrder: ["w3", "w2", "w4", "w1"], pinnedIds: ["w3"], archivedIds: ["w4", "w1"], targetId: "w1", action: "unarchive" });
  assert.equal(r8.archived, false);
  assert.deepEqual(r8.archivedIds, ["w4"]);
  assert.deepEqual(applyMoves(["w3", "w2", "w4", "w1"], r8.moves), ["w3", "w1", "w2", "w4"]);

  // 10) 三段式 reconcile：新建项目或乱序时同时守护顶部置顶与底部封板，不打乱中间普通项目顺序
  const triMoves = computeWorkspaceReconcileMoves({
    currentOrder: ["wNew", "w4", "w3", "w2", "w1"],
    pinnedIds: ["w3"],
    archivedIds: ["w4", "w1"],
  });
  assert.deepEqual(applyMoves(["wNew", "w4", "w3", "w2", "w1"], triMoves), ["w3", "wNew", "w2", "w4", "w1"]);
});

test("handleWorkspacePinsRequest persists pins, calls workspaceRegistry.insertBefore, and guards origin", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const tempDir = mkdtempSync(join(tmpdir(), "dfr-ws-pins-"));
  const storeFile = join(tempDir, "pinned-workspaces.json");
  try {
    let order = ["w1", "w2", "w3"];
    const titles = { w1: "项目一", w2: "项目二", w3: "项目三" };
    const fakeRegistry = {
      list: () => order.map((id) => ({ id, title: titles[id], path: `/tmp/${id}` })),
      insertBefore: async (id, beforeId) => {
        const without = order.filter((x) => x !== id);
        const at = beforeId === undefined ? without.length : without.indexOf(beforeId);
        order = [...without.slice(0, at), id, ...without.slice(at)];
        return order;
      },
    };
    const makeRes = () => {
      let status = 0;
      let body = "";
      return {
        writeHead(c) { status = c; },
        end(s = "") { body += String(s); },
        get status() { return status; },
        get json() { return JSON.parse(body); },
      };
    };

    // 跨站 403 拒绝
    const r403 = makeRes();
    await handleWorkspacePinsRequest({ method: "GET", headers: { origin: "https://evil.example" } }, r403, { workspaceRegistry: fakeRegistry, storeFile });
    assert.equal(r403.status, 403);

    // POST toggle 置顶 w3
    const reqPost = Readable.from([JSON.stringify({ workspaceId: "w3", action: "toggle" })]);
    reqPost.method = "POST";
    reqPost.headers = { origin: "http://127.0.0.1:54256" };
    const rPost = makeRes();
    await handleWorkspacePinsRequest(reqPost, rPost, { workspaceRegistry: fakeRegistry, storeFile });
    assert.equal(rPost.status, 200);
    assert.equal(rPost.json.ok, true);
    assert.equal(rPost.json.pinned, true);
    assert.deepEqual(rPost.json.pinnedIds, ["w3"]);
    assert.deepEqual(order, ["w3", "w1", "w2"]);
    assert.deepEqual(readPinnedWorkspaceIds(storeFile), ["w3"]);

    // GET 读取重启后依然持久存在
    const rGet = makeRes();
    await handleWorkspacePinsRequest({ method: "GET", headers: { origin: "http://127.0.0.1:54256" } }, rGet, { workspaceRegistry: fakeRegistry, storeFile });
    assert.equal(rGet.status, 200);
    assert.deepEqual(rGet.json.pinnedIds, ["w3"]);
    assert.deepEqual(rGet.json.archivedIds, []);

    // POST archive 封板沉底 w1 -> 移到最底并持久化
    const reqArch = Readable.from([JSON.stringify({ workspaceId: "w1", action: "archive" })]);
    reqArch.method = "POST";
    reqArch.headers = { origin: "http://127.0.0.1:54256" };
    const rArch = makeRes();
    await handleWorkspacePinsRequest(reqArch, rArch, { workspaceRegistry: fakeRegistry, storeFile });
    assert.equal(rArch.status, 200);
    assert.equal(rArch.json.ok, true);
    assert.equal(rArch.json.archived, true);
    assert.deepEqual(rArch.json.pinnedIds, ["w3"]);
    assert.deepEqual(rArch.json.archivedIds, ["w1"]);
    assert.deepEqual(order, ["w3", "w2", "w1"]);
    assert.deepEqual(readWorkspacePinState(storeFile), { pinnedIds: ["w3"], archivedIds: ["w1"] });
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test("installWorkspacePinController registers native workspace context menu and marks pinned rows without mutating React children", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let modMap = null;
  runInNewContext(src, {
    window: { __ModuleLoader__: { load: (m) => { modMap = m; } } },
    setTimeout,
    clearTimeout,
  });
  const mod = modMap.factory(() => null);

  const makeRow = (wsId) => {
    const attrs = new Map([["data-row-key", `workspace:${wsId}`]]);
    return {
      children: [],
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      hasAttribute: (k) => attrs.has(k),
      removeAttribute: (k) => attrs.delete(k),
      getBoundingClientRect: () => ({ left: 8, right: 240, top: 60, height: 32, width: 232 }),
    };
  };
  const row1 = makeRow("w1");
  const row2 = makeRow("w2");
  const row3 = makeRow("w3");
  const row4 = makeRow("w4");
  const row5 = makeRow("w5");

  const bodyChildren = [];
  const fakeDoc = {
    body: { appendChild: (el) => bodyChildren.push(el) },
    createElement: (tag) => ({
      tagName: tag.toUpperCase(),
      style: {},
      setAttribute() {},
      addEventListener() {},
      appendChild() {},
      remove() {},
    }),
    getElementById: () => null,
    querySelectorAll: () => [row1, row2, row3, row4, row5],
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const fakeWin = {
    location: { origin: "http://127.0.0.1:54256" },
    addEventListener: () => {},
    removeEventListener: () => {},
    localStorage: { getItem: () => null, setItem: () => {} },
  };

  let registeredMenu = null;
  const fakeCtx = {
    workspaces: {
      list: {
        getSnapshot: () => ({
          items: [
            { workspaceId: "w1", title: "项目一", path: "/tmp/w1" },
            { workspaceId: "w2", title: "项目二", path: "/tmp/w2" },
            { workspaceId: "w3", title: "项目三", path: "/tmp/w3" },
            { workspaceId: "w4", title: "项目四", path: "/tmp/w4" },
            { workspaceId: "w5", title: "项目五", path: "/tmp/w5" },
          ],
        }),
        subscribe: () => () => {},
      },
      insertBefore: async () => {},
    },
    contextMenus: {
      register: (def) => {
        registeredMenu = def;
        return () => {};
      },
    },
  };

  const fakeFetch = async (_url, init) => {
    if (!init || init.method === "GET") {
      return { ok: true, status: 200, json: async () => ({ ok: true, pinnedIds: ["w1", "w2"], archivedIds: ["w4", "w5"] }) };
    }
    return { ok: true, status: 200, json: async () => ({ ok: true, pinnedIds: ["w1", "w2"], archivedIds: ["w4", "w5"], pinned: true, archived: false, appliedOnHost: true }) };
  };

  const ctrl = mod.installWorkspacePinController(fakeCtx, {
    document: fakeDoc,
    window: fakeWin,
    fetch: fakeFetch,
    showToast: () => {},
    apiOrigin: "http://127.0.0.1:54256",
  });
  await new Promise((r) => setTimeout(r, 20));

  assert.equal(bodyChildren.length, 1, "should mount single floating action container on document.body");
  assert.equal(row1.getAttribute("data-dfr-ws-pinned"), "1");
  assert.equal(row1.hasAttribute("data-dfr-ws-pinned-last"), false);
  assert.equal(row2.getAttribute("data-dfr-ws-pinned"), "1");
  assert.equal(row2.getAttribute("data-dfr-ws-pinned-last"), "1");
  assert.equal(row3.hasAttribute("data-dfr-ws-pinned"), false);
  assert.equal(row3.hasAttribute("data-dfr-ws-archived"), false);
  assert.equal(row4.getAttribute("data-dfr-ws-archived"), "1");
  assert.equal(row4.getAttribute("data-dfr-ws-archived-first"), "1");
  assert.equal(row5.getAttribute("data-dfr-ws-archived"), "1");
  assert.equal(row5.hasAttribute("data-dfr-ws-archived-first"), false);
  assert.equal(row1.children.length, 0, "must never inject child DOM nodes inside React-managed workspace rows");

  assert.ok(registeredMenu && registeredMenu.target === "workspace");
  const w3Items = registeredMenu.resolve({ workspaceId: "w3", displayTitle: "项目三" });
  assert.deepEqual(Array.from(w3Items, (i) => i.label), ["置顶项目", "封板沉底"]);
  const w1Items = registeredMenu.resolve({ workspaceId: "w1", displayTitle: "项目一" });
  assert.deepEqual(Array.from(w1Items, (i) => i.label), ["取消置顶", "封板沉底"]);
  const w2Items = registeredMenu.resolve({ workspaceId: "w2", displayTitle: "项目二" });
  assert.deepEqual(Array.from(w2Items, (i) => i.label), ["移到最顶", "取消置顶", "封板沉底"]);
  const w4Items = registeredMenu.resolve({ workspaceId: "w4", displayTitle: "项目四" });
  assert.deepEqual(Array.from(w4Items, (i) => i.label), ["置顶项目", "移到最底", "取消封板"]);
  const w5Items = registeredMenu.resolve({ workspaceId: "w5", displayTitle: "项目五" });
  assert.deepEqual(Array.from(w5Items, (i) => i.label), ["置顶项目", "取消封板"]);

  ctrl.dispose();
  assert.equal(row4.hasAttribute("data-dfr-ws-archived"), false);
  assert.equal(row4.hasAttribute("data-dfr-ws-archived-first"), false);
});

test("createSessionAutoPinController AI回完与审批自动置顶、回复自动撤销，且绝不误撤手动置顶", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const tmpDir = mkdtempSync(join(tmpdir(), "dfr-autopin-"));
  const storeFile = join(tmpDir, "auto-pinned-sessions.json");

  try {
    // 模拟官方 workspaceRegistry（含手动置顶 s-manual、已归档 s-archived、普通会话 s-normal）
    const pinnedList = ["s-manual"];
    const archivedSet = new Set(["s-archived"]);
    const pinCalls = [];
    const unpinCalls = [];
    const registry = {
      list: () => [
        { id: "w1", sessionIds: ["s-normal", "s-manual", "s-approval", "s-archived"] },
      ],
      get pinnedSessionIds() {
        return [...pinnedList];
      },
      get archivedSessionIds() {
        return [...archivedSet];
      },
      pinSession: async (sid) => {
        pinCalls.push(sid);
        const idx = pinnedList.indexOf(sid);
        if (idx >= 0) pinnedList.splice(idx, 1);
        pinnedList.unshift(sid);
      },
      unpinSession: async (sid) => {
        unpinCalls.push(sid);
        const idx = pinnedList.indexOf(sid);
        if (idx >= 0) pinnedList.splice(idx, 1);
      },
    };

    const listeners = new Map();
    const fakeCtx = {
      on: (eventName, fn) => {
        if (!listeners.has(eventName)) listeners.set(eventName, []);
        listeners.get(eventName).push(fn);
        return () => {
          const arr = listeners.get(eventName) || [];
          const i = arr.indexOf(fn);
          if (i >= 0) arr.splice(i, 1);
        };
      },
    };
    const emitSession = (sid, ev) => {
      for (const fn of listeners.get("session/event") || []) fn({ id: sid }, ev);
    };

    const ctrl = createSessionAutoPinController({
      getWorkspaceRegistry: () => registry,
      storeFile,
      defaultEnabled: true,
    });
    const detach = ctrl.attachEvents(fakeCtx);

    // 1. 普通会话 AI 回完 (turn/end) -> 自动置顶到最顶第 1 位
    emitSession("s-normal", { type: "turn/end", reason: { kind: "completed" } });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList[0], "s-normal");
    assert.equal(ctrl.getSnapshot().items["s-normal"]?.autoPinned, true);
    assert.equal(ctrl.getSnapshot().items["s-normal"]?.reason, "turn_end");

    // 2. 用户在 s-normal 发送回复 (user/message) -> 自动撤销置顶还回去
    emitSession("s-normal", { type: "user/message" });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList.includes("s-normal"), false);
    assert.equal(ctrl.getSnapshot().items["s-normal"], undefined);
    assert.deepEqual(unpinCalls, ["s-normal"]);

    // 3. 原本已手动置顶的 s-manual 回完 -> 不抢占置顶归属权，仅亮角标；用户回复后绝不误撤手动置顶
    emitSession("s-manual", { type: "turn/end", reason: { kind: "completed" } });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(ctrl.getSnapshot().items["s-manual"]?.autoPinned, false);
    emitSession("s-manual", { type: "user/message" });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList.includes("s-manual"), true, "must never unpin user's manually pinned session");
    assert.equal(ctrl.getSnapshot().items["s-manual"], undefined);

    // 4. 审批瀑布流 approval/request -> 立刻旁路置顶，审批结果返回后自动撤销
    let resolveApproval;
    const approvalFn = listeners.get("approval/request")[0];
    const approvalResult = approvalFn(
      { agent: { session: { id: "s-approval" } } },
      () => new Promise((res) => { resolveApproval = res; }),
    );
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList[0], "s-approval");
    assert.equal(ctrl.getSnapshot().items["s-approval"]?.reason, "approval");
    resolveApproval({ decision: "accept" });
    assert.deepEqual(await approvalResult, { decision: "accept" });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList.includes("s-approval"), false);

    // 5. 内部临时会话、已归档会话、未知会话、用户主动取消回合均不瞎顶
    const beforePinCalls = pinCalls.length;
    emitSession("dsh-title-abc", { type: "turn/end", reason: { kind: "completed" } });
    emitSession("s-archived", { type: "turn/end", reason: { kind: "completed" } });
    emitSession("s-unknown-999", { type: "turn/end", reason: { kind: "completed" } });
    emitSession("s-normal", { type: "turn/end", reason: { kind: "cancelled" } });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinCalls.length, beforePinCalls);

    // 6. 提问卡 tool/call 置顶，tool/result 撤销
    emitSession("s-normal", { type: "tool/call", data: { name: "ask_user_question" } });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList[0], "s-normal");
    assert.equal(ctrl.getSnapshot().items["s-normal"]?.reason, "question");
    emitSession("s-normal", { type: "tool/result", data: { name: "ask_user_question" } });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList.includes("s-normal"), false);

    // 7. 用户在侧边栏手动取消某条自动置顶 -> reconcile 静默清理，不反复顶回
    emitSession("s-normal", { type: "turn/end", reason: { kind: "completed" } });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(pinnedList[0], "s-normal");
    pinnedList.splice(pinnedList.indexOf("s-normal"), 1);
    assert.equal(ctrl.reconcileWithRegistry(), true);
    assert.equal(ctrl.getSnapshot().items["s-normal"], undefined);

    detach();
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("handleAutoPinsRequest 路由鉴权与 toggle/clear 控制正常", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const tmpDir = mkdtempSync(join(tmpdir(), "dfr-autopin-api-"));
  const storeFile = join(tmpDir, "auto-pinned-sessions.json");

  try {
    const pinned = [];
    const registry = {
      list: () => [{ id: "w1", sessionIds: ["s1"] }],
      get pinnedSessionIds() { return [...pinned]; },
      pinSession: async (sid) => { pinned.unshift(sid); },
      unpinSession: async (sid) => {
        const i = pinned.indexOf(sid);
        if (i >= 0) pinned.splice(i, 1);
      },
    };
    const ctrl = createSessionAutoPinController({ getWorkspaceRegistry: () => registry, storeFile });
    await ctrl.markNeedsAttention("s1", "turn_end");

    const callApi = async (method, body = null, origin = "http://127.0.0.1:62564") => {
      const req = Readable.from(body ? [JSON.stringify(body)] : []);
      req.method = method;
      req.headers = { host: "127.0.0.1:62564", ...(origin ? { origin } : {}) };
      let status = 0;
      let raw = "";
      const res = {
        writeHead: (code) => { status = code; },
        end: (txt) => { raw = String(txt || ""); },
      };
      await handleAutoPinsRequest(req, res, { controller: ctrl });
      return { status, json: JSON.parse(raw) };
    };

    const evil = await callApi("GET", null, "https://evil.example.com");
    assert.equal(evil.status, 403);

    const g1 = await callApi("GET");
    assert.equal(g1.status, 200);
    assert.equal(g1.json.enabled, true);
    assert.equal(g1.json.items.s1.reason, "turn_end");

    const cleared = await callApi("POST", { action: "clear" });
    assert.equal(cleared.status, 200);
    assert.equal(cleared.json.unpinnedCount, 1);
    assert.equal(pinned.length, 0);

    const toggled = await callApi("POST", { action: "disable" });
    assert.equal(toggled.json.enabled, false);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("installSessionAutoPinBadgeController 在对话行无侵入打上待回/审批角标并在撤销后清除", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let registered = null;
  const fakeWindow = {
    __ModuleLoader__: { load(spec) { registered = spec; } },
    __DSH_BOOT__: { apiOrigin: "http://127.0.0.1:62564" },
    location: { origin: "http://127.0.0.1:62564" },
  };
  new Function("window", "document", "console", src)(fakeWindow, undefined, console);
  const mod = registered.factory(() => ({}));

  const makeRow = (sid) => {
    const attrs = new Map([["data-row-key", `session:${sid}`]]);
    return {
      children: [],
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      hasAttribute: (k) => attrs.has(k),
      removeAttribute: (k) => attrs.delete(k),
    };
  };
  const r1 = makeRow("s1");
  const r2 = makeRow("s2");
  const r3 = makeRow("s3");

  let hostItems = {
    s1: { autoPinned: true, reason: "turn_end" },
    s2: { autoPinned: true, reason: "approval" },
  };
  let subCb = null;
  const fakeCtx = {
    workspaces: {
      list: {
        subscribe: (cb) => {
          subCb = cb;
          return () => {};
        },
      },
    },
  };
  const ctrl = mod.installSessionAutoPinBadgeController(fakeCtx, {
    document: {
      visibilityState: "visible",
      querySelectorAll: () => [r1, r2, r3],
      addEventListener: () => {},
      removeEventListener: () => {},
    },
    window: {
      location: { origin: "http://127.0.0.1:62564" },
      addEventListener: () => {},
      removeEventListener: () => {},
      localStorage: { getItem: () => null, setItem: () => {} },
    },
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, enabled: true, items: hostItems }) }),
    apiOrigin: "http://127.0.0.1:62564",
    pollIntervalMs: 0,
  });

  await new Promise((r) => setTimeout(r, 25));
  assert.equal(r1.getAttribute("data-dfr-autopin"), "turn_end");
  assert.equal(r1.getAttribute("data-dfr-autopin-label"), "待回");
  assert.equal(r2.getAttribute("data-dfr-autopin"), "approval");
  assert.equal(r2.getAttribute("data-dfr-autopin-label"), "审批");
  assert.equal(r3.hasAttribute("data-dfr-autopin"), false);
  assert.equal(r1.children.length, 0, "must never mutate React children inside session rows");

  // 模拟用户回复 s1 -> 后端撤销后 workspaces.list 推送触发刷新 -> 角标立刻摘除
  hostItems = { s2: { autoPinned: true, reason: "approval" } };
  subCb?.();
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(r1.hasAttribute("data-dfr-autopin"), false);
  assert.equal(r1.hasAttribute("data-dfr-autopin-label"), false);
  assert.equal(r2.getAttribute("data-dfr-autopin"), "approval");

  ctrl.dispose();
  assert.equal(r2.hasAttribute("data-dfr-autopin"), false, "dispose must clean up autopin badge attributes");
  assert.equal(r2.hasAttribute("data-dfr-autopin-label"), false);
});

test("hideDshBriefBlocks 严格豁免 <pre>/<code> 代码块、支持流式补全并在复用时恢复", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let registered = null;
  const fakeWindow = {
    __ModuleLoader__: { load(spec) { registered = spec; } },
  };
  new Function("window", "document", "console", src)(fakeWindow, undefined, console);
  const mod = registered.factory(() => ({}));

  const makeEl = (tag, text, { parent = null, ancestors = [], children = [] } = {}) => {
    const attrs = new Map();
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      textContent: text,
      style: { display: "" },
      dataset: {},
      isConnected: true,
      parentElement: parent,
      children,
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
      setAttribute: (k, v) => attrs.set(k, String(v)),
      hasAttribute: (k) => attrs.has(k),
      removeAttribute: (k) => attrs.delete(k),
      closest: (sel) => {
        const parts = sel.split(",").map((s) => s.trim().toUpperCase());
        for (const anc of [el, ...ancestors]) {
          if (parts.includes(anc.tagName)) return anc;
        }
        return null;
      },
      querySelector: (sel) => {
        const parts = sel.split(",").map((s) => s.trim().toUpperCase());
        return children.find((c) => parts.includes(c.tagName)) || null;
      },
      querySelectorAll: () => [],
    };
    return el;
  };

  // 1. Markdown 代码块与行内代码中的 dsh-brief 示例必须完整保留、禁止隐藏
  const preBlock = makeEl("pre", "");
  const codeInPre = makeEl("code", "<!-- dsh-brief\n- 代码示例\n-->", { parent: preBlock, ancestors: [preBlock] });
  const briefTagInPre = makeEl("dsh-brief", "示例", { parent: preBlock, ancestors: [preBlock] });
  const inlineCode = makeEl("code", "<dsh-brief>示例</dsh-brief>");
  const pWrappingCode = makeEl("p", "<dsh-brief>示例</dsh-brief>", { children: [inlineCode] });

  // 2. 真正的隐藏注释段落 & <dsh-brief> 标签应隐藏且保留原 textContent
  const realBriefTag = makeEl("dsh-brief", "- 真摘要");
  const streamingBriefP = makeEl("p", "<!-- dsh-brief\n- 流式半截");
  const normalP = makeEl("p", "正常回答正文");

  const docRoot = {
    isConnected: true,
    querySelectorAll: (sel) => {
      if (sel === "dsh-brief") return [briefTagInPre, realBriefTag];
      if (sel === "p") return [pWrappingCode, streamingBriefP, normalP];
      return [];
    },
  };

  mod.hideDshBriefBlocks([docRoot]);

  assert.equal(preBlock.style.display, "");
  assert.equal(codeInPre.style.display, "");
  assert.equal(briefTagInPre.style.display, "", "code/pre 内的 <dsh-brief> 不得被隐藏");
  assert.equal(pWrappingCode.style.display, "", "仅包裹 <code> 的 <p> 示例不得被隐藏");
  assert.equal(realBriefTag.style.display, "none");
  assert.equal(realBriefTag.getAttribute("aria-hidden"), "true");
  assert.equal(realBriefTag.textContent, "- 真摘要", "不得破坏原始拷贝文本");
  assert.equal(normalP.style.display, "");
  assert.equal(normalP.dataset.dshBriefDone, "1");

  // 3. 流式未闭合前缀暂不锁死，补全闭合标签后应立刻隐藏
  assert.equal(streamingBriefP.style.display, "");
  assert.equal(streamingBriefP.dataset.dshBriefDone, "0");
  streamingBriefP.textContent = "<!-- dsh-brief\n- 流式完成\n-->";
  mod.hideDshBriefBlocks([docRoot]);
  assert.equal(streamingBriefP.style.display, "none");
  assert.equal(streamingBriefP.getAttribute("data-dsh-brief-hidden"), "1");

  // 4. React DOM 复用该节点为普通正文时必须自动恢复显示
  streamingBriefP.textContent = "已复用的普通段落";
  mod.hideDshBriefBlocks([docRoot]);
  assert.equal(streamingBriefP.style.display, "");
  assert.equal(streamingBriefP.hasAttribute("data-dsh-brief-hidden"), false);
});

test("classifyMutationBatch 在流式输出时增量过滤，绝不因正文 token 或自有浮层触发全量扫描", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let registered = null;
  const fakeWindow = {
    __ModuleLoader__: { load(spec) { registered = spec; } },
  };
  new Function("window", "document", "console", src)(fakeWindow, undefined, console);
  const mod = registered.factory(() => ({}));

  const selHas = (sel, token) =>
    sel
      .split(",")
      .map((s) => s.trim())
      .includes(token);
  const mkNode = (tag, { matched = [], contained = [], ancestors = [] } = {}) => ({
    nodeType: 1,
    tagName: tag.toUpperCase(),
    closest: (sel) => {
      for (const anc of ancestors) {
        if (anc.matches?.(sel)) return anc;
      }
      return matched.some((m) => selHas(sel, m)) ? { tagName: tag.toUpperCase() } : null;
    },
    matches: (sel) => matched.some((m) => selHas(sel, m)),
    querySelector: (sel) => (contained.some((c) => selHas(sel, c)) ? { nodeType: 1 } : null),
  });

  // 1. 自有浮层（#dfr-live-drawer）和流式纯 <span> token 不得触发任何全量扫描或侧边栏重算
  const ownOverlayTarget = mkNode("div", { matched: ["#dfr-live-drawer"] });
  const streamingSpanTarget = mkNode("div", { matched: ["[data-conversation-content]"] });
  const streamingTokenSpan = mkNode("span");
  const codeTarget = mkNode("code", { ancestors: [mkNode("pre", { matched: ["pre"] })] });

  const batchIdle = mod.classifyMutationBatch([
    { type: "childList", target: ownOverlayTarget, addedNodes: [mkNode("div")], removedNodes: [] },
    { type: "childList", target: streamingSpanTarget, addedNodes: [streamingTokenSpan], removedNodes: [] },
    { type: "childList", target: codeTarget, addedNodes: [{ nodeType: 3 }], removedNodes: [] },
  ]);
  assert.equal(batchIdle.needTables, false);
  assert.equal(batchIdle.needHeal, false);
  assert.equal(batchIdle.needWsPins, false);
  assert.equal(batchIdle.tableRoots.size, 0);

  // 2. 新增表格或侧边栏行时仅精准点亮对应通道与脏子树
  const tableEl = mkNode("table", { matched: ["table"] });
  const sessionRow = mkNode("div", { matched: ['[data-row-key^="session:"]'] });
  const batchDirty = mod.classifyMutationBatch([
    { type: "childList", target: streamingSpanTarget, addedNodes: [tableEl], removedNodes: [] },
    { type: "childList", target: mkNode("div"), addedNodes: [sessionRow], removedNodes: [] },
  ]);
  assert.equal(batchDirty.needTables, true);
  assert.equal(batchDirty.tableRoots.has(tableEl), true);
  assert.equal(batchDirty.needWsPins, true);
  assert.equal(batchDirty.needHeal, false);
});

test("createSessionAutoPinController 并发竞态防护: question->result 串行清理且 inFlight 不被 reconcile 误删", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const tmpDir = mkdtempSync(join(tmpdir(), "dfr-autopin-race-"));
  const storeFile = join(tmpDir, "auto-pinned-sessions.json");

  try {
    const pinnedList = [];
    let releasePin;
    const registry = {
      list: () => [{ id: "w1", sessionIds: ["s1"] }],
      get pinnedSessionIds() { return [...pinnedList]; },
      pinSession: async (sid) => {
        await new Promise((res) => { releasePin = res; });
        if (!pinnedList.includes(sid)) pinnedList.unshift(sid);
      },
      unpinSession: async (sid) => {
        const i = pinnedList.indexOf(sid);
        if (i >= 0) pinnedList.splice(i, 1);
      },
    };

    const listeners = new Map();
    const fakeCtx = {
      on: (eventName, fn) => {
        if (!listeners.has(eventName)) listeners.set(eventName, []);
        listeners.get(eventName).push(fn);
        return () => {};
      },
    };

    const ctrl = createSessionAutoPinController({
      getWorkspaceRegistry: () => registry,
      storeFile,
      defaultEnabled: true,
    });
    const detach = ctrl.attachEvents(fakeCtx);
    const emit = (ev) => {
      for (const fn of listeners.get("session/event") || []) fn({ id: "s1" }, ev);
    };

    // 1. 提问卡触发置顶，pinSession 正在异步执行中；立刻同步调用 reconcileWithRegistry() 不得破坏状态
    emit({ type: "tool/call", data: { name: "ask_user_question" } });
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(ctrl.reconcileWithRegistry(), false, "inFlight 期间不得误删记录");

    // 2. 在 pinSession 尚未完成前，tool/result 紧接着到达 -> 必须排队在置顶完成后自动撤销，不能因旧状态未写入而漏清
    emit({ type: "tool/result", data: { name: "ask_user_question" } });
    releasePin();
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(pinnedList.includes("s1"), false, "question 结束后必须正确 unpin");
    assert.equal(ctrl.getSnapshot().items["s1"], undefined);

    // 3. 若 registry 未提供 pinnedSessionIds（为 undefined），reconcileWithRegistry 不得误删已跟踪的自动置顶
    const registryWithoutPinnedProp = {
      list: () => [{ id: "w1", sessionIds: ["s1"] }],
      pinSession: async (sid) => { pinnedList.unshift(sid); },
      unpinSession: async (sid) => {
        const i = pinnedList.indexOf(sid);
        if (i >= 0) pinnedList.splice(i, 1);
      },
    };
    const ctrl2 = createSessionAutoPinController({
      getWorkspaceRegistry: () => registryWithoutPinnedProp,
      storeFile,
    });
    await ctrl2.markNeedsAttention("s1", "turn_end");
    assert.equal(ctrl2.reconcileWithRegistry(), false);
    assert.equal(ctrl2.getSnapshot().items["s1"]?.reason, "turn_end");

    detach();
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("installSessionAutoPinBadgeController 并发刷新防丢更新且异步 inject 在卸载后不泄漏", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  let registered = null;
  const fakeWindow = {
    __ModuleLoader__: { load(spec) { registered = spec; } },
    __DSH_BOOT__: { apiOrigin: "http://127.0.0.1:62564" },
    location: { origin: "http://127.0.0.1:62564" },
  };
  new Function("window", "document", "console", src)(fakeWindow, undefined, console);
  const mod = registered.factory(() => ({}));

  let fetchCount = 0;
  let releaseFirstFetch;
  let secondFetchItems = { s1: { autoPinned: true, reason: "approval" } };
  let injectCb = null;
  let subscribedCount = 0;

  const ctrl = mod.installSessionAutoPinBadgeController(
    {
      inject: (_deps, cb) => { injectCb = cb; },
    },
    {
      document: {
        visibilityState: "visible",
        querySelectorAll: () => [],
        addEventListener: () => {},
        removeEventListener: () => {},
      },
      window: {
        location: { origin: "http://127.0.0.1:62564" },
        addEventListener: () => {},
        removeEventListener: () => {},
        localStorage: { getItem: () => null, setItem: () => {} },
      },
      fetch: async () => {
        fetchCount += 1;
        if (fetchCount === 1) {
          await new Promise((r) => { releaseFirstFetch = r; });
          return { ok: true, status: 200, json: async () => ({ ok: true, items: {} }) };
        }
        return { ok: true, status: 200, json: async () => ({ ok: true, items: secondFetchItems }) };
      },
      pollIntervalMs: 0,
    },
  );

  // 第 1 次请求在途时触发第 2 次刷新 -> 完成后必须自动补拉第 2 次最新快照
  await new Promise((r) => setTimeout(r, 10));
  void ctrl.refresh();
  releaseFirstFetch();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(fetchCount, 2);
  assert.equal(ctrl.getItems().s1?.reason, "approval");

  // 卸载后再触发延迟的 ctx.inject 回调 -> 绝不再订阅 workspaces.list
  ctrl.dispose();
  injectCb?.({
    workspaces: {
      list: {
        subscribe: () => {
          subscribedCount += 1;
          return () => {};
        },
      },
    },
  });
  assert.equal(subscribedCount, 0, "已卸载控制器不得再响应延迟的 ctx.inject");
});

test("handleViewRequest 支持常见位图预览与下载，前端同时覆盖专业图档与三维设计直开名单", () => {
  const mkRes = () => {
    let status = 0;
    let headers = {};
    let body = null;
    return {
      writeHead(code, h) {
        status = code;
        headers = h || {};
      },
      end(chunk) {
        body = chunk;
      },
      get status() { return status; },
      get headers() { return headers; },
      get body() { return body; },
    };
  };

  const cases = [
    [".png", "image/png"],
    [".jpg", "image/jpeg"],
    [".jpeg", "image/jpeg"],
    [".webp", "image/webp"],
    [".gif", "image/gif"],
    [".bmp", "image/bmp"],
    [".avif", "image/avif"],
    [".ico", "image/x-icon"],
  ];
  const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

  for (const [ext, expectedMime] of cases) {
    const res = mkRes();
    handleViewRequest(
      { method: "GET", url: `/plugins/finder-reveal/view?path=/Users/demo/sample${ext}`, headers: {} },
      res,
      {
        exists: () => true,
        stat: () => ({ isFile: () => true, size: fakePng.length }),
        readFile: () => fakePng,
      },
    );
    assert.equal(res.status, 200, `${ext} 应允许通过 /view 预览`);
    assert.equal(res.headers["Content-Type"], expectedMime);
    assert.equal(res.headers["X-Content-Type-Options"], "nosniff");
    assert.equal(Buffer.compare(res.body, fakePng), 0);
  }

  const dlRes = mkRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/Users/demo/poster.png&download=1", headers: {} },
    dlRes,
    {
      exists: () => true,
      stat: () => ({ isFile: () => true, size: fakePng.length }),
      readFile: () => fakePng,
    },
  );
  assert.equal(dlRes.status, 200);
  assert.match(String(dlRes.headers["Content-Disposition"] || ""), /attachment; filename="poster\.png"/);

  const clientSrc = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  const imgMatch = clientSrc.match(/const IMAGE_EXT_RE = (\/[^;]+\/[a-z]*);/);
  const extMatch = clientSrc.match(/const EXTERNAL_DOC_EXT_RE = (\/[^;]+\/[a-z]*);/);
  assert.ok(imgMatch, "client.js 应定义 IMAGE_EXT_RE");
  assert.ok(extMatch, "client.js 应定义 EXTERNAL_DOC_EXT_RE");

  const imgRe = eval(imgMatch[1]);
  const extRe = eval(extMatch[1]);
  for (const sample of ["a.png", "a.PNG", "a.jpg", "a.jpeg", "a.webp", "a.gif", "a.bmp", "a.avif", "a.ico"]) {
    assert.equal(imgRe.test(`/tmp/${sample}`), true, `${sample} 应命中内置看图弹窗`);
  }
  for (const sample of [
    "a.heic", "a.heif", "a.tif", "a.tiff", "a.psd", "a.ai", "a.eps",
    "a.3dm", "a.step", "a.stp", "a.obj", "a.glb", "a.blend", "a.csv", "a.pdf", "a.docx",
  ]) {
    assert.equal(extRe.test(`/tmp/${sample}`), true, `${sample} 应命中左键系统直开名单`);
  }
});

test("createSessionAutoPinController markViewed 与 handleAutoPinsRequest viewed 仅缩回已完成/异常自动置顶，保留审批/待选与手动置顶", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const tmpDir = mkdtempSync(join(tmpdir(), "dfr-autopin-viewed-"));
  const storeFile = join(tmpDir, "auto-pinned-sessions.json");

  try {
    const pinnedList = ["s-manual"];
    const unpinCalls = [];
    const registry = {
      list: () => [
        { id: "w1", sessionIds: ["s-done", "s-err", "s-approval", "s-question", "s-manual"] },
      ],
      get pinnedSessionIds() { return [...pinnedList]; },
      pinSession: async (sid) => {
        const idx = pinnedList.indexOf(sid);
        if (idx >= 0) pinnedList.splice(idx, 1);
        pinnedList.unshift(sid);
      },
      unpinSession: async (sid) => {
        unpinCalls.push(sid);
        const idx = pinnedList.indexOf(sid);
        if (idx >= 0) pinnedList.splice(idx, 1);
      },
    };

    const ctrl = createSessionAutoPinController({ getWorkspaceRegistry: () => registry, storeFile });
    await ctrl.markNeedsAttention("s-done", "turn_end");
    await ctrl.markNeedsAttention("s-err", "error");
    await ctrl.markNeedsAttention("s-approval", "approval");
    await ctrl.markNeedsAttention("s-question", "question");
    await ctrl.markNeedsAttention("s-manual", "turn_end");

    // 1. 已完成(turn_end)和异常(error)会话点开看过 -> 自动缩回(unpin)
    const rDone = await ctrl.markViewed("s-done");
    assert.equal(rDone.ok, true);
    assert.equal(rDone.unpinned, true);
    assert.equal(pinnedList.includes("s-done"), false);

    // 2. 通过 HTTP POST action="viewed" 缩回异常会话
    const req = Readable.from([JSON.stringify({ action: "viewed", sessionId: "s-err" })]);
    req.method = "POST";
    req.headers = { host: "127.0.0.1:62564", origin: "http://127.0.0.1:62564" };
    let status = 0;
    let raw = "";
    const res = {
      writeHead: (code) => { status = code; },
      end: (txt) => { raw = String(txt || ""); },
    };
    await handleAutoPinsRequest(req, res, { controller: ctrl });
    assert.equal(status, 200);
    const body = JSON.parse(raw);
    assert.equal(body.ok, true);
    assert.equal(body.result.unpinned, true);
    assert.equal(pinnedList.includes("s-err"), false);

    // 3. 审批(approval)和待选(question)阻塞会话点开看过 -> 绝不缩回
    const rApp = await ctrl.markViewed("s-approval");
    assert.equal(rApp.ok, false);
    assert.equal(rApp.skipped, "reason_mismatch");
    assert.equal(pinnedList.includes("s-approval"), true);

    const rQ = await ctrl.markViewed("s-question");
    assert.equal(rQ.ok, false);
    assert.equal(rQ.skipped, "reason_mismatch");
    assert.equal(pinnedList.includes("s-question"), true);

    // 4. 手动置顶会话点开看过 -> 清角标但不取消手动置顶
    const rManual = await ctrl.markViewed("s-manual");
    assert.equal(rManual.ok, true);
    assert.equal(rManual.unpinned, false);
    assert.equal(pinnedList.includes("s-manual"), true);
    assert.equal(ctrl.getSnapshot().items["s-manual"], undefined);
    assert.deepEqual(unpinCalls, ["s-done", "s-err"]);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("client installSessionAutoPinBadgeController 点开/切离已完成自动置顶会话时自动发送 viewed，不误消审批会话", async () => {
  const clientSrc = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  const start = clientSrc.indexOf("function installSessionAutoPinBadgeController(");
  const end = clientSrc.indexOf("const PLUGIN_OWNED_SELECTOR =", start);
  assert.ok(start > 0 && end > start, "应能定位 installSessionAutoPinBadgeController");

  const fnCode = `
    const AUTO_PIN_CACHE_KEY = "dfr_auto_pin_sessions_cache_v1";
    const runtimeBetterSidebar = null;
    const detectCurrentPageSessionId = () => "";
    const getApiOrigin = () => "http://127.0.0.1:62564";
    ${clientSrc.slice(start, end)}
    return installSessionAutoPinBadgeController;
  `;
  const installCtrl = new Function(fnCode)();

  const posted = [];
  let serverItems = {
    "s-done": { autoPinned: true, reason: "turn_end" },
    "s-approval": { autoPinned: true, reason: "approval" },
  };
  let activeSid = "s-done";

  const fakeFetch = async (url, init = {}) => {
    if ((init.method || "GET") === "POST") {
      const parsed = JSON.parse(init.body || "{}");
      posted.push(parsed);
      if (parsed.action === "viewed" && serverItems[parsed.sessionId]?.reason === "turn_end") {
        delete serverItems[parsed.sessionId];
      }
      return { ok: true, json: async () => ({ ok: true, items: { ...serverItems } }) };
    }
    return { ok: true, json: async () => ({ ok: true, items: { ...serverItems } }) };
  };

  const fakeWin = {
    localStorage: { getItem: () => null, setItem: () => {} },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  const fakeDoc = {
    visibilityState: "visible",
    querySelectorAll: () => [],
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const ctrl = installCtrl({}, {
    document: fakeDoc,
    window: fakeWin,
    fetch: fakeFetch,
    pollIntervalMs: 0,
    viewDwellMs: 30,
    getActiveSessionId: () => activeSid,
  });

  await new Promise((r) => setTimeout(r, 80));
  assert.equal(posted.length, 1);
  assert.deepEqual(posted[0], { action: "viewed", sessionId: "s-done" });
  assert.equal(ctrl.getItems()["s-done"], undefined);

  // 切到审批会话并停留 -> 不应发送 viewed
  activeSid = "s-approval";
  ctrl.checkViewed();
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(posted.length, 1);
  assert.equal(ctrl.getItems()["s-approval"]?.reason, "approval");

  ctrl.dispose();
});
