// DSH Go native plugin integration (protocol v1) for dsh-finder-reveal.
// Mounts only when dsh-go-bridge exposes `ctx.dshGo`; pure desktop hosts ignore it.

const MAX_STRIP_LEN = 24;
const MAX_TOAST_LEN = 40;
const MAX_TITLE_LEN = 16;
const MAX_SESSION_ID_LEN = 256;
const READ_PAYLOAD_TIMEOUT_MS = 2_500;
const DEFAULT_DEDUPE_TTL_MS = 15_000;

function isEnLocale(locale) {
  return typeof locale === "string" && locale.toLowerCase().startsWith("en");
}

function t(locale, zh, en) {
  return isEnLocale(locale) ? en : zh;
}

function cleanControlChars(raw) {
  return String(raw ?? "").replace(/[\u0000-\u001F\u007F]+/g, " ");
}

function truncateText(raw, maxLen) {
  const clean = cleanControlChars(raw).replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const chars = [...clean];
  return chars.length > maxLen ? `${chars.slice(0, Math.max(1, maxLen - 1)).join("")}…` : clean;
}

function clampToast(raw) {
  return truncateText(raw, MAX_TOAST_LEN);
}

function finiteNonNeg(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function normalizeScope(rawScope) {
  if (!rawScope || typeof rawScope !== "object" || Array.isArray(rawScope)) {
    return {};
  }
  const out = {};
  for (const key of ["sessionId", "turnId", "messageId", "callId"]) {
    const val = rawScope[key];
    if (typeof val === "string") {
      const cleaned = cleanControlChars(val).trim();
      if (cleaned) out[key] = [...cleaned].slice(0, MAX_SESSION_ID_LEN).join("");
    }
  }
  return out;
}

function normalizeCaps(rawCaps) {
  if (!rawCaps || typeof rawCaps !== "object" || Array.isArray(rawCaps)) {
    return { locale: "zh-CN", protocol: 1 };
  }
  return {
    locale: typeof rawCaps.locale === "string" && rawCaps.locale.trim() ? rawCaps.locale.trim() : "zh-CN",
    protocol: typeof rawCaps.protocol === "number" ? rawCaps.protocol : 1,
  };
}

function normalizeEvent(rawEvent) {
  if (!rawEvent || typeof rawEvent !== "object" || Array.isArray(rawEvent)) {
    return { locale: "zh-CN", action: "", value: undefined, requestId: "" };
  }
  const rawReqId = rawEvent.requestId ?? rawEvent.idempotencyKey ?? rawEvent.tapId ?? "";
  const requestId =
    typeof rawReqId === "string" || typeof rawReqId === "number"
      ? cleanControlChars(rawReqId).trim().slice(0, 128)
      : "";
  return {
    locale: typeof rawEvent.locale === "string" && rawEvent.locale.trim() ? rawEvent.locale.trim() : "zh-CN",
    action: typeof rawEvent.action === "string" ? cleanControlChars(rawEvent.action).trim().slice(0, 64) : "",
    value: rawEvent.value,
    requestId,
  };
}

function formatEtaShort(ms, locale) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0) return "";
  const sec = Math.max(1, Math.round(ms / 1000));
  if (sec < 60) return isEnLocale(locale) ? `~${sec}s` : `约${sec}秒`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  if (isEnLocale(locale)) return rem > 0 ? `~${min}m${rem}s` : `~${min}m`;
  return rem > 0 ? `约${min}分${rem}秒` : `约${min}分钟`;
}

function mapTodoStatus(rawStatus) {
  const s = String(rawStatus || "").toLowerCase();
  if (s === "completed" || s === "done") return "done";
  if (s === "in_progress" || s === "running" || s === "current") return "current";
  if (s === "failed" || s === "error") return "failed";
  return "todo";
}

function mapStepStatus(rawStatus) {
  const s = String(rawStatus || "").toLowerCase();
  if (s === "done" || s === "completed") return "done";
  if (s === "running") return "current";
  if (s === "failed" || s === "error") return "failed";
  return "todo";
}

