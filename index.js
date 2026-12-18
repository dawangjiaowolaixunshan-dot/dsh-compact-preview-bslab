import { execFile } from "node:child_process";
import crypto from "node:crypto";
import { appendFileSync, closeSync, copyFileSync, createReadStream, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, extname, isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inspectMeshFile } from "./mesh-inspect.js";
import { registerFinderRevealDshGoNative } from "./dsh-go-native.js";

export const name = "dsh-finder-reveal";
export const inject = ["commands"];

const __pluginDir = dirname(fileURLToPath(import.meta.url));
const PLUGIN_LOG_MAX_BYTES = 320 * 1024;
const PLUGIN_LOG_KEEP_BYTES = 160 * 1024;
let pluginLogWriteCount = 0;

function rotatePluginLogIfNeeded(logPath) {
  try {
    if (!existsSync(logPath)) return;
    const st = statSync(logPath);
    if (st.size <= PLUGIN_LOG_MAX_BYTES) return;
    try { copyFileSync(logPath, `${logPath}.1`); } catch {}
    const fd = openSync(logPath, "r");
    try {
      const readSize = Math.min(PLUGIN_LOG_KEEP_BYTES, st.size);
      const buf = Buffer.alloc(readSize);
      readSync(fd, buf, 0, readSize, st.size - readSize);
      let text = buf.toString("utf8");
      const firstNl = text.indexOf("\n");
      if (firstNl >= 0 && st.size > readSize) text = text.slice(firstNl + 1);
      const tmp = `${logPath}.${process.pid}.${crypto.randomBytes(3).toString("hex")}.tmp`;
      try {
        writeFileSync(tmp, `[${new Date().toISOString()}] [dsh-finder-reveal] log rotated (prev=${st.size}B)\n` + text, "utf8");
        renameSync(tmp, logPath);
      } catch (err) {
        try { unlinkSync(tmp); } catch {}
        throw err;
      }
    } finally {
      closeSync(fd);
    }
  } catch {}
}

function writePluginLog(msg, detail) {
  try {
    const logPath = join(__pluginDir, "runtime.log");
    const line = `[${new Date().toISOString()}] [dsh-finder-reveal] ${msg}${detail ? " " + JSON.stringify(detail) : ""}\n`;
    appendFileSync(logPath, line, "utf8");
    pluginLogWriteCount += 1;
    if (pluginLogWriteCount % 16 === 0 || line.length >= 4096) rotatePluginLogIfNeeded(logPath);
  } catch {}
}

export function isBlockedSensitivePath(targetPath) {
  if (typeof targetPath !== "string" || !targetPath || targetPath.includes("\0")) return true;
  const resolved = resolve(targetPath);
  const norm = resolved.replace(/\\/g, "/");
  const lower = norm.toLowerCase();
  const home = homedir().replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();

  const sensitiveHomePrefixes = [
    `${home}/.ssh`,
    `${home}/.aws`,
    `${home}/.gnupg`,
    `${home}/.kube`,
    `${home}/.dsh/agy-accounts`,
    `${home}/.dsh/auth`,
    `${home}/library/keychains`,
  ];
  for (const prefix of sensitiveHomePrefixes) {
    if (lower === prefix || lower.startsWith(`${prefix}/`)) return true;
  }

  const sensitiveHomeFiles = [
    `${home}/.dsh/.credentials.yaml`,
    `${home}/.dsh/.credentials.yml`,
    `${home}/.gemini/oauth_creds.json`,
    `${home}/.gemini/google_accounts.json`,
    `${home}/.docker/config.json`,
    `${home}/.npmrc`,
    `${home}/.pypirc`,
    `${home}/.netrc`,
    `${home}/.git-credentials`,
  ];
  if (sensitiveHomeFiles.includes(lower)) return true;

  if (/\/(?:\.ssh|\.aws|\.gnupg|\.kube)(?:\/|$)/i.test(norm)) return true;
  if (/^\/(?:private\/)?etc\/(?:shadow|master\.passwd|sudoers|passwd)(?:\/|$)/i.test(norm)) return true;
  if (/^\/(?:proc|dev)(?:\/|$)/i.test(norm)) return true;

  const base = basename(norm).toLowerCase();
  if (base === ".credentials.yaml" || base === ".credentials.yml") return true;
  if ((base === ".env" || base.startsWith(".env.")) && !/^\.env\.(?:example|sample|template|dist)$/i.test(base)) {
    return true;
  }
  if (/^(?:id_rsa|id_dsa|id_ecdsa|id_ed25519)(?:\.pub)?$/i.test(base)) return true;
  if (/\.(?:pem|key|p12|pfx)$/i.test(base)) return true;
  return false;
}

/**
 * Normalize a raw path/URL from the DSH UI into a local absolute path.
 * Handles `file://`, URL encoding, `~` home prefix, and line/column suffixes
 * such as `#L10-L20` or `:42:8`.
 */
export function normalizeLocalPath(rawInput) {
  if (typeof rawInput !== "string") return "";
  if (rawInput.includes("\0")) return "";
  let s = rawInput.trim();
  if (!s) return "";

  // Strip surrounding quotes or angle brackets often present in Markdown/CLI text.
  if (
    (s.startsWith("<") && s.endsWith(">")) ||
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'")) ||
    (s.startsWith("`") && s.endsWith("`"))
  ) {
    s = s.slice(1, -1).trim();
  }

  // Strip fragment / query (#L12-L34, ?foo=bar) before decoding file:// URLs.
  const hashIdx = s.indexOf("#");
  if (hashIdx >= 0) s = s.slice(0, hashIdx);
  const queryIdx = s.indexOf("?");
  if (queryIdx >= 0) s = s.slice(0, queryIdx);

  if (/^file:\/\//i.test(s)) {
    try {
      s = fileURLToPath(s);
    } catch {
      try {
        s = decodeURIComponent(s.replace(/^file:\/\//i, ""));
      } catch {
        return "";
      }
    }
  } else {
    try {
      if (/%[0-9A-Fa-f]{2}/.test(s)) s = decodeURIComponent(s);
    } catch {
      // Keep original string if percent-decoding fails.
    }
  }

  if (s.includes("\0")) return "";

  // Strip trailing :line or :line-end or :line:col (only when not a Windows drive prefix).
  s = s.replace(/:(\d+)(?:[-–:]\d+)*$/, "").trim();

  if (s === "~") {
    s = homedir();
  } else if (s.startsWith("~/")) {
    s = resolve(homedir(), s.slice(2));
  }

  if (!s || !isAbsolute(s) || s.includes("\0")) return "";
  return resolve(s);
}

function tryResolveRealpath(targetPath, { exists, stat, lstat, realpath } = {}) {
  const usingRealFs = exists === existsSync && stat === statSync && !lstat && !realpath;
  const realFn = typeof realpath === "function" ? realpath : usingRealFs ? realpathSync : null;
  const lstatFn = typeof lstat === "function" ? lstat : usingRealFs ? lstatSync : null;
  let isSymlink = false;
  if (lstatFn) {
    try {
      isSymlink = Boolean(lstatFn(targetPath)?.isSymbolicLink?.());
    } catch {}
  }
  let realPath = targetPath;
  if (realFn) {
    try {
      realPath = realFn(targetPath);
    } catch {
      realPath = targetPath;
    }
  }
  return { isSymlink, realPath };
}

/**
 * Resolve an existing target path; if the file was deleted/moved but its parent
 * folder still exists, reveal falls back to the nearest existing ancestor.
 */
export function resolveExistingTarget(
  rawPath,
  { reveal = true, exists = existsSync, stat = statSync, lstat = null, realpath = null } = {},
) {
  const normalized = normalizeLocalPath(rawPath);
  if (!normalized) return { ok: false, status: 400, error: "无效的本地路径" };
  if (isBlockedSensitivePath(normalized)) {
    return { ok: false, status: 403, error: "出于安全限制，拒绝访问敏感目录或凭据文件" };
  }
  if (exists(normalized)) {
    const { realPath } = tryResolveRealpath(normalized, { exists, stat, lstat, realpath });
    if (isBlockedSensitivePath(realPath)) {
      return { ok: false, status: 403, error: "出于安全限制，拒绝通过符号链接访问敏感目标" };
    }
    return { ok: true, path: normalized, realPath, fallbackParent: false };
  }
  if (reveal) {
    let cur = dirname(normalized);
    for (let depth = 0; depth < 3 && cur && cur !== "/"; depth++) {
      if (exists(cur)) {
        if (isBlockedSensitivePath(cur)) {
          return { ok: false, status: 403, error: "出于安全限制，拒绝访问敏感目录" };
        }
        const { realPath } = tryResolveRealpath(cur, { exists, stat, lstat, realpath });
        if (isBlockedSensitivePath(realPath)) {
          return { ok: false, status: 403, error: "出于安全限制，拒绝通过符号链接访问敏感目录" };
        }
        return { ok: true, path: cur, realPath, fallbackParent: true };
      }
      cur = dirname(cur);
    }
  }
  return { ok: false, status: 404, error: "文件不存在" };
}

function defaultRunOpener(targetPath, reveal) {
  return new Promise((resolvePromise) => {
    if (typeof targetPath !== "string" || !targetPath || targetPath.includes("\0") || targetPath.startsWith("-")) {
      resolvePromise({ ok: false, error: "目标路径包含非法参数" });
      return;
    }
    const cmd = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer" : "xdg-open";
    const args =
      process.platform === "darwin"
        ? reveal
          ? ["-R", "--", targetPath]
          : ["--", targetPath]
        : process.platform === "win32"
          ? reveal
            ? [`/select,${targetPath}`]
            : [targetPath]
          : ["--", reveal ? dirname(targetPath) : targetPath];

    execFile(cmd, args, { timeout: 10_000 }, (err) => {
      if (err) {
        resolvePromise({ ok: false, error: err.message || `无法启动 ${cmd}` });
      } else {
        resolvePromise({ ok: true });
      }
    });
  });
}

export function isAllowedOrigin(req) {
  const secFetchSite = String(req?.headers?.["sec-fetch-site"] || "").trim().toLowerCase();
  if (secFetchSite === "cross-site") return false;
  const origin = req?.headers?.origin;
  if (!origin) return true;
  if (origin === "null") return false;
  if (origin.startsWith("dsh-app://")) return true;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1" || parsed.hostname === "::1" || parsed.hostname === "[::1]";
  } catch {
    return false;
  }
}

async function readBoundedJsonBody(req, maxBytes = 32 * 1024) {
  const rawBody = await new Promise((resolveBody, rejectBody) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const fail = (message, status) => {
      if (settled) return;
      settled = true;
      const err = new Error(message);
      err.status = status;
      rejectBody(err);
    };
    req.on("data", (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), "utf8");
      total += buf.length;
      if (total > maxBytes) {
        fail("请求体过大", 413);
        try { req.destroy?.(); } catch {}
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      resolveBody(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", (err) => {
      fail(err instanceof Error ? err.message : "读取请求失败", 400);
    });
  });
  const trimmed = rawBody.trim();
  if (!trimmed) return {};
  try {
    return JSON.parse(trimmed);
  } catch {
    const err = new Error("无效的 JSON 请求体");
    err.status = 400;
    throw err;
  }
}

export async function handleOpenRequest(
  req,
  res,
  { runOpener = defaultRunOpener, exists = existsSync, stat = statSync, lstat = null, realpath = null } = {},
) {
  const json = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };

  if ((req.method || "GET").toUpperCase() !== "POST") {
    return json(405, { ok: false, error: "仅支持 POST 请求" });
  }
  if (!isAllowedOrigin(req)) {
    return json(403, { ok: false, error: "拒绝跨站调用" });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return json(400, { ok: false, error: "请求地址无效" });
  }

  const rawPath = parsedUrl.searchParams.get("path") || "";
  const reveal = parsedUrl.searchParams.get("reveal") !== "0";
  const expectFile = parsedUrl.searchParams.get("expectFile") === "1";
  const resolved = resolveExistingTarget(rawPath, { reveal, exists, stat, lstat, realpath });
  if (!resolved.ok) {
    return json(resolved.status || 404, { ok: false, error: resolved.error });
  }

  if (!reveal && expectFile) {
    try {
      const info = stat(resolved.path);
      if (info && typeof info.isDirectory === "function" && info.isDirectory()) {
        return json(400, {
          ok: false,
          isDirectory: true,
          path: resolved.path,
          error: "目标路径是文件夹而非文件，已阻止误开目录",
        });
      }
    } catch {}
  }

  const launched = await runOpener(resolved.path, reveal);
  if (!launched.ok) {
    return json(500, { ok: false, error: launched.error });
  }
  return json(200, {
    ok: true,
    path: resolved.path,
    fallbackParent: resolved.fallbackParent,
  });
}

const PREVIEWABLE_MIME = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".xhtml": "text/html; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".bmp": "image/bmp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
};
const MAX_WEB_PREVIEW_BYTES = 32 * 1024 * 1024;
const MAX_MEDIA_PREVIEW_BYTES = 1024 * 1024 * 1024; // 1 GiB for local streaming

