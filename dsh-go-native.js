// DSH Go native plugin integration (protocol v1) for dsh-finder-reveal.
// Mounts only when dsh-go-bridge exposes `ctx.dshGo`; pure desktop hosts ignore it.

function isEnLocale(locale) {
  return typeof locale === "string" && locale.toLowerCase().startsWith("en");
}

function t(locale, zh, en) {
  return isEnLocale(locale) ? en : zh;
}

function truncateText(raw, maxLen) {
  const clean = String(raw || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const chars = [...clean];
  return chars.length > maxLen ? `${chars.slice(0, Math.max(1, maxLen - 1)).join("")}…` : clean;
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
  const current = payload?.current;
  if (!current) return { text: null };
  const status = String(current.status || "idle");
  const stats = current.stats || {};
  const progress = current.progress || {};

  if (status === "error") {
    return {
      text: truncateText(t(locale, "本轮执行出错 · 点看进度", "Turn failed · View"), 24),
      icon: "bug",
      tone: "bad",
    };
  }

  if (status === "running" || status === "streaming") {
    const eta = formatEtaShort(progress.estimatedRemainingMs, locale);
    if (typeof progress.total === "number" && progress.total > 0) {
      const done = Number(progress.done || 0);
      const base = isEnLocale(locale)
        ? `Step ${done}/${progress.total}`
        : `进度 ${done}/${progress.total}`;
      const text = eta ? `${base} · ${eta}` : base;
      return { text: truncateText(text, 24), icon: "bolt", tone: "info" };
    }
    const phase = current.phaseLabel || t(locale, "任务执行中", "Running");
    const text = eta ? `${phase} · ${eta}` : phase;
    return { text: truncateText(text, 24), icon: "bolt", tone: "info" };
  }

  const totalTools = Number(stats.totalTools || 0);
  if (totalTools > 0) {
    const doneTools = Number(stats.doneTools || 0);
    const text = isEnLocale(locale)
      ? `Done · ${doneTools} steps`
      : `已完成 ${doneTools} 步 · 查看详情`;
    return { text: truncateText(text, 24), icon: "chart", tone: "good" };
  }

  return { text: null };
}

function buildLivePanelData(payload, locale) {
  const current = payload?.current;
  if (!current) {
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
  const stats = current.stats || {};
  const progress = current.progress || {};
  const statusLabel =
    status === "running" || status === "streaming"
      ? t(locale, "执行中", "Running")
      : status === "error"
        ? t(locale, "已出错", "Error")
        : t(locale, "已完成", "Idle");
  const statusTone =
    status === "error" ? "bad" : status === "running" || status === "streaming" ? "info" : "good";

  const hasPlanTotal = typeof progress.total === "number" && progress.total > 0;
  const doneCount = hasPlanTotal ? Number(progress.done || 0) : Number(stats.doneTools || 0);
  const totalCount = hasPlanTotal ? Number(progress.total) : Number(stats.totalTools || 0);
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

  const phaseText = current.phaseLabel || statusLabel;
  const liveSnippet = current.liveText ? `\n${truncateText(current.liveText, 120)}` : "";
  const calloutText = `${phaseText}${liveSnippet}`;

  const rawTodos = Array.isArray(current.todos) ? current.todos : [];
  const rawSteps = Array.isArray(current.steps) ? current.steps : [];

  const stepsItems = (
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
        }))
  );

  const artifacts = rawSteps
    .filter((s) => s && (s.target || s.actionLabel))
    .slice(-8)
    .reverse()
    .map((s) => ({
      title: truncateText(s.target || s.actionLabel || s.toolName || "step", 60),
      subtitle: truncateText(s.actionLabel || s.toolName || "", 60),
      trailing:
        s.status === "running"
          ? t(locale, "进行中", "Running")
          : s.status === "failed"
            ? t(locale, "失败", "Failed")
            : s.durationMs > 0
              ? `${Math.max(1, Math.round(s.durationMs / 1000))}s`
              : t(locale, "完成", "Done"),
      icon: s.status === "failed" ? "bug" : "document",
      tone: s.status === "failed" ? "bad" : s.status === "running" ? "info" : "good",
    }));

  return {
    statusLabel,
    statusTone,
    stepsSummary: totalCount > 0 ? `${doneCount}/${totalCount}` : `${Number(stats.totalTools || 0)}`,
    editedFiles: String(Number(stats.editedFiles || 0)),
    progressValue: pct,
    progressCaption,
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
    title: t(locale, "实时进度", "Live Monitor"),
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
  const sessions = Array.isArray(payload?.sessions) ? payload.sessions : [];
  const runningCount = sessions.filter((s) => s.status === "running" || s.status === "streaming").length;
  const sessionItems = sessions.slice(0, 8).map((s) => ({
    title: truncateText(s.title || s.sessionId || t(locale, "未命名会话", "Untitled"), 50),
    subtitle: truncateText(s.phaseLabel || s.status || "", 50),
    trailing:
      s.status === "running" || s.status === "streaming"
        ? t(locale, "运行中", "Live")
        : `${Number(s.totalTools || 0)} ${t(locale, "步", "steps")}`,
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
    title: t(locale, "效率工作台", "Workbench"),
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

export function registerFinderRevealDshGoNative(ctx, { liveMonitor, config = {} } = {}) {
  if (!ctx || typeof ctx.inject !== "function") return;

  ctx.inject(["dshGo"], (sub) => {
    const dshGo = sub?.get?.("dshGo") ?? sub?.dshGo;
    if (!dshGo || typeof dshGo.panel !== "function") return;

    const readPayload = async (sessionId) => {
      if (liveMonitor && typeof liveMonitor.buildPayload === "function") {
        try {
          return await liveMonitor.buildPayload(sessionId || "");
        } catch {
          return null;
        }
      }
      return null;
    };

    const subscribeMonitor = (cb) => {
      if (liveMonitor && typeof liveMonitor.subscribeChange === "function") {
        return liveMonitor.subscribeChange(cb);
      }
      return () => {};
    };

    if (typeof dshGo.strip === "function") {
      dshGo.strip("live-strip", (scope, emit, caps) => {
        let active = true;
        const push = async () => {
          const payload = await readPayload(scope?.sessionId);
          if (!active) return;
          emit(buildStripPayload(payload, caps?.locale));
        };
        void push();
        const off = subscribeMonitor(() => void push());
        return () => {
          active = false;
          off();
        };
      });
    }

    dshGo.panel("live-panel", {
      view: (_scope, caps) => buildLivePanelView(caps?.locale),
      data: (scope, emit, caps) => {
        let active = true;
        const push = async () => {
          const payload = await readPayload(scope?.sessionId);
          if (!active) return;
          emit(buildLivePanelData(payload, caps?.locale));
        };
        void push();
        const off = subscribeMonitor(() => void push());
        return () => {
          active = false;
          off();
        };
      },
      actions: {
        refresh: async (scope, event) => {
          const payload = await readPayload(scope?.sessionId);
          return {
            patch: buildLivePanelData(payload, event?.locale),
            toast: t(event?.locale, "进度已刷新", "Progress refreshed"),
          };
        },
        compact: () => ({ command: "acompact" }),
        title: () => ({ command: "title" }),
      },
    });

    dshGo.panel("tools-panel", {
      view: (_scope, caps) => buildToolsPanelView(caps?.locale),
      data: (_scope, emit, caps) => {
        let active = true;
        const push = async () => {
          const payload = await readPayload("");
          if (!active) return;
          emit(buildToolsPanelData(payload, config, caps?.locale));
        };
        void push();
        const off = subscribeMonitor(() => void push());
        return () => {
          active = false;
          off();
        };
      },
      actions: {
        "run-compact": () => ({ command: "acompact" }),
        "run-title": () => ({ command: "title" }),
        "run-plan": () => ({ command: "plan" }),
        "run-goal": () => ({ command: "goal" }),
      },
    });
  });
}