function buildStripPayload(payload, locale) {
  const current = payload && typeof payload === "object" ? payload.current : null;
  if (!current || typeof current !== "object") return { text: null };
  const status = String(current.status || "idle");
  const stats = current.stats && typeof current.stats === "object" ? current.stats : {};
  const progress = current.progress && typeof current.progress === "object" ? current.progress : {};

  if (status === "error") {
    return {
      text: truncateText(t(locale, "本轮执行出错 · 点看进度", "Turn failed · View"), MAX_STRIP_LEN),
      icon: "bug",
      tone: "bad",
    };
  }

  if (status === "running" || status === "streaming") {
    const eta = formatEtaShort(progress.estimatedRemainingMs, locale);
    const total = finiteNonNeg(progress.total, 0);
    if (total > 0) {
      const done = Math.min(total, finiteNonNeg(progress.done, 0));
      const base = isEnLocale(locale) ? `Step ${done}/${total}` : `进度 ${done}/${total}`;
      const text = eta ? `${base} · ${eta}` : base;
      return { text: truncateText(text, MAX_STRIP_LEN), icon: "bolt", tone: "info" };
    }
    const phase = truncateText(current.phaseLabel, 18) || t(locale, "任务执行中", "Running");
    const text = eta ? `${phase} · ${eta}` : phase;
    return { text: truncateText(text, MAX_STRIP_LEN), icon: "bolt", tone: "info" };
  }

  const totalTools = finiteNonNeg(stats.totalTools, 0);
  if (totalTools > 0) {
    const doneTools = Math.min(totalTools, finiteNonNeg(stats.doneTools, 0));
    const text = isEnLocale(locale) ? `Done · ${doneTools} steps` : `已完成 ${doneTools} 步 · 查看详情`;
    return { text: truncateText(text, MAX_STRIP_LEN), icon: "chart", tone: "good" };
  }

  return { text: null };
}

function buildLivePanelData(payload, locale) {
  const current = payload && typeof payload === "object" ? payload.current : null;
  if (!current || typeof current !== "object") {
    return {
      statusLabel: t(locale, "空闲", "Idle"),
      statusTone: "info",
      stepsSummary: "0",
      editedFiles: "0",
      progressValue: 0,
      progressCaption: t(locale, "暂无进行中的任务", "No active task yet"),
      progressTone: "info",
      calloutText: t(
        locale,
        "当前会话暂无执行记录。发送任务后，这里会自动同步实时进度与产物。",
        "No activity recorded for this session yet. Send a task to stream live progress here.",
      ),
      calloutTone: "info",
      steps: [],
      artifacts: [],
    };
  }

  const status = String(current.status || "idle");
  const stats = current.stats && typeof current.stats === "object" ? current.stats : {};
  const progress = current.progress && typeof current.progress === "object" ? current.progress : {};
  const statusLabel =
    status === "running" || status === "streaming"
      ? t(locale, "执行中", "Running")
      : status === "error"
        ? t(locale, "已出错", "Error")
        : t(locale, "已完成", "Idle");
  const statusTone =
    status === "error" ? "bad" : status === "running" || status === "streaming" ? "info" : "good";

  const planTotal = finiteNonNeg(progress.total, 0);
  const hasPlanTotal = planTotal > 0;
  const doneCount = hasPlanTotal ? finiteNonNeg(progress.done, 0) : finiteNonNeg(stats.doneTools, 0);
  const totalCount = hasPlanTotal ? planTotal : finiteNonNeg(stats.totalTools, 0);
  const pct =
    typeof progress.percent === "number" && Number.isFinite(progress.percent)
      ? Math.max(0, Math.min(100, Math.round(progress.percent)))
      : totalCount > 0
        ? Math.max(0, Math.min(100, Math.round((doneCount / totalCount) * 100)))
        : status === "running" || status === "streaming"
          ? 15
          : 0;

  const eta = formatEtaShort(progress.estimatedRemainingMs, locale);
  const progressCaption = eta
    ? `${pct}% · ${t(locale, "预计剩余", "ETA")} ${eta}`
    : totalCount > 0
      ? `${pct}% (${doneCount}/${totalCount})`
      : t(locale, "等待开始", "Waiting");

  const phaseText = truncateText(current.phaseLabel, 80) || statusLabel;
  const liveSnippet = current.liveText ? `\n${truncateText(current.liveText, 120)}` : "";
  const calloutText = `${phaseText}${liveSnippet}`;

  const rawTodos = Array.isArray(current.todos)
    ? current.todos.filter((todo) => todo && typeof todo === "object")
    : [];
  const rawSteps = Array.isArray(current.steps)
    ? current.steps.filter((step) => step && typeof step === "object")
    : [];

  const stepsItems =
    rawTodos.length > 0
      ? rawTodos.slice(0, 12).map((todo) => ({
          label: truncateText(todo.content || todo.label || todo.title || t(locale, "步骤", "Step"), 80),
          status: mapTodoStatus(todo.status),
          ...(todo.detail ? { detail: truncateText(todo.detail, 80) } : {}),
        }))
      : rawSteps.slice(-10).map((step) => ({
          label: truncateText(step.actionLabel || step.toolName || t(locale, "工具调用", "Tool call"), 80),
          status: mapStepStatus(step.status),
          ...(step.target ? { detail: truncateText(step.target, 80) } : {}),
        }));

  const artifacts = rawSteps
    .filter((s) => s.target || s.actionLabel)
    .slice(-8)
    .reverse()
    .map((s) => {
      const durMs = finiteNonNeg(s.durationMs, 0);
      return {
        title: truncateText(s.target || s.actionLabel || s.toolName || "step", 60),
        subtitle: truncateText(s.actionLabel || s.toolName || "", 60),
        trailing:
          s.status === "running"
            ? t(locale, "进行中", "Running")
            : s.status === "failed"
              ? t(locale, "失败", "Failed")
              : durMs > 0
                ? `${Math.max(1, Math.round(durMs / 1000))}s`
                : t(locale, "完成", "Done"),
        icon: s.status === "failed" ? "bug" : "document",
        tone: s.status === "failed" ? "bad" : s.status === "running" ? "info" : "good",
      };
    });

  return {
    statusLabel,
    statusTone,
    stepsSummary: totalCount > 0 ? `${doneCount}/${totalCount}` : `${finiteNonNeg(stats.totalTools, 0)}`,
    editedFiles: String(finiteNonNeg(stats.editedFiles, 0)),
    progressValue: pct,
    progressCaption: truncateText(progressCaption, 64),
    progressTone: statusTone,
    calloutText,
    calloutTone: statusTone,
    steps: stepsItems,
    artifacts,
  };
}