export function handleViewRequest(
  req,
  res,
  { exists = existsSync, readFile = readFileSync, stat = statSync, createStream = createReadStream, lstat = null, realpath = null } = {},
) {
  const sendText = (status, text) => {
    res.writeHead(status, {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(text);
  };

  if ((req.method || "GET").toUpperCase() !== "GET") {
    return sendText(405, "仅支持 GET 请求");
  }
  if (!isAllowedOrigin(req)) {
    return sendText(403, "拒绝跨站访问");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return sendText(400, "请求地址无效");
  }

  const normalized = normalizeLocalPath(parsedUrl.searchParams.get("path") || "");
  if (!normalized) return sendText(400, "无效的本地路径");
  if (isBlockedSensitivePath(normalized)) return sendText(403, "拒绝访问敏感路径或凭据文件");
  const ext = extname(normalized).toLowerCase();
  const mime = PREVIEWABLE_MIME[ext];
  if (!mime) {
    return sendText(403, "暂不支持此文件类型的内置预览");
  }
  if (!exists(normalized)) return sendText(404, "文件不存在");

  const { isSymlink, realPath } = tryResolveRealpath(normalized, { exists, stat, lstat, realpath });
  if (isBlockedSensitivePath(realPath)) {
    return sendText(403, "拒绝通过符号链接访问敏感路径");
  }
  if (isSymlink) {
    const realExt = extname(realPath).toLowerCase();
    if (!PREVIEWABLE_MIME[realExt]) {
      return sendText(403, "符号链接目标不属于允许预览的文件类型");
    }
  }

  try {
    const info = stat(realPath);
    const isMedia = mime.startsWith("video/") || mime.startsWith("audio/");
    const maxBytes = isMedia ? MAX_MEDIA_PREVIEW_BYTES : MAX_WEB_PREVIEW_BYTES;
    if (!info.isFile() || info.size > maxBytes) {
      return sendText(413, "文件过大或不是普通文件");
    }

    if (isMedia) {
      const total = info.size;
      const rangeHeader = req.headers?.range;
      if (typeof rangeHeader === "string" && rangeHeader.startsWith("bytes=")) {
        const [startStr, endStr] = rangeHeader.replace(/^bytes=/, "").split("-");
        const start = Number.parseInt(startStr, 10);
        const end = endStr ? Math.min(Number.parseInt(endStr, 10), total - 1) : total - 1;
        if (!Number.isFinite(start) || start < 0 || start >= total || end < start) {
          res.writeHead(416, { "Content-Range": `bytes */${total}`, "X-Content-Type-Options": "nosniff" });
          res.end();
          return;
        }
        res.writeHead(206, {
          "Content-Type": mime,
          "X-Content-Type-Options": "nosniff",
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(end - start + 1),
          "Cache-Control": "no-store",
        });
        const rangeStream = createStream(realPath, { start, end });
        res.on?.("close", () => { try { rangeStream.destroy?.(); } catch {} });
        rangeStream.on?.("error", () => { try { rangeStream.destroy?.(); res.end?.(); } catch {} });
        rangeStream.pipe(res);
        return;
      }
      res.writeHead(200, {
        "Content-Type": mime,
        "X-Content-Type-Options": "nosniff",
        "Accept-Ranges": "bytes",
        "Content-Length": String(total),
        "Cache-Control": "no-store",
      });
      const fullStream = createStream(realPath);
      res.on?.("close", () => { try { fullStream.destroy?.(); } catch {} });
      fullStream.on?.("error", () => { try { fullStream.destroy?.(); res.end?.(); } catch {} });
      fullStream.pipe(res);
      return;
    }

    let content = readFile(realPath);
    const wantsDownload = parsedUrl.searchParams.get("download") === "1";
    const isHtmlDoc = ext === ".html" || ext === ".htm" || ext === ".xhtml";
    const wantsLiveBridge = parsedUrl.searchParams.get("live") === "1" && isHtmlDoc;
    const isSvg = String(mime).toLowerCase().startsWith("image/svg+xml");
    const headers = {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      ...(isSvg
        ? { "Content-Security-Policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox" }
        : isHtmlDoc && !wantsDownload
          ? { "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-popups allow-modals" }
          : {}),
      "Cache-Control": "no-store",
    };
    if (wantsDownload) {
      const safeName = basename(normalized).replace(/["\\;\r\n\0]/g, "_") || "file.html";
      headers["Content-Disposition"] = `attachment; filename="${safeName}"`;
    } else if (wantsLiveBridge) {
      // 内置报错风暴限流（1秒最多5条+同错去重），防止 rAF 死循环抛错卡死宿主 UI
      const bridgeScript = `<script data-dfr-error-bridge>(function(){if(window.__dfrErrBridge)return;window.__dfrErrBridge=1;var winStart=0,winCnt=0,lastKey="";var post=function(p){try{var now=Date.now();if(now-winStart>1000){winStart=now;winCnt=0;}var key=String(p.message||"")+"@"+String(p.line||0);if(key===lastKey&&winCnt>=2)return;if(winCnt>=5)return;winCnt++;lastKey=key;window.parent&&window.parent.postMessage(p,"*");}catch(e){}};window.addEventListener("error",function(e){post({type:"dfr-html-error",message:String(e.message||"Runtime error"),source:String(e.filename||""),line:Number(e.lineno||0),col:Number(e.colno||0),stack:String((e.error&&e.error.stack)||"")});});window.addEventListener("unhandledrejection",function(e){var r=e.reason;post({type:"dfr-html-error",message:String((r&&r.message)||r||"Unhandled promise rejection"),source:"",line:0,col:0,stack:String((r&&r.stack)||"")});});})();</script>`;
      const htmlStr = Buffer.isBuffer(content) ? content.toString("utf8") : String(content);
      content = /<head[^>]*>/i.test(htmlStr)
        ? htmlStr.replace(/<head[^>]*>/i, (m) => `${m}\n${bridgeScript}`)
        : `${bridgeScript}\n${htmlStr}`;
    }
    res.writeHead(200, headers);
    res.end(content);
  } catch (err) {
    writePluginLog("handleViewRequest read error", { error: err instanceof Error ? err.message : String(err) });
    return sendText(500, "读取失败");
  }
}

export function handleWatchRequest(req, res, { exists = existsSync, stat = statSync, lstat = null, realpath = null } = {}) {
  const sendText = (status, text) => {
    res.writeHead(status, {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(text);
  };
  if ((req.method || "GET").toUpperCase() !== "GET") return sendText(405, "仅支持 GET 请求");
  if (!isAllowedOrigin(req)) return sendText(403, "拒绝跨站访问");
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return sendText(400, "请求地址无效");
  }
  const normalized = normalizeLocalPath(parsedUrl.searchParams.get("path") || "");
  if (!normalized || isBlockedSensitivePath(normalized)) return sendText(403, "拒绝监听敏感路径");
  if (!exists(normalized)) return sendText(404, "目标文件不存在");
  const { realPath } = tryResolveRealpath(normalized, { exists, stat, lstat, realpath });
  if (isBlockedSensitivePath(realPath)) return sendText(403, "拒绝监听敏感路径");
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
  let lastStamp = "";
  try {
    const st = stat(realPath);
    lastStamp = `${st.mtimeMs}:${st.size}`;
  } catch {}
  res.write?.(`event: ready\ndata: ${JSON.stringify({ path: normalized, stamp: lastStamp })}\n\n`);
  const startedAt = Date.now();
  const MAX_WATCH_TTL_MS = 30 * 60_000;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearInterval(timer);
  };
  const timer = setInterval(() => {
    if (res.writableEnded || res.destroyed || (Date.now() - startedAt) > MAX_WATCH_TTL_MS) {
      cleanup();
      try { if (!res.writableEnded) res.end?.(); } catch {}
      return;
    }
    try {
      const st = stat(realPath);
      const next = `${st.mtimeMs}:${st.size}`;
      if (next !== lastStamp) {
        lastStamp = next;
        res.write?.(`event: reload\ndata: ${JSON.stringify({ stamp: next, at: Date.now() })}\n\n`);
      }
    } catch {}
  }, 450);
  timer.unref?.();
  req.on?.("close", cleanup);
  res.on?.("close", cleanup);
}

export function handleMeshInspectRequest(req, res, { inspect = inspectMeshFile } = {}) {
  const sendJson = (status, data) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  if ((req.method || "GET").toUpperCase() !== "GET") return sendJson(405, { ok: false, error: "仅支持 GET 请求" });
  if (!isAllowedOrigin(req)) return sendJson(403, { ok: false, error: "拒绝跨站访问" });
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return sendJson(400, { ok: false, error: "请求地址无效" });
  }
  const normalized = normalizeLocalPath(parsedUrl.searchParams.get("path") || "");
  if (!normalized) return sendJson(400, { ok: false, error: "无效的本地路径" });
  if (isBlockedSensitivePath(normalized)) return sendJson(403, { ok: false, error: "拒绝检查敏感路径" });
  try {
    const result = inspect(normalized);
    return sendJson(200, { ok: true, path: normalized, ...result });
  } catch (err) {
    return sendJson(422, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
}

function defaultRunZip(sourcePath, zipPath) {
  return new Promise((resolvePromise) => {
    if (
      typeof sourcePath !== "string" ||
      typeof zipPath !== "string" ||
      !sourcePath ||
      !zipPath ||
      sourcePath.includes("\0") ||
      zipPath.includes("\0") ||
      sourcePath.startsWith("-") ||
      zipPath.startsWith("-")
    ) {
      resolvePromise({ ok: false, error: "非法打包路径" });
      return;
    }
    if (process.platform === "darwin") {
      execFile("ditto", ["-c", "-k", "--sequesterRsrc", "--keepParent", "--", sourcePath, zipPath], { timeout: 60_000 }, (err) => {
        if (err) resolvePromise({ ok: false, error: err.message || "压缩失败" });
        else resolvePromise({ ok: true });
      });
    } else {
      execFile("zip", ["-r", "-q", "-y", zipPath, "--", sourcePath], { timeout: 60_000 }, (err) => {
        if (err) resolvePromise({ ok: false, error: err.message || "压缩失败" });
        else resolvePromise({ ok: true });
      });
    }
  });
}

export async function handleZipRequest(
  req,
  res,
  { exists = existsSync, stat = statSync, lstat = null, realpath = null, runZip = defaultRunZip, runOpener = defaultRunOpener } = {},
) {
  const json = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  if ((req.method || "GET").toUpperCase() !== "POST") return json(405, { ok: false, error: "仅支持 POST 请求" });
  if (!isAllowedOrigin(req)) return json(403, { ok: false, error: "拒绝跨站调用" });
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://127.0.0.1");
  } catch {
    return json(400, { ok: false, error: "请求地址无效" });
  }
  const sourcePath = normalizeLocalPath(parsedUrl.searchParams.get("path") || "");
  if (!sourcePath) return json(400, { ok: false, error: "无效的本地路径" });
  if (isBlockedSensitivePath(sourcePath)) return json(403, { ok: false, error: "拒绝打包敏感路径或凭据文件" });
  if (!exists(sourcePath)) return json(404, { ok: false, error: "文件不存在" });
  const { realPath } = tryResolveRealpath(sourcePath, { exists, stat, lstat, realpath });
  if (isBlockedSensitivePath(realPath)) return json(403, { ok: false, error: "拒绝通过符号链接打包敏感路径" });
  const zipPath = `${sourcePath}.zip`;
  const zipped = await runZip(sourcePath, zipPath);
  if (!zipped.ok) return json(500, { ok: false, error: zipped.error });
  await runOpener(zipPath, true);
  return json(200, { ok: true, zipPath });
}

const GREETING_ONLY_RE = /^(?:你好|您好|hi|hello|hey|在吗|在不在|哈喽|早上好|下午好|晚上好|测试|test)[!！?？。\s]*$/i;
const FILLER_PREFIX_RE = /^(?:(?:请|麻烦|可以|能不能|帮我|帮忙|我想|我要|我想让你|请你|给我|咱|咱们|再来|顺便|还有|另外|问一下|请问|看一下|看看|这个|那个|这里|这里面|把)[，,、\s]*)+/;

export function cleanGeneratedTitle(raw) {
  if (typeof raw !== "string") return "";
  let s = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0) || "";
  s = s
    .replace(/^(?:标题|主题|中心思想|会话标题|Title|Topic)\s*[:：\-—]\s*/i, "")
    .replace(/^["'“”‘’《》「」『』【】\[\]`*\-•\d.\s]+/, "")
    .replace(/["'“”‘’《》「」『』【】\[\]`。！？!?,，；;:\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length > 26) s = s.slice(0, 26).trim();
  return s;
}

export function fallbackSummarizeTitle(userText = "", assistantText = "") {
  const stripNoise = (t) =>
    String(t || "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*#_>~]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const uClean = stripNoise(userText).replace(FILLER_PREFIX_RE, "").trim();
  if (uClean.length >= 6 && !GREETING_ONLY_RE.test(uClean)) {
    const firstClause = uClean.split(/[。！？!?\n]/)[0].trim();
    const candidate = cleanGeneratedTitle(firstClause.length >= 4 ? firstClause : uClean);
    if (candidate.length >= 4) return candidate.slice(0, 20);
  }

  // When user's first message is vague ("看看这个" / screenshot only), extract core heading from assistant's reply.
  const headingMatch = String(assistantText || "").match(/^#{1,3}\s+([^\n]{4,36})/m);
  if (headingMatch) {
    const h = cleanGeneratedTitle(headingMatch[1]);
    if (h.length >= 4) return h.slice(0, 20);
  }
  const aClean = stripNoise(assistantText).replace(FILLER_PREFIX_RE, "").trim();
  if (aClean.length >= 4) {
    const firstClause = aClean.split(/[。！？!?\n]/)[0].trim();
    const candidate = cleanGeneratedTitle(firstClause);
    if (candidate.length >= 4) return candidate.slice(0, 20);
  }
  return cleanGeneratedTitle(uClean || aClean).slice(0, 20);
}

function extractTextFromContent(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((block) => {
        if (typeof block === "string") return block;
        if (block && block.type === "text" && typeof block.text === "string") return block.text;
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

function normalizeUserTitleText(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return "";
  if (!trimmed.startsWith("/")) return trimmed;
  const match = trimmed.match(/^\/([a-zA-Z0-9_-]+)(?:\s+([\s\S]+))?$/);
  if (!match) return trimmed;
  const cmd = match[1].toLowerCase();
  if (cmd === "title") return "";
  return (match[2] || "").trim();
}

export function extractSessionDialogSnippet(session) {
  const rawEvents =
    typeof session?.snapshotEvents === "function"
      ? session.snapshotEvents()
      : Array.isArray(session?.events)
        ? session.events
        : Array.isArray(session?.log)
          ? session.log
          : typeof session?.getEvents === "function"
            ? session.getEvents()
            : [];
  const rawMessages = Array.isArray(session?.messages) ? session.messages : [];

  const userMsgs = [];
  const assistantMsgs = [];
  let turnCount = 0;

  for (const ev of rawEvents) {
    if (!ev || typeof ev !== "object") continue;
    if (ev.type === "turn/end") {
      turnCount++;
      continue;
    }
    if (ev.type === "user/message" || ev.type === "message/user") {
      const srcKind = ev.data?.source?.kind ?? ev.source?.kind;
      if (srcKind && srcKind !== "user") continue;
      const text = normalizeUserTitleText(extractTextFromContent(ev.data?.content ?? ev.data?.message?.content ?? ev.content ?? ev.text));
      if (text) userMsgs.push(text);
      continue;
    }
    if (ev.type === "assistant/message" || ev.type === "message/assistant") {
      const text = extractTextFromContent(ev.data?.content ?? ev.data?.message?.content ?? ev.content ?? ev.text).trim();
      if (text) assistantMsgs.push(text);
      continue;
    }
    const msg = ev.message || ev.data?.message || ev.payload?.message;
    if (msg && typeof msg === "object") {
      const role = msg.role;
      const rawText = extractTextFromContent(msg.content).trim();
      if (!rawText) continue;
      if (role === "user") {
        const text = normalizeUserTitleText(rawText);
        if (text) userMsgs.push(text);
      } else if (role === "assistant") {
        assistantMsgs.push(rawText);
      }
    }
  }

  if (userMsgs.length === 0 && assistantMsgs.length === 0 && rawMessages.length > 0) {
    for (const msg of rawMessages) {
      const rawText = extractTextFromContent(msg?.content).trim();
      if (!rawText) continue;
      if (msg.role === "user") {
        const text = normalizeUserTitleText(rawText);
        if (text) userMsgs.push(text);
      } else if (msg.role === "assistant") {
        assistantMsgs.push(rawText);
      }
    }
    if (turnCount === 0 && assistantMsgs.length > 0) turnCount = assistantMsgs.length;
  }

  return {
    userText: userMsgs.slice(0, 2).join("\n").slice(0, 500),
    assistantText: assistantMsgs.slice(0, 2).join("\n").slice(0, 600),
    turnCount,
    firstUserIsGreeting: userMsgs.length > 0 && (userMsgs[0].length < 6 || GREETING_ONLY_RE.test(userMsgs[0])),
  };
}

async function pickTitleModel(llm, preferredProvider, preferredModel) {
  if (preferredProvider && preferredModel) {
    return { provider: preferredProvider, model: preferredModel };
  }
  try {
    const models =
      typeof llm?.listModels === "function"
        ? await llm.listModels()
        : typeof llm?.discoverModels === "function"
          ? await llm.discoverModels()
          : [];
    const list = Array.isArray(models) ? models : [];
    const preferIds = ["gemini-4-neon", "gemini-4-hydrogen", "gemini-3.8-flash", "gemini-2.5-flash"];
    for (const wanted of preferIds) {
      const hit = list.find(
        (m) =>
          m &&
          m.provider === "antigravity" &&
          (m.id === wanted || m.model === wanted),
      );
      if (hit) return { provider: hit.provider, model: hit.id || hit.model };
    }
    const agyAny = list.find((m) => m && m.provider === "antigravity" && (m.id || m.model));
    if (agyAny) return { provider: agyAny.provider, model: agyAny.id || agyAny.model };
    const anyModel = list.find((m) => m && m.provider && (m.id || m.model));
    if (anyModel) return { provider: anyModel.provider, model: anyModel.id || anyModel.model };
  } catch {}
  return {
    provider: preferredProvider || "antigravity",
    model: preferredModel || "gemini-4-hydrogen",
  };
}

function extractChunkText(chunk) {
  if (typeof chunk === "string") return chunk;
  if (!chunk || typeof chunk !== "object") return "";
  if (
    chunk.type === "thinking" ||
    chunk.type === "thinking_delta" ||
    chunk.type === "thinking-delta" ||
    chunk.type === "reasoning" ||
    chunk.type === "reasoning_delta" ||
    chunk.type === "reasoning-delta"
  ) {
    return "";
  }
  if (typeof chunk.text === "string") return chunk.text;
  if (typeof chunk.delta === "string") return chunk.delta;
  if (typeof chunk.textDelta === "string") return chunk.textDelta;
  if (typeof chunk.text_delta === "string") return chunk.text_delta;
  if (typeof chunk.delta?.text === "string") return chunk.delta.text;
  if (chunk.type === "text" && typeof chunk.content === "string") return chunk.content;
  return "";
}

export async function generateThreadTopicTitle({ llm, userText, assistantText, provider, model, onLog, allowFallback = true } = {}) {
  const fallback = allowFallback ? fallbackSummarizeTitle(userText, assistantText) : "";
  if (!llm || typeof llm.stream !== "function") return fallback;

  const prompt = [
    "请根据下面这段对话的核心意图，提炼一个简洁的简体中文线程标题（6到16个字）。",
    "要求：",
    "1. 概括「这个线程要完成什么任务/解决什么问题」的中心思想，绝不照抄用户口语第一句，也不要照抄文件路径；",
    "2. 只输出标题本身，不要加引号、书名号、序号、前缀或末尾标点。",
    "",
    `用户首轮需求：\n${(userText || "(无文字，可能仅附图片)").slice(0, 450)}`,
    assistantText ? `\n助手核心回应：\n${assistantText.slice(0, 500)}` : "",
  ].join("\n");

  const picked = await pickTitleModel(llm, provider, model);
  const runOnce = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      let raw = "";
      const chunkTypes = [];
      let finishReason = null;
      const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const userMsg = {
        id: `title-${nonce}`,
        role: "user",
        content: [{ type: "text", text: prompt }],
        source: { kind: "user" },
        createdAt: Date.now(),
      };
      // 直接走标准 chat 通道（不带 purpose: "session-title"，避免触发 antigravity 的 AUX_DISABLED），
      // 并且每次使用独立一次性 sessionId，避免多轮复用的旧上下文拖慢或卡死。
      const streamOpts = {
        provider: picked.provider,
        model: picked.model,
        sessionId: `dsh-title-${nonce}`,
        reasoningEffort: "low",
        system: "你是线程标题提炼助手。只输出一行6到16字的简体中文核心主题标题，绝不照抄用户原话或文件路径，不加引号、序号、前缀或末尾标点。",
        temperature: 0.3,
        signal: controller.signal,
        messages: [userMsg],
      };
      const stream = llm.stream(streamOpts);
      for await (const chunk of stream) {
        if (chunkTypes.length < 12) {
          chunkTypes.push(typeof chunk === "string" ? "str" : String(chunk?.type || Object.keys(chunk || {}).join(",")));
        }
        if (chunk && typeof chunk === "object" && chunk.type === "finish") {
          finishReason = chunk.reason ?? null;
        }
        const piece = extractChunkText(chunk);
        if (piece) raw += piece;
        if (raw.length > 120) break;
      }
      const cleaned = cleanGeneratedTitle(raw);
      onLog?.("llm title attempt", {
        mode: "chat-direct",
        picked,
        chunkTypes,
        finishReason,
        raw: raw.slice(0, 80),
        cleaned,
      });
      return cleaned;
    } catch (err) {
      onLog?.("llm title attempt threw", {
        mode: "chat-direct",
        picked,
        error: err instanceof Error ? err.message : String(err),
      });
      return "";
    } finally {
      clearTimeout(timeout);
    }
  };

  const title = await runOnce();
  if (title.length >= 3) return title;
  return fallback;
}

const LIVE_ACTION_META = {
  read: { category: "read", label: "读文件" },
  read_file: { category: "read", label: "读文件" },
  read_image: { category: "read", label: "看图片" },
  grep: { category: "search", label: "搜代码" },
  glob: { category: "search", label: "找文件" },
  write: { category: "write", label: "写文件" },
  write_file: { category: "write", label: "写文件" },
  edit: { category: "edit", label: "改代码" },
  edit_file: { category: "edit", label: "改代码" },
  apply_patch: { category: "edit", label: "打补丁" },
  bash: { category: "commands", label: "跑命令" },
  pwsh: { category: "commands", label: "跑命令" },
  exec_command: { category: "commands", label: "跑命令" },
  run_command: { category: "commands", label: "跑命令" },
  write_stdin: { category: "commands", label: "输终端" },
  run_code: { category: "code", label: "跑代码" },
  web_search: { category: "web", label: "搜网页" },
  search_web: { category: "web", label: "搜网页" },
  web_fetch: { category: "web", label: "读网页" },
  subagent: { category: "subagents", label: "派子助手" },
  subagent_fork: { category: "subagents", label: "分叉子助手" },
  todo_write: { category: "plan", label: "更新待办" },
  update_steps: { category: "plan", label: "更新步骤" },
  create_goal: { category: "plan", label: "设定目标" },
  update_goal: { category: "plan", label: "更新目标" },
  get_goal: { category: "plan", label: "查目标" },
  ask_user_question: { category: "questions", label: "请示用户" },
  ask_question: { category: "questions", label: "请示用户" },
  request_user_input: { category: "questions", label: "等待回复" },
  invoke_subagent: { category: "subagents", label: "派子助手" },
  view_file: { category: "read", label: "读文件" },
  write_to_file: { category: "write", label: "写文件" },
  replace_file_content: { category: "edit", label: "改代码" },
  multi_replace_file_content: { category: "edit", label: "改代码" },
  list_dir: { category: "search", label: "列目录" },
  grep_search: { category: "search", label: "搜代码" },
  find_by_name: { category: "search", label: "找文件" },
};

const LIVE_DETAIL_KEYS = [
  "toolSummary", "Description", "title", "description", "objective", "task", "task_name", "name", "question",
  "Prompt", "prompt", "message", "command", "CommandLine", "cmd", "queries", "query",
  "pattern", "url", "uri", "TargetFile", "file_path", "Path", "path", "DirectoryPath", "target", "action", "status",
];

const LIVE_PATH_KEYS = ["TargetFile", "file_path", "Path", "path", "DirectoryPath", "target"];
const LIVE_MAX_STEPS = 48;
const LIVE_MAX_SESSIONS = 32;

function classifyToolAction(toolName) {
  const raw = String(toolName || "tool").trim();
  if (LIVE_ACTION_META[raw]) return LIVE_ACTION_META[raw];
  if (raw.startsWith("terminal_")) return { category: "commands", label: "终端操作" };
  if (raw.startsWith("subagent_")) return { category: "subagents", label: "子助手" };
  if (raw.endsWith("_inspect")) return { category: "search", label: "检索分析" };
  return { category: "tools", label: raw.length > 14 ? `${raw.slice(0, 14)}…` : raw };
}

function parseJsonObject(raw) {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return raw;
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function compactOneLine(value, maxLen = 140) {
  let s = "";
  if (typeof value === "string") s = value;
  else if (Array.isArray(value) && value.every((x) => typeof x === "string")) s = value.join(", ");
  s = s.replace(/\s+/g, " ").trim();
  if (s.length > maxLen) return `${s.slice(0, maxLen - 1).trimEnd()}…`;
  return s;
}

function unwrapToolCall(rawToolName, rawArgsObj) {
  let toolName = String(rawToolName || "tool").trim();
  let argsObj = rawArgsObj;
  if (toolName === "agy_tool" && argsObj && typeof argsObj.tool === "string" && argsObj.tool.trim()) {
    toolName = argsObj.tool.trim();
    const inner = parseJsonObject(argsObj.input);
    argsObj = inner || argsObj;
  }
  if (/^(call_mcp_tool|callMcpTool|call_mcp|mcp_call)$/i.test(toolName) && argsObj) {
    const innerName = argsObj.ToolName || argsObj.tool_name || argsObj.toolName || argsObj.name;
    if (typeof innerName === "string" && innerName.trim()) {
      toolName = innerName.trim();
      const innerArgs = parseJsonObject(argsObj.Arguments ?? argsObj.arguments ?? argsObj.args ?? argsObj.input);
      if (innerArgs) argsObj = innerArgs;
    }
  }
  return { toolName, argsObj };
}

function buildEstimatedStagePlan(steps, status, turnStartedAt, lastEventAt) {
  const hasAny = steps.length > 0 || status === "running" || status === "streaming";
  if (!hasAny) return null;

  const hasReadOrSearch = steps.some((s) => s.category === "read" || s.category === "search" || s.category === "web");
  const hasEditOrWrite = steps.some((s) => s.category === "edit" || s.category === "write");
  const lastEditIdx = [...steps].map((s, i) => (s.category === "edit" || s.category === "write" ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
  const hasVerifyAfterEdit = lastEditIdx >= 0 && steps.slice(lastEditIdx + 1).some((s) => s.category === "commands");
  const hasCommands = steps.some((s) => s.category === "commands");
  const isSettled = status === "idle";
  const isErr = status === "error";

  const stages = [
    { title: "理解任务与排查现状", status: "pending" },
    { title: hasEditOrWrite ? "修改文件与落地实现" : "分析定位与整理方案", status: "pending" },
    { title: hasEditOrWrite ? "验证改动与自检" : "核验细节与补充证据", status: "pending" },
    { title: "汇总结果并回复", status: "pending" },
  ];

  if (isSettled) {
    for (const st of stages) st.status = "done";
  } else if (isErr) {
    stages[0].status = "done";
    stages[1].status = hasEditOrWrite || hasCommands ? "done" : "failed";
    stages[2].status = hasEditOrWrite || hasCommands ? "failed" : "pending";
  } else {
    // running / streaming
    if (steps.length === 0) {
      stages[0].status = "in_progress";
    } else if (hasVerifyAfterEdit) {
      stages[0].status = "done";
      stages[1].status = "done";
      stages[2].status = steps.some((s) => s.status === "running") ? "in_progress" : "done";
      if (stages[2].status === "done") stages[3].status = "in_progress";
    } else if (hasEditOrWrite) {
      stages[0].status = "done";
      stages[1].status = steps.some((s) => (s.category === "edit" || s.category === "write") && s.status === "running")
        ? "in_progress"
        : "done";
      if (stages[1].status === "done") stages[2].status = "in_progress";
    } else if (hasReadOrSearch || hasCommands) {
      stages[0].status = steps.length >= 2 ? "done" : "in_progress";
      if (stages[0].status === "done") stages[1].status = "in_progress";
    } else {
      stages[0].status = "in_progress";
    }
  }

  const total = stages.length;
  const done = stages.filter((s) => s.status === "done").length;
  const failed = stages.filter((s) => s.status === "failed").length;
  const inProgress = stages.filter((s) => s.status === "in_progress").length;
  const remaining = Math.max(0, total - done);
  const pending = Math.max(0, remaining - inProgress);
  const percent = Math.round((done / total) * 100);

  const startBase = turnStartedAt || steps[0]?.startedAt || lastEventAt || 0;
  const anchorAt = lastEventAt || startBase;
  let avgStepMs = 20_000;
  let estimatedRemainingMs = 0;
  let etaTargetAt = 0;
  let etaConfidence = "done";

  if (remaining > 0) {
    if (done > 0 && startBase > 0 && anchorAt >= startBase) {
      const elapsedDoneMs = Math.max(4_000, anchorAt - startBase);
      avgStepMs = Math.min(180_000, Math.max(8_000, Math.round(elapsedDoneMs / done)));
    }
    etaConfidence = "estimated";
    estimatedRemainingMs = avgStepMs * remaining;
    etaTargetAt = anchorAt > 0 ? anchorAt + estimatedRemainingMs : 0;
  }

  return {
    stages,
    progress: {
      mode: "estimated",
      total,
      done,
      inProgress,
      pending,
      remaining,
      failed,
      percent,
      avgStepMs,
      estimatedRemainingMs,
      etaTargetAt,
      etaAnchorAt: anchorAt,
      etaConfidence,
    },
  };
}

function extractToolDetailAndPath(toolName, argsObj) {
  if (!argsObj) return { detail: String(toolName || ""), filePath: "" };
  let detail = "";
  for (const key of LIVE_DETAIL_KEYS) {
    if (!(key in argsObj)) continue;
    const candidate = compactOneLine(argsObj[key], 140);
    if (candidate) {
      detail = candidate;
      break;
    }
  }
  let filePath = "";
  for (const key of LIVE_PATH_KEYS) {
    if (typeof argsObj[key] !== "string") continue;
    const normalized = normalizeLocalPath(argsObj[key]);
    if (normalized) {
      filePath = normalized;
      break;
    }
  }
  return { detail: detail || String(toolName || ""), filePath };
}

function extractResultCallId(data) {
  if (!data || typeof data !== "object") return "";
  const msg = data.message && typeof data.message === "object" ? data.message : null;
  for (const candidate of [data.callId, msg?.source?.callId, msg?.toolCallId, data.toolCallId]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  return "";
}

function isResultError(data) {
  if (!data || typeof data !== "object") return false;
  if (data.isError === true || data.error === true) return true;
  if (typeof data.error === "string" && data.error.trim()) return true;
  const msg = data.message && typeof data.message === "object" ? data.message : null;
  if (msg?.isError === true) return true;
  if (typeof data.exitCode === "number" && data.exitCode !== 0) return true;
  return false;
}

function normalizeTodoStatus(raw) {
  const s = String(raw || "pending").toLowerCase().trim();
  if (s === "completed" || s === "done" || s === "finished") return "done";
  if (s === "in_progress" || s === "running" || s === "active") return "in_progress";
  if (s === "failed" || s === "error") return "failed";
  if (s === "skipped" || s === "cancelled" || s === "canceled") return "skipped";
  return "pending";
}

function extractTextFromMessageEvent(data) {
  const msg = data?.message && typeof data.message === "object" ? data.message : data;
  const content = msg?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    const parts = [];
    for (const block of content) {
      if (typeof block === "string") parts.push(block);
      else if (block && typeof block === "object" && block.type === "text" && typeof block.text === "string") {
        parts.push(block.text);
      }
    }
    return parts.join(" ");
  }
  if (typeof data?.text === "string") return data.text;
  return "";
}

function formatShortSessionId(sid) {
  const raw = String(sid || "").trim();
  if (!raw) return "";
  const stripped = raw.replace(/^session[-_]/i, "");
  return stripped.slice(0, 6) || raw.slice(0, 6);
}

function resolveSessionDisplayTitle({ sid, metaTitle, cwd, goalTitle, userPrompt }) {
  const cleanMeta = compactOneLine(metaTitle || "", 48);
  if (cleanMeta && !/^会话\s*session-/i.test(cleanMeta) && !/^session-[0-9a-f-]+$/i.test(cleanMeta)) {
    return cleanMeta;
  }
  const cleanPrompt = compactOneLine(
    String(userPrompt || "")
      .replace(/^\[the previous turn[^\]]*\]\s*/i, "")
      .replace(/^System instructions:[\s\S]*?\n\n/i, ""),
    28,
  );
  if (cleanPrompt && cleanPrompt.length >= 2) return cleanPrompt;
  const cleanGoal = compactOneLine(goalTitle || "", 32);
  if (cleanGoal) return cleanGoal;
  const shortId = formatShortSessionId(sid);
  const dirName = cwd ? String(cwd).replace(/[\\/]+$/, "").split(/[\\/]/).pop() || "" : "";
  if (dirName && shortId) return `${dirName} · ${shortId}`;
  if (dirName) return dirName;
  return shortId ? `线程 ${shortId}` : "当前线程";
}

function extractTodosFromArgs(argsObj) {
  if (!argsObj) return null;
  const rawList = Array.isArray(argsObj.todos)
    ? argsObj.todos
    : Array.isArray(argsObj.steps)
      ? argsObj.steps
      : Array.isArray(argsObj.items)
        ? argsObj.items
        : null;
  if (!rawList) return null;
  const out = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const title = compactOneLine(item.content ?? item.title ?? item.label ?? item.activeForm ?? item.task ?? "", 100);
    if (!title) continue;
    out.push({ title, status: normalizeTodoStatus(item.status) });
  }
  return out;
}

/**
 * Fold a DSH session's event log into a structured live-monitor snapshot.
 * Pure & deterministic — shared by cold-start replay and unit tests.
 */
export function buildLiveSessionSnapshot(sessionId, events = [], meta = {}) {
  const sid = String(sessionId || "").trim();
  const list = Array.isArray(events) ? events : [];
  const slice = list.length > 400 ? list.slice(-400) : list;

  const stepMap = new Map();
  const steps = [];
  const editedFiles = new Set();
  let status = "idle";
  let turnCount = 0;
  let turnStartedAt = 0;
  let lastEventAt = 0;
  let todos = [];
  let todoStartedAt = 0;
  let lastTodoAdvanceAt = 0;
  let lastTodoDoneCount = 0;
  let goal = null;
  let latestText = "";
  let latestUserPrompt = "";

  for (const ev of slice) {
    if (!ev || typeof ev !== "object") continue;
    const type = String(ev.type || "");
    const data = ev.data && typeof ev.data === "object" ? ev.data : {};
    const ts = typeof ev.time === "number" && Number.isFinite(ev.time) ? ev.time : Date.now();
    if (ts > lastEventAt) lastEventAt = ts;

    if (type === "turn/start") {
      turnCount += 1;
      turnStartedAt = ts;
      status = "running";
      // 每轮新任务独立隔离，不把历史老任务的步骤/清单混进来
      stepMap.clear();
      steps.length = 0;
      editedFiles.clear();
      todos = [];
      todoStartedAt = 0;
      lastTodoAdvanceAt = 0;
      lastTodoDoneCount = 0;
      latestText = "";
      continue;
    }

    if (type === "turn/end") {
      const reasonKind = data.reason?.kind ?? ev.reason?.kind ?? "";
      status = reasonKind === "error" ? "error" : "idle";
      continue;
    }

    if (type === "user/message") {
      const promptText = extractTextFromMessageEvent(data);
      if (promptText && promptText.trim()) {
        latestUserPrompt = compactOneLine(promptText, 80);
      }
      if (!turnStartedAt) turnStartedAt = ts;
      continue;
    }

    if (type === "assistant/message") {
      const msg = data.message && typeof data.message === "object" ? data.message : data;
      const content = Array.isArray(msg?.content) ? msg.content : [];
      for (const block of content) {
        if (!block || typeof block !== "object") continue;
        if (block.type === "text" && typeof block.text === "string" && block.text.trim()) {
          latestText = compactOneLine(block.text, 160);
        }
      }
      continue;
    }

    if (type === "tool/call") {
      const callId = typeof data.callId === "string" && data.callId ? data.callId : `seq-${ev.seq ?? steps.length}`;
      const rawToolName = typeof data.name === "string" ? data.name : "tool";
      const rawArgsObj = parseJsonObject(data.arguments ?? data.args);
      const { toolName, argsObj } = unwrapToolCall(rawToolName, rawArgsObj);
      const action = classifyToolAction(toolName);
      const { detail, filePath } = extractToolDetailAndPath(toolName, argsObj);

      if (toolName === "todo_write" || toolName === "update_steps") {
        const parsedTodos = extractTodosFromArgs(argsObj);
        if (parsedTodos) {
          todos = parsedTodos;
          if (!todoStartedAt && parsedTodos.length > 0) {
            todoStartedAt = turnStartedAt || ts;
          }
          const doneNow = parsedTodos.filter((t) => t.status === "done" || t.status === "skipped").length;
          if (doneNow > lastTodoDoneCount || !lastTodoAdvanceAt) {
            lastTodoAdvanceAt = ts;
            lastTodoDoneCount = doneNow;
          } else if (doneNow < lastTodoDoneCount) {
            // 新任务清单重置
            todoStartedAt = ts;
            lastTodoAdvanceAt = ts;
            lastTodoDoneCount = doneNow;
          }
        }
      } else if (toolName === "create_goal" || toolName === "update_goal") {
        const title = compactOneLine(argsObj?.objective ?? argsObj?.title ?? argsObj?.goal ?? goal?.title ?? "", 120);
        const goalStatus = compactOneLine(argsObj?.action ?? argsObj?.status ?? "active", 24);
        if (title) goal = { title, status: goalStatus };
      }

      if ((action.category === "edit" || action.category === "write") && filePath) {
        editedFiles.add(filePath);
      }

      const record = {
        stepIndex: steps.length + 1,
        callId,
        toolName,
        category: action.category,
        actionLabel: action.label,
        detail,
        filePath,
        status: "running",
        startedAt: ts,
        finishedAt: 0,
        durationMs: 0,
      };
      if (!stepMap.has(callId)) {
        stepMap.set(callId, record);
        steps.push(record);
      }
      continue;
    }

    if (type === "tool/result") {
      const callId = extractResultCallId(data);
      const target = callId ? stepMap.get(callId) : null;
      if (target) {
        target.status = isResultError(data) ? "error" : "done";
        target.finishedAt = ts;
        target.durationMs = Math.max(0, ts - target.startedAt);
      }
      continue;
    }
  }

  // If the session is settled (idle/error), no historical call should stay "running".
  if (status !== "running") {
    for (const s of steps) {
      if (s.status === "running") {
        s.status = "done";
      }
    }
  }

  const runningStep = [...steps].reverse().find((s) => s.status === "running") || null;
  const recentSteps = steps.slice(-LIVE_MAX_STEPS).reverse();
  const failedTools = steps.filter((s) => s.status === "error").length;
  const runningTools = steps.filter((s) => s.status === "running").length;
  const doneTools = steps.filter((s) => s.status === "done").length;

  let progress;
  if (todos.length > 0) {
    const total = todos.length;
    const done = todos.filter((t) => t.status === "done" || t.status === "skipped").length;
    const failed = todos.filter((t) => t.status === "failed").length;
    const inProgress = todos.filter((t) => t.status === "in_progress").length;
    const remaining = Math.max(0, total - done);
    const pending = Math.max(0, remaining - inProgress);
    const percent = Math.round((done / total) * 100);
    const startBase = todoStartedAt || turnStartedAt || lastEventAt || 0;
    const anchorAt = lastTodoAdvanceAt || lastEventAt || startBase;

    let avgStepMs = 25_000;
    let estimatedRemainingMs = 0;
    let etaTargetAt = 0;
    let etaConfidence = "done";

    if (remaining > 0) {
      if (done > 0 && startBase > 0 && anchorAt >= startBase) {
        const elapsedDoneMs = Math.max(3_000, anchorAt - startBase);
        avgStepMs = Math.min(300_000, Math.max(5_000, Math.round(elapsedDoneMs / done)));
        etaConfidence = "measured";
      } else {
        etaConfidence = "estimated";
      }
      estimatedRemainingMs = avgStepMs * remaining;
      etaTargetAt = anchorAt > 0 ? anchorAt + estimatedRemainingMs : 0;
    }

    progress = {
      mode: "todos",
      total,
      done,
      inProgress,
      pending,
      remaining,
      failed,
      percent,
      avgStepMs,
      estimatedRemainingMs,
      etaTargetAt,
      etaAnchorAt: anchorAt,
      etaConfidence,
    };
  } else {
    const est = buildEstimatedStagePlan(steps, status, turnStartedAt, lastEventAt);
    if (est) {
      todos = est.stages;
      progress = est.progress;
    } else {
      const finishedDurations = steps.filter((s) => s.status === "done" && s.durationMs > 0).map((s) => s.durationMs);
      const avgToolMs =
        finishedDurations.length > 0
          ? Math.round(finishedDurations.reduce((a, b) => a + b, 0) / finishedDurations.length)
          : 0;
      progress = {
        mode: "tools",
        total: null,
        done: doneTools,
        inProgress: runningTools,
        pending: 0,
        remaining: runningTools,
        failed: failedTools,
        percent: null,
        avgStepMs: avgToolMs,
        estimatedRemainingMs: null,
        etaTargetAt: 0,
        etaAnchorAt: lastEventAt || turnStartedAt || 0,
        etaConfidence: "none",
      };
    }
  }

  let phaseLabel = "空闲";
  if (status === "error") phaseLabel = "本轮执行出错";
  else if (runningStep) phaseLabel = `正在${runningStep.actionLabel}`;
  else if (status === "running") phaseLabel = "正在思考…";

  const cwd = typeof meta.cwd === "string" ? meta.cwd : "";
  const resolvedTitle = resolveSessionDisplayTitle({
    sid,
    metaTitle: meta.title,
    cwd,
    goalTitle: goal?.title,
    userPrompt: latestUserPrompt,
  });

  return {
    sessionId: sid,
    title: resolvedTitle,
    taskPrompt: latestUserPrompt,
    cwd,
    status,
    phaseLabel,
    turnCount,
    turnStartedAt,
    lastEventAt,
    liveText: latestText,
    todos,
    goal,
    progress,
    steps: recentSteps,
    subagents: Array.isArray(meta.subagents) ? meta.subagents : [],
    stats: {
      totalTools: steps.length,
      doneTools,
      runningTools,
      failedTools,
      editedFiles: editedFiles.size,
    },
  };
}

function safeCtxGet(scope, key) {
  if (!scope) return null;
  if (typeof scope.get === "function") {
    try {
      return scope.get(key) ?? null;
    } catch {
      return null;
    }
  }
  try {
    return scope[key] ?? null;
  } catch {
    return null;
  }
}

export function createDshLiveMonitor(ctx) {
  const cache = new Map(); // sessionId -> snapshot
  const liveStreamState = new Map(); // sessionId -> { active, kind, text, startedAt }
  const subscribers = new Set(); // Set<{ res, sessionId }>
  const changeListeners = new Set(); // Set<() => void>
  let notifyTimer = null;

  const getSessionTitleAndCwd = (sid, sessionObj) => {
    const sess = sessionObj || safeCtxGet(ctx, "sessions")?.get?.(sid) || null;
    const title =
      sess?.displayTitle ||
      sess?.title ||
      sess?.header?.title ||
      cache.get(sid)?.title ||
      "";
    const cwd = sess?.header?.cwd || sess?.cwd || cache.get(sid)?.cwd || "";
    return { sess, title, cwd };
  };

  const refreshSession = (sid, sessionObj) => {
    if (!sid) return null;
    const { sess, title, cwd } = getSessionTitleAndCwd(sid, sessionObj);
    const events = typeof sess?.snapshotEvents === "function" ? sess.snapshotEvents() : null;
    let snap = events
      ? buildLiveSessionSnapshot(sid, events, { title, cwd, subagents: cache.get(sid)?.subagents || [] })
      : cache.get(sid) || buildLiveSessionSnapshot(sid, [], { title, cwd });

    const stream = liveStreamState.get(sid);
    if (stream?.active) {
      snap = {
        ...snap,
        status: snap.stats.runningTools > 0 ? "running" : "streaming",
        phaseLabel:
          snap.stats.runningTools > 0
            ? snap.phaseLabel
            : stream.kind === "reasoning"
              ? "正在深度思考…"
              : "正在生成回复…",
        turnStartedAt: snap.turnStartedAt || stream.startedAt,
        lastEventAt: Math.max(snap.lastEventAt, stream.updatedAt || Date.now()),
        liveText: stream.text || snap.liveText,
      };
    }

    if (!cache.has(sid) && cache.size >= LIVE_MAX_SESSIONS) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(sid, snap);
    return snap;
  };

  const hydrateSubagents = async (sid) => {
    const subSvc = safeCtxGet(ctx, "subagents");
    if (!sid || !subSvc || typeof subSvc.listDescendants !== "function") return [];
    try {
      const list = await subSvc.listDescendants(sid);
      if (!Array.isArray(list)) return [];
      return list
        .filter((row) => row && row.kind === "child")
        .slice(0, 24)
        .map((row) => ({
          id: String(row.id || ""),
          label: compactOneLine(row.label || `子助手 ${String(row.id || "").slice(0, 8)}`, 60),
          activity: row.activity === "running" ? "running" : "inactive",
          mode: String(row.mode || "one-shot"),
          depth: Number(row.depth || 1),
        }));
    } catch {
      return [];
    }
  };

  const buildPayload = async (requestedSessionId) => {
    const reqSid = String(requestedSessionId || "").trim();
    if (reqSid) refreshSession(reqSid);

    // Also pick up any known live sessions from ctx.sessions if enumerable.
    try {
      const sessionsSvc = safeCtxGet(ctx, "sessions");
      const all = typeof sessionsSvc?.list === "function" ? sessionsSvc.list() : null;
      if (Array.isArray(all)) {
        for (const s of all.slice(0, 20)) {
          const sid = String(s?.id || s?.sessionId || "");
          if (sid && !cache.has(sid)) refreshSession(sid, s);
        }
      }
    } catch {}

    const sessionsSummary = [...cache.values()]
      .sort((a, b) => {
        const aLive = a.status === "running" || a.status === "streaming" ? 1 : 0;
        const bLive = b.status === "running" || b.status === "streaming" ? 1 : 0;
        if (aLive !== bLive) return bLive - aLive;
        return (b.lastEventAt || 0) - (a.lastEventAt || 0);
      })
      .map((s) => ({
        sessionId: s.sessionId,
        title: s.title,
        status: s.status,
        phaseLabel: s.phaseLabel,
        lastEventAt: s.lastEventAt,
        totalTools: s.stats.totalTools,
        runningTools: s.stats.runningTools,
      }));

    const activeSid = reqSid || sessionsSummary[0]?.sessionId || "";
    let current = activeSid ? refreshSession(activeSid) : null;
    if (current && activeSid) {
      const subs = await hydrateSubagents(activeSid);
      current = { ...current, subagents: subs };
      cache.set(activeSid, current);
    }

    return {
      ok: true,
      serverTime: Date.now(),
      activeSessionId: activeSid,
      sessions: sessionsSummary,
      current,
    };
  };

  const broadcastNow = () => {
    notifyTimer = null;
    for (const listener of [...changeListeners]) {
      try {
        listener();
      } catch {}
    }
    if (subscribers.size === 0) return;
    for (const sub of [...subscribers]) {
      void buildPayload(sub.sessionId)
        .then((payload) => {
          try {
            sub.res.write(`event: snapshot\ndata: ${JSON.stringify(payload)}\n\n`);
          } catch {
            subscribers.delete(sub);
          }
        })
        .catch(() => {});
    }
  };

  const scheduleBroadcast = () => {
    if ((subscribers.size === 0 && changeListeners.size === 0) || notifyTimer) return;
    notifyTimer = setTimeout(broadcastNow, 180);
  };

  const subscribeChange = (listener) => {
    if (typeof listener !== "function") return () => {};
    changeListeners.add(listener);
    return () => changeListeners.delete(listener);
  };

  const disposers = [];
  if (typeof ctx?.on === "function") {
    const offSession = ctx.on("session/event", (sessionOrId, event) => {
      const sid =
        typeof sessionOrId === "string"
          ? sessionOrId
          : String(sessionOrId?.id || sessionOrId?.sessionId || "");
      if (!sid) return;
      if (event?.type === "turn/end") {
        liveStreamState.delete(sid);
      }
      refreshSession(sid, typeof sessionOrId === "object" ? sessionOrId : null);
      scheduleBroadcast();
    });
    if (typeof offSession === "function") disposers.push(offSession);

    const offStream = ctx.on("agent/assistant-stream", (payload) => {
      const sid = String(payload?.agent?.session?.id || "");
      const frame = payload?.frame;
      if (!sid || !frame || typeof frame !== "object") return;
      if (frame.type === "start") {
        liveStreamState.set(sid, {
          active: true,
          kind: "text",
          text: "",
          startedAt: Date.now(),
          updatedAt: Date.now(),
        });
        refreshSession(sid);
        scheduleBroadcast();
        return;
      }
      if (frame.type === "end") {
        liveStreamState.delete(sid);
        refreshSession(sid);
        scheduleBroadcast();
        return;
      }
      if (frame.type === "chunk" && frame.chunk && typeof frame.chunk === "object") {
        const prev = liveStreamState.get(sid) || {
          active: true,
          kind: "text",
          text: "",
          startedAt: Date.now(),
          updatedAt: Date.now(),
        };
        const cType = String(frame.chunk.type || "");
        const delta =
          typeof frame.chunk.delta === "string"
            ? frame.chunk.delta
            : typeof frame.chunk.text === "string"
              ? frame.chunk.text
              : "";
        if (cType.includes("reasoning")) prev.kind = "reasoning";
        else if (cType.includes("text")) prev.kind = "text";
        if (delta) {
          const combined = (prev.text + delta).slice(-260);
          prev.text = combined.replace(/\s+/g, " ").trim().slice(-150);
        }
        prev.updatedAt = Date.now();
        liveStreamState.set(sid, prev);
        refreshSession(sid);
        scheduleBroadcast();
      }
    });
    if (typeof offStream === "function") disposers.push(offStream);
  }

  const handleSnapshotRequest = async (req, res) => {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      res.writeHead(405, {
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify({ ok: false, error: "仅支持 GET 请求" }));
      return;
    }
    if (!isAllowedOrigin(req)) {
      res.writeHead(403, {
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify({ ok: false, error: "拒绝跨站访问" }));
      return;
    }
    let sessionId = "";
    try {
      sessionId = new URL(req.url || "/", "http://127.0.0.1").searchParams.get("sessionId") || "";
    } catch {}
    try {
      const payload = await buildPayload(sessionId);
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(payload));
    } catch (err) {
      writePluginLog("handleSnapshotRequest error", { error: String(err) });
      if (!res.headersSent) {
        res.writeHead(500, {
          "Content-Type": "application/json; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        });
      }
      if (!res.writableEnded) {
        res.end(JSON.stringify({ ok: false, error: String(err?.message || err) }));
      }
    }
  };

  const handleStreamRequest = async (req, res) => {
    if ((req.method || "GET").toUpperCase() !== "GET") {
      res.writeHead(405, {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end("Method Not Allowed");
      return;
    }
    if (!isAllowedOrigin(req)) {
      res.writeHead(403, {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      });
      res.end("Forbidden");
      return;
    }
    let sessionId = "";
    try {
      sessionId = new URL(req.url || "/", "http://127.0.0.1").searchParams.get("sessionId") || "";
    } catch {}

    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });

    const sub = { res, sessionId };
    subscribers.add(sub);

    const heartbeat = setInterval(() => {
      try {
        res.write(`: ping ${Date.now()}\n\n`);
      } catch {
        cleanup();
      }
    }, 15_000);

    const cleanup = () => {
      clearInterval(heartbeat);
      subscribers.delete(sub);
    };
    req.on?.("close", cleanup);
    res.on?.("close", cleanup);

    try {
      const initial = await buildPayload(sessionId);
      res.write(`event: snapshot\ndata: ${JSON.stringify(initial)}\n\n`);
    } catch {}
  };

  const dispose = () => {
    if (notifyTimer) clearTimeout(notifyTimer);
    for (const d of disposers) {
      try {
        d();
      } catch {}
    }
    for (const sub of subscribers) {
      try {
        sub.res.end();
      } catch {}
    }
    subscribers.clear();
    changeListeners.clear();
  };

  return { handleSnapshotRequest, handleStreamRequest, buildPayload, subscribeChange, dispose };
}

const DEFAULT_PINNED_WORKSPACES_FILE = join(homedir(), ".dsh", "storages", "pinned-workspaces.json");

function normalizeWorkspaceIdList(list, excludeSet = null) {
  const out = [];
  const seen = new Set();
  for (const item of Array.isArray(list) ? list : []) {
    const id = typeof item === "string" ? item.trim() : "";
    if (!id || seen.has(id)) continue;
    if (excludeSet && excludeSet.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

export function readWorkspacePinState(storeFile = DEFAULT_PINNED_WORKSPACES_FILE) {
  try {
    if (!existsSync(storeFile)) return { pinnedIds: [], archivedIds: [] };
    const raw = JSON.parse(readFileSync(storeFile, "utf8"));
    const rawPinned = Array.isArray(raw) ? raw : Array.isArray(raw?.pinnedIds) ? raw.pinnedIds : [];
    const pinnedIds = normalizeWorkspaceIdList(rawPinned);
    const pinnedSet = new Set(pinnedIds);
    const rawArchived = Array.isArray(raw?.archivedIds) ? raw.archivedIds : [];
    const archivedIds = normalizeWorkspaceIdList(rawArchived, pinnedSet);
    return { pinnedIds, archivedIds };
  } catch {
    return { pinnedIds: [], archivedIds: [] };
  }
}

export function writeWorkspacePinState(
  { pinnedIds = [], archivedIds = [] } = {},
  storeFile = DEFAULT_PINNED_WORKSPACES_FILE,
) {
  const cleanPinned = normalizeWorkspaceIdList(pinnedIds);
  const pinnedSet = new Set(cleanPinned);
  const cleanArchived = normalizeWorkspaceIdList(archivedIds, pinnedSet);
  mkdirSync(dirname(storeFile), { recursive: true });
  const payload = JSON.stringify(
    {
      version: 2,
      pinnedIds: cleanPinned,
      archivedIds: cleanArchived,
      updatedAt: new Date().toISOString(),
    },
    null,
    2,
  );
  const tmpFile = `${storeFile}.tmp.${process.pid}.${Date.now()}`;
  writeFileSync(tmpFile, `${payload}\n`, "utf8");
  renameSync(tmpFile, storeFile);
  return { pinnedIds: cleanPinned, archivedIds: cleanArchived };
}

export function readPinnedWorkspaceIds(storeFile = DEFAULT_PINNED_WORKSPACES_FILE) {
  return readWorkspacePinState(storeFile).pinnedIds;
}

export function writePinnedWorkspaceIds(pinnedIds, storeFile = DEFAULT_PINNED_WORKSPACES_FILE) {
  const existing = readWorkspacePinState(storeFile);
  return writeWorkspacePinState(
    { pinnedIds, archivedIds: existing.archivedIds },
    storeFile,
  ).pinnedIds;
}

/**
 * Pure planner for pinning/unpinning/archiving (sinking to bottom) a workspace within DSH's durable workspace order.
 * - `pin` / `move-top`: puts target at index 0 of pinned list, removes from archived list, moves to top.
 * - `unpin`: removes target from pinned list and places it right after the remaining pinned block.
 * - `archive` / `move-bottom`: removes target from pinned list, puts it at the end of archived list, sinks it to bottom.
 * - `unarchive`: removes target from archived list and places it right after the pinned block (top of normal section).
 * - `toggle`: pins if unpinned, unpins if already pinned.
 * - `toggle-archive`: archives if not archived, unarchives if already archived.
 */
export function computeWorkspacePinOperation({
  currentOrder = [],
  pinnedIds = [],
  archivedIds = [],
  targetId = "",
  action = "toggle",
}) {
  const order = Array.isArray(currentOrder) ? currentOrder.filter((id) => typeof id === "string" && id.trim()) : [];
  const orderSet = new Set(order);
  const target = typeof targetId === "string" ? targetId.trim() : "";

  const filterValid = (ids, exclude = null) => {
    const out = [];
    const seen = new Set();
    for (const rawId of Array.isArray(ids) ? ids : []) {
      const id = typeof rawId === "string" ? rawId.trim() : "";
      if (!id || seen.has(id)) continue;
      if (exclude && exclude.has(id)) continue;
      if (orderSet.size > 0 && !orderSet.has(id)) continue;
      seen.add(id);
      out.push(id);
    }
    return out;
  };

  const validPinned = filterValid(pinnedIds);
  const validPinnedSet = new Set(validPinned);
  const validArchived = filterValid(archivedIds, validPinnedSet);

  if (!target || (orderSet.size > 0 && !orderSet.has(target))) {
    return {
      ok: false,
      error: "未找到对应项目",
      pinnedIds: validPinned,
      archivedIds: validArchived,
      pinned: false,
      archived: false,
      moves: [],
    };
  }

  const wasPinned = validPinned.includes(target);
  const wasArchived = validArchived.includes(target);
  const mode = action === "toggle"
    ? (wasPinned ? "unpin" : "pin")
    : action === "toggle-archive"
      ? (wasArchived ? "unarchive" : "archive")
      : action;

  if (mode === "pin" || mode === "move-top") {
    const nextPinned = [target, ...validPinned.filter((id) => id !== target)];
    const nextArchived = validArchived.filter((id) => id !== target);
    const moves = computeWorkspaceReconcileMoves({
      currentOrder: order,
      pinnedIds: nextPinned,
      archivedIds: nextArchived,
    });
    return {
      ok: true,
      pinnedIds: nextPinned,
      archivedIds: nextArchived,
      pinned: true,
      archived: false,
      moves,
    };
  }

  if (mode === "archive" || mode === "move-bottom") {
    const nextPinned = validPinned.filter((id) => id !== target);
    const nextArchived = [...validArchived.filter((id) => id !== target), target];
    const moves = computeWorkspaceReconcileMoves({
      currentOrder: order,
      pinnedIds: nextPinned,
      archivedIds: nextArchived,
    });
    return {
      ok: true,
      pinnedIds: nextPinned,
      archivedIds: nextArchived,
      pinned: false,
      archived: true,
      moves,
    };
  }

  if (mode === "unpin" || mode === "unarchive") {
    const nextPinned = mode === "unpin" ? validPinned.filter((id) => id !== target) : validPinned;
    const nextArchived = mode === "unarchive" ? validArchived.filter((id) => id !== target) : validArchived;
    const nextPinnedSet = new Set(nextPinned);
    const nextArchivedSet = new Set(nextArchived);
    // First reconcile remaining pinned (top) and archived (bottom) blocks, then place the target
    // right after the pinned block (top of the normal section) so it is immediately reachable.
    const simOrder = [...order];
    const moves = [];
    const applySimMove = (id, beforeId) => {
      const fromIdx = simOrder.indexOf(id);
      if (fromIdx < 0) return;
      if (beforeId === id) return;
      const without = simOrder.filter((x) => x !== id);
      const insertAt = beforeId === undefined ? without.length : without.indexOf(beforeId);
      if (insertAt < 0) return;
      const next = [...without.slice(0, insertAt), id, ...without.slice(insertAt)];
      if (next.every((v, idx) => v === simOrder[idx])) return;
      simOrder.splice(0, simOrder.length, ...next);
      moves.push({ id, beforeId });
    };

    for (const m of computeWorkspaceReconcileMoves({
      currentOrder: simOrder,
      pinnedIds: nextPinned,
      archivedIds: nextArchived,
    })) {
      applySimMove(m.id, m.beforeId);
    }

    const firstAfterPinned =
      simOrder.find((id) => id !== target && !nextPinnedSet.has(id) && !nextArchivedSet.has(id))
      ?? simOrder.find((id) => id !== target && nextArchivedSet.has(id));
    applySimMove(target, firstAfterPinned);
    return {
      ok: true,
      pinnedIds: nextPinned,
      archivedIds: nextArchived,
      pinned: false,
      archived: false,
      moves,
    };
  }

  return {
    ok: false,
    error: `不支持的操作类型：${String(action)}`,
    pinnedIds: validPinned,
    archivedIds: validArchived,
    pinned: wasPinned,
    archived: wasArchived,
    moves: [],
  };
}

/**
 * Compute minimal `insertBefore` moves to keep pinned workspaces at the top and archived
 * workspaces at the bottom of `currentOrder`, without disturbing the relative order of normal workspaces.
 */
export function computeWorkspaceReconcileMoves({ currentOrder = [], pinnedIds = [], archivedIds = [] }) {
  const sim = Array.isArray(currentOrder) ? currentOrder.filter((id) => typeof id === "string" && id.trim()) : [];
  if (sim.length <= 1) return [];
  const simSet = new Set(sim);

  const desiredTop = [];
  const topSeen = new Set();
  for (const rawId of Array.isArray(pinnedIds) ? pinnedIds : []) {
    const id = typeof rawId === "string" ? rawId.trim() : "";
    if (!id || topSeen.has(id) || !simSet.has(id)) continue;
    topSeen.add(id);
    desiredTop.push(id);
  }

  const desiredBottom = [];
  const bottomSeen = new Set();
  for (const rawId of Array.isArray(archivedIds) ? archivedIds : []) {
    const id = typeof rawId === "string" ? rawId.trim() : "";
    if (!id || topSeen.has(id) || bottomSeen.has(id) || !simSet.has(id)) continue;
    bottomSeen.add(id);
    desiredBottom.push(id);
  }

  if (desiredTop.length === 0 && desiredBottom.length === 0) return [];

  const moves = [];
  for (let i = 0; i < desiredTop.length; i += 1) {
    const id = desiredTop[i];
    if (sim[i] === id) continue;
    const beforeId = sim[i];
    if (beforeId === id) continue;
    const without = sim.filter((x) => x !== id);
    const at = beforeId === undefined ? without.length : without.indexOf(beforeId);
    if (at < 0) continue;
    const next = [...without.slice(0, at), id, ...without.slice(at)];
    sim.splice(0, sim.length, ...next);
    moves.push({ id, beforeId });
  }

  const bottomStart = sim.length - desiredBottom.length;
  for (let j = desiredBottom.length - 1; j >= 0; j -= 1) {
    const id = desiredBottom[j];
    const targetIdx = bottomStart + j;
    if (sim[targetIdx] === id) continue;
    const beforeId = j === desiredBottom.length - 1 ? undefined : desiredBottom[j + 1];
    if (beforeId === id) continue;
    const without = sim.filter((x) => x !== id);
    const at = beforeId === undefined ? without.length : without.indexOf(beforeId);
    if (at < 0) continue;
    const next = [...without.slice(0, at), id, ...without.slice(at)];
    sim.splice(0, sim.length, ...next);
    moves.push({ id, beforeId });
  }
  return moves;
}

async function applyWorkspacePinAction({
  workspaceRegistry,
  targetId,
  action = "toggle",
  storeFile = DEFAULT_PINNED_WORKSPACES_FILE,
}) {
  const listFn = typeof workspaceRegistry?.list === "function" ? () => workspaceRegistry.list() : null;
  const workspaces = listFn ? listFn() : [];
  const currentOrder = Array.isArray(workspaces)
    ? workspaces.map((w) => String(w?.id ?? w?.workspaceId ?? "").trim()).filter(Boolean)
    : [];
  const savedState = readWorkspacePinState(storeFile);

  if (action === "reconcile") {
    const validPinned = currentOrder.length > 0
      ? savedState.pinnedIds.filter((id) => currentOrder.includes(id))
      : savedState.pinnedIds;
    const validPinnedSet = new Set(validPinned);
    const validArchived = currentOrder.length > 0
      ? savedState.archivedIds.filter((id) => currentOrder.includes(id) && !validPinnedSet.has(id))
      : savedState.archivedIds.filter((id) => !validPinnedSet.has(id));
    const moves = computeWorkspaceReconcileMoves({
      currentOrder,
      pinnedIds: validPinned,
      archivedIds: validArchived,
    });
    if (typeof workspaceRegistry?.insertBefore === "function") {
      for (const m of moves) {
        await workspaceRegistry.insertBefore(m.id, m.beforeId);
      }
    }
    if (validPinned.length !== savedState.pinnedIds.length || validArchived.length !== savedState.archivedIds.length) {
      writeWorkspacePinState({ pinnedIds: validPinned, archivedIds: validArchived }, storeFile);
    }
    return {
      ok: true,
      pinnedIds: validPinned,
      archivedIds: validArchived,
      moved: moves.length,
      moves,
      appliedOnHost: typeof workspaceRegistry?.insertBefore === "function",
    };
  }

  const plan = computeWorkspacePinOperation({
    currentOrder,
    pinnedIds: savedState.pinnedIds,
    archivedIds: savedState.archivedIds,
    targetId,
    action,
  });
  if (!plan.ok) {
    return {
      ok: false,
      error: plan.error,
      pinnedIds: plan.pinnedIds,
      archivedIds: plan.archivedIds,
      pinned: plan.pinned,
      archived: plan.archived,
      moved: 0,
    };
  }

  if (typeof workspaceRegistry?.insertBefore === "function") {
    for (const m of plan.moves) {
      await workspaceRegistry.insertBefore(m.id, m.beforeId);
    }
  }
  const persisted = writeWorkspacePinState(
    { pinnedIds: plan.pinnedIds, archivedIds: plan.archivedIds },
    storeFile,
  );
  const wsEntity = Array.isArray(workspaces)
    ? workspaces.find((w) => String(w?.id ?? w?.workspaceId ?? "") === targetId)
    : null;
  const title = String(wsEntity?.title || "").trim() || (wsEntity?.path ? basenameOfPath(wsEntity.path) : "");
  return {
    ok: true,
    pinnedIds: persisted.pinnedIds,
    archivedIds: persisted.archivedIds,
    pinned: plan.pinned,
    archived: plan.archived,
    moved: plan.moves.length,
    moves: plan.moves,
    title,
    appliedOnHost: typeof workspaceRegistry?.insertBefore === "function",
  };
}

function basenameOfPath(p) {
  const s = String(p || "").replace(/[\\/]+$/, "");
  const idx = Math.max(s.lastIndexOf("/"), s.lastIndexOf("\\"));
  return idx >= 0 ? s.slice(idx + 1) : s;
}

export async function handleWorkspacePinsRequest(
  req,
  res,
  {
    workspaceRegistry = null,
    storeFile = DEFAULT_PINNED_WORKSPACES_FILE,
  } = {},
) {
  const json = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  if (!isAllowedOrigin(req)) {
    return json(403, { ok: false, error: "拒绝跨站调用" });
  }
  const method = (req.method || "GET").toUpperCase();
  if (method === "GET") {
    const saved = readWorkspacePinState(storeFile);
    const list = typeof workspaceRegistry?.list === "function" ? workspaceRegistry.list() : null;
    const validIds = Array.isArray(list) && list.length > 0
      ? new Set(list.map((w) => String(w?.id ?? w?.workspaceId ?? "").trim()).filter(Boolean))
      : null;
    const validPinned = validIds ? saved.pinnedIds.filter((id) => validIds.has(id)) : saved.pinnedIds;
    const validArchived = validIds ? saved.archivedIds.filter((id) => validIds.has(id)) : saved.archivedIds;
    return json(200, { ok: true, pinnedIds: validPinned, archivedIds: validArchived });
  }
  if (method !== "POST") {
    return json(405, { ok: false, error: "仅支持 GET / POST 请求" });
  }
  let parsed = {};
  try {
    parsed = await readBoundedJsonBody(req, 32 * 1024);
  } catch (err) {
    return json(err?.status || 400, { ok: false, error: err instanceof Error ? err.message : "读取请求失败" });
  }

  const action = typeof parsed.action === "string" && parsed.action.trim() ? parsed.action.trim().toLowerCase() : "toggle";
  const workspaceId = typeof parsed.workspaceId === "string" ? parsed.workspaceId.trim() : "";
  if (action !== "reconcile" && !workspaceId) {
    return json(400, { ok: false, error: "缺少 workspaceId 参数" });
  }

  try {
    const result = await applyWorkspacePinAction({
      workspaceRegistry,
      targetId: workspaceId,
      action,
      storeFile,
    });
    if (!result.ok) {
      return json(404, result);
    }
    writePluginLog("workspace pin updated", {
      action,
      workspaceId: workspaceId || "(reconcile)",
      pinned: result.pinned,
      archived: result.archived,
      moved: result.moved,
      totalPinned: result.pinnedIds.length,
      totalArchived: (result.archivedIds || []).length,
    });
    return json(200, result);
  } catch (err) {
    return json(500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
}

const DEFAULT_AUTO_PINNED_SESSIONS_FILE = join(homedir(), ".dsh", "storages", "auto-pinned-sessions.json");
const QUESTION_TOOL_RE = /^(?:ask_user_question|ask_question|request_user_input|exit_plan_mode|user_question)$/i;
const CANCELLED_TURN_REASONS = new Set(["cancelled", "canceled", "aborted", "interrupted", "user_cancelled", "user_aborted"]);
const VIEW_DISMISSABLE_REASONS = new Set(["turn_end", "error"]);
let autoPinWriteSeq = 0;

export function readAutoPinnedSessionsState(storeFile = DEFAULT_AUTO_PINNED_SESSIONS_FILE, defaultEnabled = true) {
  try {
    if (!existsSync(storeFile)) {
      return { enabled: Boolean(defaultEnabled), entries: {} };
    }
    const raw = JSON.parse(readFileSync(storeFile, "utf8"));
    const enabled = typeof raw?.enabled === "boolean" ? raw.enabled : Boolean(defaultEnabled);
    const entries = {};
    if (raw?.entries && typeof raw.entries === "object" && !Array.isArray(raw.entries)) {
      for (const [sid, meta] of Object.entries(raw.entries)) {
        const cleanSid = String(sid || "").trim();
        if (!cleanSid || !meta || typeof meta !== "object") continue;
        entries[cleanSid] = {
          autoPinned: Boolean(meta.autoPinned),
          reason: String(meta.reason || "turn_end"),
          pinnedAt: String(meta.pinnedAt || ""),
          updatedAt: String(meta.updatedAt || meta.pinnedAt || ""),
        };
      }
    }
    return { enabled, entries };
  } catch {
    return { enabled: Boolean(defaultEnabled), entries: {} };
  }
}

export function writeAutoPinnedSessionsState(state, storeFile = DEFAULT_AUTO_PINNED_SESSIONS_FILE) {
  const cleanEntries = {};
  for (const [sid, meta] of Object.entries(state?.entries || {})) {
    const cleanSid = String(sid || "").trim();
    if (!cleanSid || !meta || typeof meta !== "object") continue;
    cleanEntries[cleanSid] = {
      autoPinned: Boolean(meta.autoPinned),
      reason: String(meta.reason || "turn_end"),
      pinnedAt: String(meta.pinnedAt || ""),
      updatedAt: String(meta.updatedAt || new Date().toISOString()),
    };
  }
  const payload = {
    version: 1,
    enabled: state?.enabled !== false,
    entries: cleanEntries,
    updatedAt: new Date().toISOString(),
  };
  mkdirSync(dirname(storeFile), { recursive: true });
  const tmpFile = `${storeFile}.tmp.${process.pid}.${Date.now()}.${++autoPinWriteSeq}`;
  writeFileSync(tmpFile, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  renameSync(tmpFile, storeFile);
  return { enabled: payload.enabled, entries: cleanEntries };
}

function readRegistryIdSet(registry, propName) {
  try {
    const raw = registry?.[propName];
    if (!raw) return new Set();
    if (raw instanceof Set) return new Set([...raw].map((x) => String(x || "").trim()).filter(Boolean));
    if (Array.isArray(raw)) return new Set(raw.map((x) => String(x || "").trim()).filter(Boolean));
    if (typeof raw[Symbol.iterator] === "function") {
      return new Set([...raw].map((x) => String(x || "").trim()).filter(Boolean));
    }
  } catch {}
  return new Set();
}

function isSessionEligibleForAutoPin(registry, sessionId) {
  const sid = String(sessionId || "").trim();
  if (!sid || sid.startsWith("dsh-title-")) return false;
  if (!registry) return false;
  const archived = readRegistryIdSet(registry, "archivedSessionIds");
  if (archived.has(sid)) return false;
  try {
    const list = typeof registry.list === "function" ? registry.list() : null;
    if (Array.isArray(list) && list.length > 0) {
      const knownInWorkspace = list.some((w) => Array.isArray(w?.sessionIds) && w.sessionIds.includes(sid));
      if (!knownInWorkspace) return false;
    }
  } catch {}
  return true;
}

/**
 * 会话待回自动置顶控制器：
 * - AI 回完（turn/end）或卡审批/提问卡时，调用官方 workspaceRegistry.pinSession 将对话顶到最上方；
 * - 用户发送回复（user/message / turn/start）后，立刻调用 unpinSession 自动撤销置顶并退回原位；
 * - 严格区分用户手动置顶（autoPinned=false）与提醒自动置顶（autoPinned=true），绝不误撤手动置顶。
 */
export function createSessionAutoPinController({
  getWorkspaceRegistry,
  storeFile = DEFAULT_AUTO_PINNED_SESSIONS_FILE,
  defaultEnabled = true,
  onChange = null,
} = {}) {
  let state = readAutoPinnedSessionsState(storeFile, defaultEnabled);
  let queue = Promise.resolve();
  const inFlightSidCounts = new Map();

  const retainSid = (sid) => {
    if (!sid) return;
    inFlightSidCounts.set(sid, (inFlightSidCounts.get(sid) || 0) + 1);
  };
  const releaseSid = (sid) => {
    if (!sid) return;
    const next = (inFlightSidCounts.get(sid) || 0) - 1;
    if (next <= 0) inFlightSidCounts.delete(sid);
    else inFlightSidCounts.set(sid, next);
  };
  const hasRegistryPinnedSet = (registry) =>
    Boolean(registry && "pinnedSessionIds" in registry && registry.pinnedSessionIds != null);

  const enqueue = (fn, sid = "") => {
    retainSid(sid);
    const task = queue.then(fn, fn).finally(() => {
      releaseSid(sid);
    });
    queue = task.catch(() => {});
    return task;
  };

  const persistAndNotify = () => {
    try {
      state = writeAutoPinnedSessionsState(state, storeFile);
    } catch {}
    if (typeof onChange === "function") {
      try {
        onChange(getSnapshot());
      } catch {}
    }
  };

  const reconcileWithRegistry = () => {
    const registry = typeof getWorkspaceRegistry === "function" ? getWorkspaceRegistry() : null;
    if (!registry) return false;
    const hasPinnedProp = hasRegistryPinnedSet(registry);
    const pinnedNow = hasPinnedProp ? readRegistryIdSet(registry, "pinnedSessionIds") : new Set();
    const archivedNow = readRegistryIdSet(registry, "archivedSessionIds");
    let changed = false;
    for (const [sid, meta] of Object.entries(state.entries)) {
      if (inFlightSidCounts.has(sid)) continue;
      if (archivedNow.has(sid)) {
        delete state.entries[sid];
        changed = true;
        continue;
      }
      // 若用户手动点击图钉取消了本由提醒机制自动置顶的会话，尊重用户意愿并清理状态，绝不反复顶回
      if (meta.autoPinned && hasPinnedProp && !pinnedNow.has(sid)) {
        delete state.entries[sid];
        changed = true;
      }
    }
    if (changed) persistAndNotify();
    return changed;
  };

  const getSnapshot = () => {
    const items = {};
    for (const [sid, meta] of Object.entries(state.entries)) {
      items[sid] = { ...meta };
    }
    return {
      enabled: state.enabled,
      count: Object.keys(items).length,
      items,
    };
  };

  const markNeedsAttention = (sessionId, reason = "turn_end") => {
    const sid = String(sessionId || "").trim();
    if (!sid) return Promise.resolve({ ok: false, skipped: "empty" });
    return enqueue(async () => {
      if (!state.enabled) return { ok: false, skipped: "disabled" };
      const registry = typeof getWorkspaceRegistry === "function" ? getWorkspaceRegistry() : null;
      if (!registry || typeof registry.pinSession !== "function") {
        return { ok: false, skipped: "no_registry" };
      }
      if (!isSessionEligibleForAutoPin(registry, sid)) {
        return { ok: false, skipped: "ineligible" };
      }

      const hasPinnedProp = hasRegistryPinnedSet(registry);
      const pinnedNow = hasPinnedProp ? readRegistryIdSet(registry, "pinnedSessionIds") : new Set();
      const prev = state.entries[sid] || null;
      const nowIso = new Date().toISOString();

      // 若对话原本就已被用户手动置顶（不在我们的自动置顶清单中），只点亮「待回」角标，绝不篡改手动置顶归属权
      if (pinnedNow.has(sid) && (!prev || prev.autoPinned === false)) {
        state.entries[sid] = {
          autoPinned: false,
          reason: String(reason || "turn_end"),
          pinnedAt: prev?.pinnedAt || nowIso,
          updatedAt: nowIso,
        };
        persistAndNotify();
        writePluginLog("auto-pin marked existing manual pin", { sessionId: sid, reason });
        return { ok: true, sessionId: sid, autoPinned: false, reason };
      }

      try {
        await registry.pinSession(sid);
      } catch (err) {
        writePluginLog("auto-pin pinSession skipped", {
          sessionId: sid,
          reason,
          error: err instanceof Error ? err.message : String(err),
        });
        return { ok: false, skipped: "pin_failed" };
      }

      state.entries[sid] = {
        autoPinned: true,
        reason: String(reason || "turn_end"),
        pinnedAt: prev?.pinnedAt || nowIso,
        updatedAt: nowIso,
      };
      persistAndNotify();
      writePluginLog("auto-pin elevated session to top", { sessionId: sid, reason });
      return { ok: true, sessionId: sid, autoPinned: true, reason };
    }, sid);
  };

  const clearAttention = (sessionId, { onlyIfReason = "", onlyIfReasons = null } = {}) => {
    const sid = String(sessionId || "").trim();
    if (!sid) return Promise.resolve({ ok: false, skipped: "empty" });
    return enqueue(async () => {
      const prev = state.entries[sid];
      if (!prev) return { ok: false, skipped: "not_tracked" };
      if (onlyIfReason && prev.reason !== onlyIfReason) {
        return { ok: false, skipped: "reason_mismatch" };
      }
      if (onlyIfReasons) {
        const allowed = onlyIfReasons instanceof Set ? onlyIfReasons : new Set(onlyIfReasons);
        if (!allowed.has(prev.reason)) {
          return { ok: false, skipped: "reason_mismatch" };
        }
      }

      delete state.entries[sid];
      persistAndNotify();

      let unpinned = false;
      const registry = typeof getWorkspaceRegistry === "function" ? getWorkspaceRegistry() : null;
      if (prev.autoPinned && registry && typeof registry.unpinSession === "function") {
        const hasPinnedProp = hasRegistryPinnedSet(registry);
        const pinnedNow = hasPinnedProp ? readRegistryIdSet(registry, "pinnedSessionIds") : new Set();
        if (!hasPinnedProp || pinnedNow.has(sid)) {
          try {
            await registry.unpinSession(sid);
            unpinned = true;
          } catch (err) {
            writePluginLog("auto-pin unpinSession failed", {
              sessionId: sid,
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
      }
      writePluginLog("auto-pin cleared attention", { sessionId: sid, wasAutoPinned: prev.autoPinned, unpinned });
      return { ok: true, sessionId: sid, unpinned };
    }, sid);
  };

  /**
   * 点开查看会话后的自动缩回：
   * 仅撤销已完成回复（turn_end）或异常（error）的自动置顶，
   * 保留真正阻塞等待处理的审批（approval）与提问选卡（question），且绝不误撤用户手动置顶。
   */
  const markViewed = (sessionId) => clearAttention(sessionId, { onlyIfReasons: VIEW_DISMISSABLE_REASONS });

  const clearAllAutoPins = () =>
    enqueue(async () => {
      const registry = typeof getWorkspaceRegistry === "function" ? getWorkspaceRegistry() : null;
      const hasPinnedProp = hasRegistryPinnedSet(registry);
      const pinnedNow = hasPinnedProp ? readRegistryIdSet(registry, "pinnedSessionIds") : new Set();
      const allSids = Object.keys(state.entries);
      let unpinnedCount = 0;
      for (const sid of allSids) {
        const meta = state.entries[sid];
        delete state.entries[sid];
        if (meta?.autoPinned && registry && typeof registry.unpinSession === "function") {
          if (!hasPinnedProp || pinnedNow.has(sid)) {
            try {
              await registry.unpinSession(sid);
              unpinnedCount += 1;
            } catch {}
          }
        }
      }
      if (allSids.length > 0) persistAndNotify();
      return { ok: true, clearedCount: allSids.length, unpinnedCount };
    });

  const setEnabled = (nextEnabled) =>
    enqueue(async () => {
      state.enabled = Boolean(nextEnabled);
      persistAndNotify();
      return getSnapshot();
    });

  const attachEvents = (ctx) => {
    const disposers = [];
    let detached = false;
    if (typeof ctx?.on !== "function") return () => {};

    const offSession = ctx.on("session/event", (sessionOrId, event) => {
      if (detached || !sessionOrId || !event) return;
      const sid =
        typeof sessionOrId === "string"
          ? sessionOrId.trim()
          : String(sessionOrId?.id || sessionOrId?.sessionId || "").trim();
      if (!sid) return;

      const type = String(event.type || "");
      if (type === "user/message" || type === "message/user" || type === "turn/start") {
        void clearAttention(sid);
        return;
      }
      if (type === "tool/call") {
        const toolName = String(event?.data?.name ?? event?.data?.toolName ?? event?.name ?? "").trim();
        if (QUESTION_TOOL_RE.test(toolName)) {
          void markNeedsAttention(sid, "question");
        }
        return;
      }
      if (type === "tool/result") {
        void clearAttention(sid, { onlyIfReason: "question" });
        return;
      }
      if (type === "turn/end") {
        const reasonKind = String(event?.reason?.kind ?? event?.data?.reason?.kind ?? "completed").toLowerCase();
        if (CANCELLED_TURN_REASONS.has(reasonKind)) return;
        const pinReason = reasonKind === "error" || reasonKind === "failed" ? "error" : "turn_end";
        void markNeedsAttention(sid, pinReason);
      }
    });
    if (typeof offSession === "function") disposers.push(offSession);

    // 透明旁路监听权限审批瀑布流：弹审批卡立刻置顶，放行/拒绝结束后自动撤销
    const offApproval = ctx.on("approval/request", (request, next) => {
      if (detached) return typeof next === "function" ? next() : undefined;
      const sid = String(request?.agent?.session?.id ?? request?.sessionId ?? "").trim();
      if (sid) {
        void markNeedsAttention(sid, "approval");
      }
      const res = typeof next === "function" ? next() : undefined;
      if (sid && res && typeof res.finally === "function") {
        res.finally(() => {
          if (!detached) {
            void clearAttention(sid, { onlyIfReason: "approval" });
          }
        });
      }
      return res;
    });
    if (typeof offApproval === "function") disposers.push(offApproval);

    return () => {
      detached = true;
      for (const d of disposers) {
        try {
          d();
        } catch {}
      }
    };
  };

  return {
    markNeedsAttention,
    clearAttention,
    markViewed,
    clearAllAutoPins,
    reconcileWithRegistry,
    setEnabled,
    getSnapshot,
    attachEvents,
  };
}

export async function handleAutoPinsRequest(req, res, { controller = null } = {}) {
  const json = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  if (!isAllowedOrigin(req)) {
    return json(403, { ok: false, error: "拒绝跨站调用" });
  }
  if (!controller) {
    return json(503, { ok: false, error: "自动置顶控制器未初始化" });
  }
  const method = (req.method || "GET").toUpperCase();
  if (method === "GET") {
    controller.reconcileWithRegistry();
    return json(200, { ok: true, ...controller.getSnapshot() });
  }
  if (method !== "POST") {
    return json(405, { ok: false, error: "仅支持 GET / POST 请求" });
  }

  let parsed = {};
  try {
    parsed = await readBoundedJsonBody(req, 16 * 1024);
  } catch (err) {
    return json(err?.status || 400, { ok: false, error: err instanceof Error ? err.message : "读取请求失败" });
  }

  const action = String(parsed.action || "").trim().toLowerCase();
  const sessionId = String(parsed.sessionId || "").trim();
  try {
    if (action === "enable") {
      const snap = await controller.setEnabled(true);
      return json(200, { ok: true, ...snap });
    }
    if (action === "disable") {
      const snap = await controller.setEnabled(false);
      return json(200, { ok: true, ...snap });
    }
    if (action === "toggle") {
      const cur = controller.getSnapshot();
      const snap = await controller.setEnabled(!cur.enabled);
      return json(200, { ok: true, ...snap });
    }
    if (action === "clear") {
      const cleared = await controller.clearAllAutoPins();
      return json(200, { ok: true, ...cleared, ...controller.getSnapshot() });
    }
    if (action === "dismiss" && sessionId) {
      await controller.clearAttention(sessionId);
      return json(200, { ok: true, ...controller.getSnapshot() });
    }
    if (action === "viewed" && sessionId) {
      const result = await controller.markViewed(sessionId);
      return json(200, { ok: true, result, ...controller.getSnapshot() });
    }
    return json(400, { ok: false, error: `不支持的 action：${action || "(空)"}` });
  } catch (err) {
    return json(500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
}

export async function handleComposerDiagRequest(
  req,
  res,
  { logFile = join(homedir(), ".dsh", "logs", "composer-blackbox.ndjson") } = {},
) {
  const json = (status, body) => {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(body));
  };
  if (!isAllowedOrigin(req)) {
    return json(403, { ok: false, error: "拒绝跨站调用" });
  }
  const method = (req.method || "GET").toUpperCase();
  if (method === "GET") {
    try {
      const lines = existsSync(logFile)
        ? readFileSync(logFile, "utf8")
            .split("\n")
            .filter(Boolean)
            .slice(-20)
            .map((line) => {
              try {
                return JSON.parse(line);
              } catch {
                return { raw: line };
              }
            })
        : [];
      return json(200, { ok: true, logFile, count: lines.length, entries: lines });
    } catch (err) {
      return json(500, { ok: false, error: String(err) });
    }
  }
  if (method !== "POST") {
    return json(405, { ok: false, error: "仅支持 GET/POST 请求" });
  }
  try {
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.length;
      if (total > 65536) {
        return json(413, { ok: false, error: "上报数据过大" });
      }
      chunks.push(buf);
    }
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    let payload = {};
    if (raw) {
      try {
        payload = JSON.parse(raw);
      } catch {
        payload = { raw };
      }
    }
    mkdirSync(dirname(logFile), { recursive: true });
    const record = {
      ts: new Date().toISOString(),
      ...payload,
    };
    appendFileSync(logFile, `${JSON.stringify(record)}\n`, "utf8");
    return json(200, { ok: true, logFile });
  } catch (err) {
    return json(500, { ok: false, error: String(err) });
  }
}

export function checkDshConnectionRejection(connection, req) {
  if (!connection) return 401;
  if (typeof connection.requestRejection === "function") {
    return connection.requestRejection(req);
  }
  if (typeof connection.admit === "function") {
    const admission = connection.admit(req);
    return admission && "rejection" in admission ? admission.rejection : undefined;
  }
  return 401;
}

export function guardDshRouteHandler(connection, handler) {
  return (req, res, peer) => {
    const preAdmitted = Boolean(peer && typeof peer === "object" && !peer.signal?.aborted);
    if (!preAdmitted) {
      const rejection = checkDshConnectionRejection(connection, req);
      if (rejection !== undefined) {
        res.writeHead(rejection, {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "no-store",
        });
        res.end(rejection === 401 ? "unauthorized" : "forbidden");
        return;
      }
    }
    return handler(req, res, peer);
  };
}

function hasDshConnectionGate(connection) {
  return Boolean(
    connection &&
      (typeof connection.requestRejection === "function" || typeof connection.admit === "function"),
  );
}

function mountFinderRoutes(scope, webServer, connection, liveMonitor, getWorkspaceRegistry, autoPinCtrl) {
  if (!webServer || typeof webServer.register !== "function") return false;
  if (!hasDshConnectionGate(connection)) {
    writePluginLog("webServer routes skipped: connection admission service unavailable");
    return false;
  }
  if (globalThis.__DSH_FINDER_ROUTES_MOUNTED__) return true;
  globalThis.__DSH_FINDER_ROUTES_MOUNTED__ = true;
  const routes = [
    { kind: "exact", path: "/plugins/finder-reveal/open", handler: guardDshRouteHandler(connection, (req, res) => void handleOpenRequest(req, res)) },
    { kind: "exact", path: "/plugins/finder-reveal/view", handler: guardDshRouteHandler(connection, (req, res) => handleViewRequest(req, res)) },
    { kind: "exact", path: "/plugins/finder-reveal/watch", handler: guardDshRouteHandler(connection, (req, res) => handleWatchRequest(req, res)) },
    { kind: "exact", path: "/plugins/finder-reveal/mesh-inspect", handler: guardDshRouteHandler(connection, (req, res) => handleMeshInspectRequest(req, res)) },
    { kind: "exact", path: "/plugins/finder-reveal/zip", handler: guardDshRouteHandler(connection, (req, res) => void handleZipRequest(req, res)) },
    { kind: "exact", path: "/plugins/finder-reveal/diag/composer", handler: guardDshRouteHandler(connection, (req, res) => void handleComposerDiagRequest(req, res)) },
    {
      kind: "exact",
      path: "/plugins/finder-reveal/workspace-pins",
      handler: guardDshRouteHandler(connection, (req, res) =>
        void handleWorkspacePinsRequest(req, res, {
          workspaceRegistry: typeof getWorkspaceRegistry === "function" ? getWorkspaceRegistry() : null,
        }),
      ),
    },
    ...(autoPinCtrl
      ? [
          {
            kind: "exact",
            path: "/plugins/finder-reveal/auto-pins",
            handler: guardDshRouteHandler(connection, (req, res) =>
              void handleAutoPinsRequest(req, res, { controller: autoPinCtrl }),
            ),
          },
        ]
      : []),
    ...(liveMonitor
      ? [
          { kind: "exact", path: "/plugins/finder-reveal/live", handler: guardDshRouteHandler(connection, (req, res) => void Promise.resolve(liveMonitor.handleSnapshotRequest(req, res)).catch(() => {})) },
          { kind: "exact", path: "/plugins/finder-reveal/live/stream", handler: guardDshRouteHandler(connection, (req, res) => void Promise.resolve(liveMonitor.handleStreamRequest(req, res)).catch(() => {})) },
        ]
      : []),
  ];
  const registerAll = () => {
    const disposers = routes.map((route) => webServer.register(route));
    return () => {
      globalThis.__DSH_FINDER_ROUTES_MOUNTED__ = false;
      for (const d of disposers) {
        try {
          if (typeof d === "function") d();
          else d?.dispose?.();
        } catch {}
      }
    };
  };
  if (typeof scope?.effect === "function") {
    scope.effect(registerAll);
  } else {
    registerAll();
  }
  writePluginLog("webServer exact routes registered with DSH connection admission gate", { paths: routes.map((r) => r.path) });
  return true;
}

export async function forwardCompactCommand(commandsSvc, invocation) {
  const rawInput = String(invocation?.rawInput ?? invocation?.input ?? "").trim();
  const candidates = ["acompact", "acp"];

  const findCommand = (cmdName) => {
    try {
      const direct = commandsSvc?.get?.(cmdName);
      if (direct && typeof direct.handler === "function") return direct;
    } catch {}
    try {
      const list = typeof commandsSvc?.list === "function" ? commandsSvc.list() : [];
      if (Array.isArray(list)) {
        const hit = list.find((c) => c && c.name === cmdName && typeof c.handler === "function");
        if (hit) return hit;
      }
    } catch {}
    return null;
  };

  for (const targetName of candidates) {
    const cmd = findCommand(targetName);
    if (cmd) {
      return await cmd.handler({
        ...invocation,
        name: targetName,
        rawInput,
        input: rawInput,
      });
    }
  }

  if (typeof commandsSvc?.execute === "function") {
    for (const targetName of candidates) {
      const line = rawInput ? `/${targetName} ${rawInput}` : `/${targetName}`;
      try {
        const res = await commandsSvc.execute({
          ...invocation,
          name: targetName,
          line,
          rawInput,
        });
        if (res && res.kind !== "error") return res;
      } catch {}
    }
  }

  return {
    kind: "error",
    text: "当前会话未检测到可用的压缩引擎（/acompact 或 /acp），请确认 dsh-agy-link 或 billion-context 已启用。",
  };
}

export function apply(ctx, config = {}) {
  if (config?.enabled === false) return;
  writePluginLog("apply started", {
    hasWebServer: Boolean(safeCtxGet(ctx, "webServer")),
    hasConnection: Boolean(safeCtxGet(ctx, "connection")),
    hasSessionTitle: Boolean(safeCtxGet(ctx, "sessionTitle")),
    hasCommands: Boolean(safeCtxGet(ctx, "commands")),
  });

  const liveMonitor = createDshLiveMonitor(ctx);
  if (typeof ctx?.effect === "function") {
    ctx.effect(() => () => liveMonitor.dispose());
  }
  registerFinderRevealDshGoNative(ctx, { liveMonitor, config });

  const getWorkspaceRegistry = () => safeCtxGet(ctx, "workspaceRegistry");
  const autoPinCtrl = createSessionAutoPinController({
    getWorkspaceRegistry,
    defaultEnabled: config?.autoPinOnReply !== false,
  });
  const detachAutoPinEvents = autoPinCtrl.attachEvents(ctx);
  if (typeof ctx?.effect === "function") {
    ctx.effect(() => () => detachAutoPinEvents());
  }

  let routesMounted = false;
  const directWs = safeCtxGet(ctx, "webServer");
  const directConn = safeCtxGet(ctx, "connection");
  if (directWs && directConn) {
    routesMounted = mountFinderRoutes(ctx, directWs, directConn, liveMonitor, getWorkspaceRegistry, autoPinCtrl);
  }
  if (!routesMounted && typeof ctx?.inject === "function") {
    ctx.inject(["webServer", "connection"], (sub) => {
      if (routesMounted) return;
      const ws = safeCtxGet(sub, "webServer");
      const conn = safeCtxGet(sub, "connection");
      if (ws && conn) {
        routesMounted = mountFinderRoutes(
          sub,
          ws,
          conn,
          liveMonitor,
          () => safeCtxGet(sub, "workspaceRegistry") || getWorkspaceRegistry(),
          autoPinCtrl,
        );
      }
    });
  }

  // Auto-summarize thread topic title (Codex / Claude Code style) on turn 1 (and refine on turn 2 if turn 1 was a greeting).
  if (config?.autoTitle !== false && typeof ctx.on === "function") {
    const sessionState = new Map();
    const offEvent = ctx.on("session/event", (sessionOrId, event) => {
      if (!sessionOrId || !event || event.type !== "turn/end") return;
      if (event.reason?.kind === "error" || event.data?.reason?.kind === "error") return;
      const session =
        typeof sessionOrId === "string"
          ? ctx.get?.("sessions")?.get?.(sessionOrId) ?? null
          : sessionOrId;
      if (!session) return;
      const sid = String(session.id || session.sessionId || (typeof sessionOrId === "string" ? sessionOrId : ""));
      if (!sid) return;

      const titles = ctx.get?.("sessionTitle");
      if (!titles || typeof titles.rename !== "function") return;

      const st = sessionState.get(sid) || { titledAtTurn: 0, inFlight: false };
      if (st.inFlight) return;
      if (!sessionState.has(sid) && sessionState.size >= 500) {
        const oldestKey = sessionState.keys().next().value;
        if (oldestKey !== undefined) sessionState.delete(oldestKey);
      }

      const snippet = extractSessionDialogSnippet(session);
      if (!snippet.userText && !snippet.assistantText) return;
      const turn = Math.max(1, snippet.turnCount);

      const shouldRun =
        (st.titledAtTurn === 0 && turn >= 1) ||
        (st.titledAtTurn === 1 && snippet.firstUserIsGreeting && turn >= 2);
      if (!shouldRun) return;

      st.inFlight = true;
      sessionState.set(sid, st);
      const llm = safeCtxGet(ctx, "llm");
      void generateThreadTopicTitle({
        llm,
        userText: snippet.userText,
        assistantText: snippet.assistantText,
        provider: config?.titleProvider,
        model: config?.titleModel,
        onLog: (msg, detail) => writePluginLog(`auto-title ${msg}`, detail),
      })
        .then((topic) => {
          if (topic && topic.length >= 3) {
            try {
              titles.rename(session, topic);
              st.titledAtTurn = turn;
              writePluginLog("auto-title renamed session", {
                sessionId: sid,
                turn,
                provider: config?.titleProvider || "auto",
                model: config?.titleModel || "auto",
                title: topic,
              });
            } catch {}
          }
        })
        .finally(() => {
          st.inFlight = false;
          sessionState.set(sid, st);
        });
    });
    if (typeof offEvent === "function" && typeof ctx.effect === "function") {
      ctx.effect(() => offEvent);
    }
  }

  // Register /title command (works on both Desktop and DSH Go mobile).
  const commandsSvc = safeCtxGet(ctx, "commands");
  if (commandsSvc && typeof commandsSvc.register === "function") {
    try {
      const disposeCmd = commandsSvc.register({
        name: "title",
        description: "自动提炼本会话中心思想作为标题（或 /title 自定义标题）",
        input: { hint: "[留空自动提炼 | 自定义标题]" },
        handler: async (invocation) => {
          const ok = (text) => ({ kind: "success", text });
          const fail = (text) => ({ kind: "error", text });
          const session =
            invocation?.session ??
            invocation?.agent?.session ??
            (invocation?.sessionId ? ctx.get?.("sessions")?.get?.(invocation.sessionId) : null);
          const titles = ctx.get?.("sessionTitle");
          if (!session || !titles || typeof titles.rename !== "function") {
            return fail("当前环境暂不支持修改会话标题。");
          }
          const custom = cleanGeneratedTitle(String(invocation?.rawInput ?? invocation?.input ?? ""));
          if (custom.length >= 2) {
            titles.rename(session, custom);
            return ok(`已将本会话标题修改为：**${custom}**`);
          }
          const snippet = extractSessionDialogSnippet(session);
          const llm = safeCtxGet(ctx, "llm");
          const topic = await generateThreadTopicTitle({
            llm,
            userText: snippet.userText,
            assistantText: snippet.assistantText,
            provider: config?.titleProvider,
            model: config?.titleModel,
          });
          if (!topic) return fail("暂未提取到足够的对话内容，无法生成标题。");
          titles.rename(session, topic);
          return ok(`已根据本线程中心思想更新标题为：**${topic}**`);
        },
      });
      if (typeof ctx.effect === "function") {
        ctx.effect(() => () => {
          if (typeof disposeCmd === "function") disposeCmd();
          else disposeCmd?.dispose?.();
        });
      }
    } catch {}

    // Register /pin command for one-click pinning of the current project workspace (Desktop + Mobile DSH Go).
    try {
      const disposePinCmd = commandsSvc.register({
        name: "pin",
        description: "一键置顶或取消置顶当前项目工作区（支持 /pin top | unpin | list）",
        input: { hint: "[留空切换置顶 | top 移到最顶 | unpin 取消置顶 | list 查看置顶清单]" },
        handler: async (invocation) => {
          const ok = (text) => ({ kind: "success", text });
          const fail = (text) => ({ kind: "error", text });
          const registry = safeCtxGet(ctx, "workspaceRegistry");
          if (!registry || typeof registry.list !== "function") {
            return fail("当前环境暂未挂载工作区服务，无法执行项目置顶。");
          }
          const subCmd = String(invocation?.rawInput ?? invocation?.input ?? "").trim().toLowerCase();
          const allWorkspaces = registry.list() || [];
          if (subCmd === "list" || subCmd === "ls") {
            const pinnedIds = readPinnedWorkspaceIds();
            const items = pinnedIds
              .map((id) => allWorkspaces.find((w) => String(w?.id ?? w?.workspaceId ?? "") === id))
              .filter(Boolean);
            if (items.length === 0) {
              return ok("当前还没有置顶任何项目。可在左侧项目行悬停点击图钉按钮，或在项目会话中输入 `/pin` 一键置顶。");
            }
            const lines = items.map((w, idx) => `${idx + 1}. **${w.title || basenameOfPath(w.path)}**（\`${w.path}\`）`);
            return ok(`### 已置顶项目（共 ${items.length} 个）\n${lines.join("\n")}`);
          }

          const session =
            invocation?.session ??
            invocation?.agent?.session ??
            (invocation?.sessionId ? ctx.get?.("sessions")?.get?.(invocation.sessionId) : null);
          const sid = String(session?.id ?? session?.sessionId ?? invocation?.sessionId ?? "").trim();
          const cwd = String(session?.cwd ?? invocation?.cwd ?? "").trim();

          let targetWs = null;
          if (sid) {
            targetWs = allWorkspaces.find((w) => Array.isArray(w?.sessionIds) && w.sessionIds.includes(sid)) || null;
          }
          if (!targetWs && cwd) {
            targetWs = allWorkspaces.find((w) => String(w?.path || "").trim() === cwd) || null;
          }
          if (!targetWs) {
            return fail("未能识别当前会话所属的项目工作区，请直接在左侧项目列表悬停点击图钉按钮操作。");
          }
          const targetId = String(targetWs.id ?? targetWs.workspaceId ?? "");
          const action =
            subCmd === "top" || subCmd === "up"
              ? "move-top"
              : subCmd === "unpin" || subCmd === "off" || subCmd === "cancel"
                ? "unpin"
                : subCmd === "on" || subCmd === "pin"
                  ? "pin"
                  : "toggle";
          const res = await applyWorkspacePinAction({ workspaceRegistry: registry, targetId, action });
          if (!res.ok) return fail(`项目置顶操作失败：${res.error || "未知错误"}`);
          const label = res.title || targetWs.title || basenameOfPath(targetWs.path) || targetId;
          if (action === "move-top") return ok(`已将置顶项目 **${label}** 移到最顶（第 1 位）。`);
          return ok(
            res.pinned
              ? `已置顶项目 **${label}**（当前已固定在左侧项目列表顶部，重启不丢）。`
              : `已取消置顶项目 **${label}**。`,
          );
        },
      });
      if (typeof ctx.effect === "function") {
        ctx.effect(() => () => {
          if (typeof disposePinCmd === "function") disposePinCmd();
          else disposePinCmd?.dispose?.();
        });
      }
    } catch {}

    // Register /autopin command to inspect/toggle/clear auto-pin-on-reply reminders.
    try {
      const disposeAutoPinCmd = commandsSvc.register({
        name: "autopin",
        description: "管理“AI回完/审批自动置顶，看过或回复即自动缩回”提醒（支持 /autopin on | off | clear | viewed）",
        input: { hint: "[留空查看状态 | on 开启 | off 关闭 | clear 一键撤销全部自动置顶 | viewed <sid> 标记已看缩回]" },
        handler: async (invocation) => {
          const ok = (text) => ({ kind: "success", text });
          const rawArg = String(invocation?.rawInput ?? invocation?.input ?? "").trim();
          const parts = rawArg ? rawArg.split(/\s+/) : [];
          const subCmd = (parts[0] || "").toLowerCase();
          if (subCmd === "on" || subCmd === "enable") {
            await autoPinCtrl.setEnabled(true);
            return ok("已开启 **待回自动置顶**：AI 回答完毕或等待审批时会自动置顶到最上方；已完成回复点开看过即自动缩回，审批/待选处理后缩回。");
          }
          if (subCmd === "off" || subCmd === "disable") {
            await autoPinCtrl.setEnabled(false);
            return ok("已关闭 **待回自动置顶**（不会影响已手动置顶的对话；输入 `/autopin on` 可随时恢复）。");
          }
          if (subCmd === "clear" || subCmd === "reset") {
            const res = await autoPinCtrl.clearAllAutoPins();
            return ok(`已清空全部自动待回提醒（共撤销 ${res.unpinnedCount} 条自动置顶，你手动置顶的对话均保持不动）。`);
          }
          if (subCmd === "viewed" || subCmd === "seen" || subCmd === "read") {
            const targetSid = String(parts[1] || invocation?.session?.id || invocation?.sessionId || "").trim();
            if (!targetSid) return ok(JSON.stringify({ ok: false, skipped: "empty" }));
            const res = await autoPinCtrl.markViewed(targetSid);
            return ok(JSON.stringify(res));
          }
          autoPinCtrl.reconcileWithRegistry();
          const snap = autoPinCtrl.getSnapshot();
          const sessionsSvc = safeCtxGet(ctx, "sessions");
          const entries = Object.entries(snap.items);
          const reasonMap = { turn_end: "待回", approval: "待审批", question: "待选择", error: "异常" };
          const listText =
            entries.length === 0
              ? "- 当前暂无待回复自动置顶对话"
              : entries
                  .map(([sid, meta], idx) => {
                    const sess = sessionsSvc?.get?.(sid);
                    const title = sess?.displayTitle || sess?.title || sess?.header?.title || sid;
                    const tag = reasonMap[meta.reason] || "待回";
                    const pinNote = meta.autoPinned ? "自动置顶" : "保留原手动置顶";
                    return `${idx + 1}. **[${tag}]** ${title}（${pinNote}）`;
                  })
                  .join("\n");
          return ok([
            `### 待回自动置顶状态：${snap.enabled ? "🟢 已开启" : "⚪ 已关闭"}`,
            listText,
            "",
            "可用指令：`/autopin on` 开启 · `/autopin off` 关闭 · `/autopin clear` 一键全部撤回",
          ].join("\n"));
        },
      });
      if (typeof ctx.effect === "function") {
        ctx.effect(() => () => {
          if (typeof disposeAutoPinCmd === "function") disposeAutoPinCmd();
          else disposeAutoPinCmd?.dispose?.();
        });
      }
    } catch {}

    // /compact 桥接已统一由 dsh-go-effort 维护，避免两插件重复抢注同一命令名。
  }
}

export default { name, inject, apply };