function buildLivePanelView(locale) {
  return {
    type: "stack",
    title: truncateText(t(locale, "实时进度", "Live Monitor"), MAX_TITLE_LEN),
    children: [
      {
        type: "row",
        children: [
          {
            type: "metric",
            label: t(locale, "状态", "Status"),
            value: { $: "data.statusLabel" },
            tone: { $: "data.statusTone" },
          },
          {
            type: "metric",
            label: t(locale, "步骤", "Steps"),
            value: { $: "data.stepsSummary" },
            tone: "info",
          },
          {
            type: "metric",
            label: t(locale, "改动文件", "Files"),
            value: { $: "data.editedFiles" },
            tone: "info",
          },
        ],
      },
      {
        type: "progress",
        label: t(locale, "任务进度", "Task progress"),
        value: { $: "data.progressValue" },
        max: 100,
        caption: { $: "data.progressCaption" },
        tone: { $: "data.progressTone" },
      },
      {
        type: "callout",
        text: { $: "data.calloutText" },
        tone: { $: "data.calloutTone" },
      },
      {
        type: "steps",
        items: { $: "data.steps" },
      },
      {
        type: "list",
        items: { $: "data.artifacts" },
      },
      {
        type: "actions",
        items: [
          { label: t(locale, "刷新进度", "Refresh"), icon: "refresh", style: "primary", action: "refresh" },
          { label: t(locale, "一键压缩", "Compact"), icon: "bolt", style: "plain", action: "compact" },
          { label: t(locale, "自动起标题", "Auto Title"), icon: "sparkle", style: "plain", action: "title" },
        ],
      },
    ],
  };
}

function buildToolsPanelData(payload, config, locale) {
  const rawSessions = Array.isArray(payload?.sessions) ? payload.sessions : [];
  const sessions = rawSessions.filter((s) => s && typeof s === "object");
  const runningCount = sessions.filter((s) => s.status === "running" || s.status === "streaming").length;
  const sessionItems = sessions.slice(0, 8).map((s) => ({
    title: truncateText(s.title || s.sessionId || t(locale, "未命名会话", "Untitled"), 50),
    subtitle: truncateText(s.phaseLabel || s.status || "", 50),
    trailing:
      s.status === "running" || s.status === "streaming"
        ? t(locale, "运行中", "Live")
        : `${finiteNonNeg(s.totalTools, 0)} ${t(locale, "步", "steps")}`,
    icon: s.status === "running" || s.status === "streaming" ? "bolt" : "chat",
    tone: s.status === "running" || s.status === "streaming" ? "info" : "muted",
  }));

  return {
    activeCount: String(runningCount),
    trackedCount: String(sessions.length),
    autoTitleStatus:
      config?.autoTitle === false ? t(locale, "已关闭", "Disabled") : t(locale, "已开启", "Enabled"),
    sessions: sessionItems,
  };
}

function buildToolsPanelView(locale) {
  return {
    type: "stack",
    title: truncateText(t(locale, "效率工作台", "Workbench"), MAX_TITLE_LEN),
    children: [
      {
        type: "row",
        children: [
          {
            type: "metric",
            label: t(locale, "运行中会话", "Running"),
            value: { $: "data.activeCount" },
            tone: "info",
          },
          {
            type: "metric",
            label: t(locale, "已跟踪会话", "Tracked"),
            value: { $: "data.trackedCount" },
            tone: "info",
          },
        ],
      },
      {
        type: "keyValue",
        items: [
          {
            label: t(locale, "自动提炼会话标题", "Auto Thread Titling"),
            value: { $: "data.autoTitleStatus" },
            tone: "good",
          },
          {
            label: t(locale, "快捷命令", "Slash Commands"),
            value: "/title · /acompact · /plan · /goal",
            tone: "muted",
          },
        ],
      },
      {
        type: "actions",
        items: [
          { label: t(locale, "压缩上下文", "Compact"), icon: "bolt", style: "primary", action: "run-compact" },
          { label: t(locale, "自动起标题", "Auto Title"), icon: "sparkle", style: "plain", action: "run-title" },
          { label: t(locale, "规划模式", "Plan Mode"), icon: "todo", style: "plain", action: "run-plan" },
          { label: t(locale, "长期目标", "Goal"), icon: "flag", style: "plain", action: "run-goal" },
        ],
      },
      {
        type: "list",
        items: { $: "data.sessions" },
      },
    ],
  };
}

function createActionGuard(nowFn = () => Date.now()) {
  const inFlight = new Set();
  const cooldownUntil = new Map();
  const seenRequests = new Map();

  const pruneSeen = (now) => {
    if (seenRequests.size <= 64) return;
    for (const [k, exp] of seenRequests) {
      if (now >= exp) seenRequests.delete(k);
    }
    while (seenRequests.size > 64) {
      const oldest = seenRequests.keys().next().value;
      if (oldest === undefined) break;
      seenRequests.delete(oldest);
    }
  };

  function prepareGuard(
    actionKey,
    requestId,
    cooldownMs,
    isCommand,
    inFlightMessage,
    cooldownMessage,
    duplicateRequestMessage,
  ) {
    const now = nowFn();
    pruneSeen(now);

    const reqKey = requestId ? `${actionKey}::req::${requestId}` : "";
    if (reqKey) {
      const cached = seenRequests.get(reqKey);
      if (cached && now < cached.expiresAt) {
        return {
          blocked: true,
          result: isCommand ? { toast: clampToast(duplicateRequestMessage) } : cached.result,
          reqKey,
        };
      }
    }

    if (inFlight.has(actionKey)) {
      return { blocked: true, result: { toast: clampToast(inFlightMessage) }, reqKey };
    }

    const until = cooldownUntil.get(actionKey) || 0;
    if (cooldownMs > 0 && now < until) {
      return { blocked: true, result: { toast: clampToast(cooldownMessage) }, reqKey };
    }

    return { blocked: false, reqKey };
  }

  function recordSuccess(actionKey, reqKey, cooldownMs, result) {
    const doneAt = nowFn();
    if (cooldownMs > 0 && result?.ok !== false) {
      cooldownUntil.set(actionKey, doneAt + cooldownMs);
    }
    if (reqKey && result && typeof result === "object") {
      seenRequests.set(reqKey, {
        result,
        expiresAt: doneAt + DEFAULT_DEDUPE_TTL_MS,
      });
    }
  }

  function runGuardedSync({
    actionKey,
    requestId = "",
    cooldownMs = 0,
    isCommand = false,
    inFlightMessage = "操作正在进行中，请稍候",
    cooldownMessage = "操作过快，请勿重复点击",
    duplicateRequestMessage = "该指令已提交，请勿重复重放",
    fn,
  }) {
    const prep = prepareGuard(
      actionKey,
      requestId,
      cooldownMs,
      isCommand,
      inFlightMessage,
      cooldownMessage,
      duplicateRequestMessage,
    );
    if (prep.blocked) return prep.result;

    inFlight.add(actionKey);
    try {
      const result = fn();
      recordSuccess(actionKey, prep.reqKey, cooldownMs, result);
      return result;
    } finally {
      inFlight.delete(actionKey);
    }
  }

  async function runGuarded({
    actionKey,
    requestId = "",
    cooldownMs = 0,
    isCommand = false,
    inFlightMessage = "操作正在进行中，请稍候",
    cooldownMessage = "操作过快，请勿重复点击",
    duplicateRequestMessage = "该指令已提交，请勿重复重放",
    fn,
  }) {
    const prep = prepareGuard(
      actionKey,
      requestId,
      cooldownMs,
      isCommand,
      inFlightMessage,
      cooldownMessage,
      duplicateRequestMessage,
    );
    if (prep.blocked) return prep.result;

    inFlight.add(actionKey);
    try {
      const result = await fn();
      recordSuccess(actionKey, prep.reqKey, cooldownMs, result);
      return result;
    } finally {
      inFlight.delete(actionKey);
    }
  }

  return { runGuarded, runGuardedSync };
}

function withTimeout(promise, ms, message) {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
    timer.unref?.();
  });
  return Promise.race([Promise.resolve(promise), timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function buildFallbackView(title, message) {
  return {
    type: "stack",
    title: truncateText(title || "Error", MAX_TITLE_LEN),
    children: [{ type: "callout", text: truncateText(message, 160), tone: "bad" }],
  };
}

export function registerFinderRevealDshGoNative(
  ctx,
  { liveMonitor, config = {}, nowFn = () => Date.now(), writeLog } = {},
) {
  const cleanupHandles = [];
  let disposed = false;

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    while (cleanupHandles.length > 0) {
      const off = cleanupHandles.pop();
      try {
        if (typeof off === "function") off();
      } catch {}
    }
  };

  if (!ctx || typeof ctx.inject !== "function") {
    return { dispose };
  }

  const guard = createActionGuard(nowFn);
  let mounted = false;

  ctx.inject(["dshGo"], (sub) => {
    if (disposed || mounted) return;
    const dshGo = sub?.get?.("dshGo") ?? sub?.dshGo;
    if (!dshGo || typeof dshGo.panel !== "function") return;
    mounted = true;

    const track = (handle) => {
      if (typeof handle === "function") cleanupHandles.push(handle);
    };

    const readPayload = async (sessionId) => {
      if (!liveMonitor || typeof liveMonitor.buildPayload !== "function") return null;
      try {
        const res = await withTimeout(
          liveMonitor.buildPayload(sessionId || ""),
          READ_PAYLOAD_TIMEOUT_MS,
          "readPayload timeout",
        );
        return res && typeof res === "object" ? res : null;
      } catch (err) {
        writeLog?.("finder-reveal dshGo readPayload error", String(err?.message || err));
        return null;
      }
    };

    const subscribeMonitor = (cb) => {
      if (liveMonitor && typeof liveMonitor.subscribeChange === "function") {
        try {
          const off = liveMonitor.subscribeChange(cb);
          return typeof off === "function" ? off : () => {};
        } catch {
          return () => {};
        }
      }
      return () => {};
    };

    const safeView = (builder, fallbackTitle) => (_scope, rawCaps) => {
      const caps = normalizeCaps(rawCaps);
      try {
        return builder(caps.locale);
      } catch (err) {
        writeLog?.("finder-reveal dshGo view error", String(err?.message || err));
        return buildFallbackView(fallbackTitle, t(caps.locale, "面板渲染异常，请稍后重试", "Panel render error"));
      }
    };

    const createCoalescedSubscription = (sessionIdResolver, transformFn) => (rawScope, emit, rawCaps) => {
      if (disposed || typeof emit !== "function") return () => {};
      const scope = normalizeScope(rawScope);
      const caps = normalizeCaps(rawCaps);
      let active = true;
      let inFlight = false;
      let dirty = false;
      let seq = 0;
      let lastHash = "";

      const runPush = async () => {
        if (!active || disposed) return;
        if (inFlight) {
          dirty = true;
          return;
        }
        inFlight = true;
        const currentSeq = ++seq;
        try {
          const sid = sessionIdResolver(scope);
          const payload = await readPayload(sid);
          if (!active || disposed || currentSeq !== seq) return;
          const nextData = transformFn(payload, caps.locale);
          const nextHash = JSON.stringify(nextData);
          if (nextHash === lastHash) return;
          lastHash = nextHash;
          emit(nextData);
        } catch (err) {
          writeLog?.("finder-reveal dshGo emit error", String(err?.message || err));
        } finally {
          inFlight = false;
          if (dirty && active && !disposed) {
            dirty = false;
            void runPush();
          }
        }
      };

      void runPush();
      const off = subscribeMonitor(() => {
        void runPush();
      });

      const stop = () => {
        if (!active) return;
        active = false;
        dirty = false;
        seq += 1;
        try {
          off();
        } catch {}
      };
      cleanupHandles.push(stop);
      return stop;
    };

    const safeAction = (handler) => async (rawScope, rawEvent) => {
      const scope = normalizeScope(rawScope);
      const event = normalizeEvent(rawEvent);
      try {
        return await handler(scope, event);
      } catch (err) {
        writeLog?.("finder-reveal dshGo action error", {
          action: event.action,
          error: String(err?.message || err),
        });
        return {
          toast: clampToast(
            t(
              event.locale,
              `操作失败：${err instanceof Error ? err.message : String(err)}`,
              `Action failed: ${err instanceof Error ? err.message : String(err)}`,
            ),
          ),
        };
      }
    };

    const guardedCommandAction = (actionKey, commandName) => (rawScope, rawEvent) => {
      const scope = normalizeScope(rawScope);
      const event = normalizeEvent(rawEvent);
      const sidKey = scope.sessionId || "global";
      try {
        return guard.runGuardedSync({
          actionKey: `${actionKey}:${sidKey}`,
          requestId: event.requestId,
          cooldownMs: 1_500,
          isCommand: true,
          cooldownMessage: t(event.locale, "指令已发送，请勿重复点击", "Command already sent"),
          duplicateRequestMessage: t(event.locale, "指令已提交，请勿重复重放", "Duplicate request ignored"),
          fn: () => ({ command: commandName }),
        });
      } catch (err) {
        writeLog?.("finder-reveal dshGo command error", String(err?.message || err));
        return { toast: clampToast(t(event.locale, "指令执行失败", "Command failed")) };
      }
    };

    if (typeof dshGo.strip === "function") {
      track(
        dshGo.strip(
          "live-strip",
          createCoalescedSubscription(
            (scope) => scope.sessionId || "",
            (payload, locale) => buildStripPayload(payload, locale),
          ),
        ),
      );
    }

    track(
      dshGo.panel("live-panel", {
        view: safeView((locale) => buildLivePanelView(locale), "Live Monitor"),
        data: createCoalescedSubscription(
          (scope) => scope.sessionId || "",
          (payload, locale) => buildLivePanelData(payload, locale),
        ),
        actions: {
          refresh: safeAction((scope, event) =>
            guard.runGuarded({
              actionKey: `live-refresh:${scope.sessionId || "global"}`,
              requestId: event.requestId,
              cooldownMs: 500,
              inFlightMessage: t(event.locale, "正在刷新进度，请稍候", "Refreshing progress"),
              cooldownMessage: t(event.locale, "进度刚刚刷新过，请稍候", "Refreshed just now"),
              fn: async () => {
                const payload = await readPayload(scope.sessionId || "");
                return {
                  patch: buildLivePanelData(payload, event.locale),
                  toast: clampToast(t(event.locale, "进度已刷新", "Progress refreshed")),
                };
              },
            }),
          ),
          compact: guardedCommandAction("live-compact", "acompact"),
          title: guardedCommandAction("live-title", "title"),
        },
      }),
    );

    track(
      dshGo.panel("tools-panel", {
        view: safeView((locale) => buildToolsPanelView(locale), "Workbench"),
        data: createCoalescedSubscription(
          () => "",
          (payload, locale) => buildToolsPanelData(payload, config, locale),
        ),
        actions: {
          "run-compact": guardedCommandAction("tools-compact", "acompact"),
          "run-title": guardedCommandAction("tools-title", "title"),
          "run-plan": guardedCommandAction("tools-plan", "plan"),
          "run-goal": guardedCommandAction("tools-goal", "goal"),
        },
      }),
    );
  });

  if (typeof ctx.effect === "function") {
    ctx.effect(() => dispose);
  }

  return { dispose };
}

export { buildStripPayload, buildLivePanelData, buildToolsPanelData };
