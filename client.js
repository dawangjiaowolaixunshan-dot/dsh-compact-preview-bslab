window.__ModuleLoader__.load({
  id: "dsh-compact-preview-bslab",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

    const name = "dsh-compact-preview-bslab";
    const inject = ["slots"];

    const STYLE_ID = "dsh-finder-reveal-style";
    const MENU_ID = "dsh-finder-reveal-menu";
    const TOAST_ID = "dsh-finder-reveal-toast";
    const MODAL_ID = "dsh-finder-reveal-preview-modal";
    const DOCK_ID = "dsh-finder-reveal-dock";
    const RADAR_DRAWER_ID = "dsh-finder-reveal-radar-drawer";
    const RESCUE_BTN_ID = "dsh-finder-reveal-rescue-btn";
    const WS_PIN_FAB_ID = "dsh-finder-reveal-ws-pin-fab";
    const AUTO_COMPACT_KEY = "dfr_auto_compact_v1";
    const COLLAPSED_KEY = "dfr_dock_collapsed_v1";
    const WS_PIN_CACHE_KEY = "dfr_pinned_workspaces_cache_v1";
    const WS_ARCHIVE_CACHE_KEY = "dfr_archived_workspaces_cache_v1";
    const AUTO_PIN_CACHE_KEY = "dfr_auto_pin_sessions_cache_v1";

    const WEB_EXT_RE = /\.(?:html?|xhtml|svg)$/i;
    const IMAGE_EXT_RE = /\.(?:png|jpe?g|webp|gif|bmp|avif|ico)$/i;
    const VIDEO_EXT_RE = /\.(?:mp4|m4v|mov|webm|mkv)$/i;
    const AUDIO_EXT_RE = /\.(?:mp3|wav|m4a|aac|ogg|flac)$/i;
    const MODEL3D_EXT_RE = /\.(?:stl|3mf)$/i;
    const EXTERNAL_DOC_EXT_RE = /\.(?:docx?|xlsx?|xlsm|pptx?|pdf|pages|numbers|key|rtf|wps|odt|ods|odp|heic|heif|tiff?|psd|ai|eps|3dm|step|stp|obj|glb|blend|csv)$/i;
    const HAS_FILE_EXT_RE = /\/[^/]+\.[a-z0-9]{1,8}$/i;

    const CSS = `
#${MENU_ID} {
  position: fixed;
  z-index: 2147483647;
  min-width: 204px;
  max-width: 340px;
  padding: 5px;
  border-radius: 10px;
  background: var(--dsw-alias-bg-elevated, var(--bg-elevated, rgba(28, 28, 32, 0.94)));
  color: var(--dsw-alias-text-primary, var(--text-primary, #f4f4f5));
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28));
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28), 0 2px 8px rgba(0, 0, 0, 0.14);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 13px;
  line-height: 1.35;
  user-select: none;
}
#${MENU_ID} .dfr-path {
  padding: 4px 10px 6px;
  font-size: 11px;
  opacity: 0.65;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border-bottom: 1px solid rgba(127, 127, 127, 0.18);
  margin-bottom: 4px;
}
#${MENU_ID} button.dfr-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  padding: 7px 10px;
  border-radius: 6px;
  cursor: pointer;
  font: inherit;
}
#${MENU_ID} button.dfr-item:hover {
  background: var(--dsw-alias-bg-hover, rgba(127, 127, 127, 0.18));
}
#${TOAST_ID} {
  position: fixed;
  right: 18px;
  bottom: 58px;
  z-index: 2147483647;
  padding: 8px 14px;
  border-radius: 8px;
  background: rgba(24, 24, 28, 0.94);
  color: #fff;
  font-size: 12.5px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
  pointer-events: none;
  transition: opacity 0.2s ease;
}
#${RESCUE_BTN_ID} {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 2147483645;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 13px;
  border-radius: 999px;
  border: 1px solid rgba(245, 158, 11, 0.55);
  background: rgba(28, 24, 18, 0.94);
  color: #fde68a;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
#${RESCUE_BTN_ID} button {
  border: 0;
  background: rgba(245, 158, 11, 0.22);
  color: #fef3c7;
  border-radius: 999px;
  padding: 4px 10px;
  font: inherit;
  cursor: pointer;
}
#${RESCUE_BTN_ID} button:hover {
  background: rgba(245, 158, 11, 0.36);
}
#${RESCUE_BTN_ID} button.dfr-rescue-reload {
  background: rgba(239, 68, 68, 0.25);
  color: #fecaca;
}
#${RESCUE_BTN_ID} button.dfr-rescue-reload:hover {
  background: rgba(239, 68, 68, 0.42);
}
#${MODAL_ID} {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  background: rgba(0, 0, 0, 0.62);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
#${MODAL_ID} .dfr-modal-box {
  width: min(1200px, 94vw);
  height: min(860px, 90vh);
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-elevated, #1c1c20);
  border: 1px solid rgba(127, 127, 127, 0.32);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
}
#${MODAL_ID} .dfr-modal-box--audio {
  width: min(560px, 92vw);
  height: auto;
}
#${MODAL_ID} .dfr-modal-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(127, 127, 127, 0.22);
  color: var(--dsw-alias-text-primary, #f4f4f5);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 13px;
}
#${MODAL_ID} .dfr-modal-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
#${MODAL_ID} .dfr-modal-btn {
  border: 1px solid rgba(127, 127, 127, 0.28);
  background: rgba(127, 127, 127, 0.14);
  color: inherit;
  border-radius: 7px;
  padding: 5px 10px;
  font-size: 12px;
  cursor: pointer;
}
#${MODAL_ID} .dfr-modal-btn:hover {
  background: rgba(127, 127, 127, 0.26);
}
#${MODAL_ID} iframe {
  flex: 1;
  width: 100%;
  border: 0;
  background: #fff;
}
#${MODAL_ID} .dfr-media-stage {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #0d0d10;
  padding: 16px;
  min-height: 160px;
}
#${MODAL_ID} video {
  max-width: 100%;
  max-height: 100%;
  border-radius: 8px;
  outline: none;
}
#${MODAL_ID} audio {
  width: 100%;
  outline: none;
}
#${MODAL_ID} .dfr-image-stage {
  flex: 1;
  min-height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: auto;
  padding: 20px;
  background-color: #14151a;
  background-image:
    linear-gradient(45deg, rgba(255, 255, 255, 0.05) 25%, transparent 25%),
    linear-gradient(-45deg, rgba(255, 255, 255, 0.05) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, rgba(255, 255, 255, 0.05) 75%),
    linear-gradient(-45deg, transparent 75%, rgba(255, 255, 255, 0.05) 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0;
}
#${MODAL_ID} .dfr-image-stage img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 6px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.36);
  cursor: zoom-in;
}
#${MODAL_ID} .dfr-image-stage.dfr-image-actual {
  align-items: flex-start;
  justify-content: flex-start;
}
#${MODAL_ID} .dfr-image-stage.dfr-image-actual img {
  max-width: none;
  max-height: none;
  margin: auto;
  cursor: zoom-out;
}
#${MODAL_ID} .dfr-image-error {
  color: var(--dsw-alias-text-secondary, #a1a1aa);
  font-size: 13px;
  text-align: center;
  padding: 24px;
}
.dfr-dock {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 6px;
  flex-shrink: 1;
  min-width: 0;
  max-width: 100%;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 11.5px;
  color: var(--dsw-alias-text-secondary, rgba(160, 160, 172, 0.92));
}
.dfr-dock-group {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 3px;
  padding: 2px 4px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-secondary, rgba(127, 127, 127, 0.1));
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  overflow: hidden;
}
.dfr-dock button.dfr-pill {
  border: 1px solid transparent;
  background: transparent;
  color: inherit;
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 11px;
  line-height: 1.3;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  white-space: nowrap;
}
.dfr-dock button.dfr-pill:hover {
  background: var(--dsw-alias-bg-hover, rgba(127, 127, 127, 0.18));
  color: var(--dsw-alias-text-primary, inherit);
}
.dfr-dock button.dfr-pill--warn {
  background: rgba(245, 158, 11, 0.18);
  border-color: rgba(245, 158, 11, 0.6);
  color: #f59e0b;
  font-weight: 600;
}
.dfr-dock button.dfr-pill--danger {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.65);
  color: #ef4444;
  font-weight: 700;
}
.dfr-dock button.dfr-pill--on {
  background: rgba(48, 209, 88, 0.15);
  border-color: rgba(48, 209, 88, 0.45);
  color: #22c55e;
}
.dfr-dock button.dfr-pill--toggle {
  padding: 2px 6px;
  opacity: 0.72;
}
.dfr-dock button.dfr-pill--toggle:hover {
  opacity: 1;
}
/* 表格自适应折行，彻底告别横向滚动 */
table[data-dfr-table="1"] {
  width: 100% !important;
  max-width: 100% !important;
  table-layout: auto !important;
  border-collapse: collapse;
}
table[data-dfr-table="1"] th,
table[data-dfr-table="1"] td {
  white-space: normal !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
  min-width: 0 !important;
  vertical-align: top;
}
table[data-dfr-table="1"] code {
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}
.dfr-table-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  margin: 4px 0 4px;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
  font-size: 11px;
}
.dfr-table-bar button {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28));
  background: var(--dsw-alias-bg-secondary, rgba(127, 127, 127, 0.1));
  color: var(--dsw-alias-text-secondary, inherit);
  border-radius: 6px;
  padding: 2px 8px;
  font-size: 11px;
  cursor: pointer;
}
.dfr-table-bar button:hover {
  background: var(--dsw-alias-bg-hover, rgba(127, 127, 127, 0.22));
  color: var(--dsw-alias-text-primary, inherit);
}
.dfr-table-cards {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 4px 0 10px;
}
.dfr-table-card {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  background: var(--dsw-alias-bg-secondary, rgba(127, 127, 127, 0.06));
  border-radius: 10px;
  padding: 9px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dfr-table-card-head {
  font-weight: 600;
  font-size: 13px;
  line-height: 1.45;
  padding-bottom: 5px;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.18));
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dfr-table-card-row {
  display: grid;
  grid-template-columns: minmax(72px, 28%) 1fr;
  gap: 4px 10px;
  align-items: baseline;
  font-size: 12.5px;
  line-height: 1.5;
}
.dfr-table-card-key {
  color: var(--dsw-alias-text-secondary, rgba(150, 150, 165, 0.92));
  font-weight: 500;
  font-size: 11.5px;
  overflow-wrap: anywhere;
}
.dfr-table-card-val {
  overflow-wrap: anywhere;
  word-break: break-word;
}
.dfr-table-card-val code,
.dfr-table-card-head code {
  white-space: pre-wrap !important;
  overflow-wrap: anywhere !important;
  word-break: break-word !important;
}
#${MODAL_ID} .dfr-table-modal-body {
  flex: 1;
  overflow: auto;
  padding: 16px 20px;
  background: var(--dsw-alias-bg-primary, #18181b);
  color: var(--dsw-alias-text-primary, #f4f4f5);
}
#${MODAL_ID} .dfr-table-modal-body table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
#${MODAL_ID} .dfr-table-modal-body th,
#${MODAL_ID} .dfr-table-modal-body td {
  border: 1px solid rgba(127, 127, 127, 0.25);
  padding: 8px 10px;
  text-align: left;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: top;
}
#${MODAL_ID} .dfr-table-modal-body th {
  background: rgba(127, 127, 127, 0.14);
  font-weight: 600;
}
#${RADAR_DRAWER_ID} {
  position: fixed;
  top: 0;
  right: 0;
  width: min(420px, 92vw);
  height: 100vh;
  z-index: 2147483644;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base, var(--dsw-alias-bg-layer-1, #ffffff));
  color: var(--dsw-alias-label-primary, var(--text-primary, #1f2328));
  border-left: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  box-shadow: var(--dsw-elevation-panel, -8px 0 28px rgba(0, 0, 0, 0.14));
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif);
}
#${RADAR_DRAWER_ID} .dfr-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.14));
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, inherit);
}
#${RADAR_DRAWER_ID} .dfr-drawer-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.dfr-live-root {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  box-sizing: border-box;
  overflow-y: auto;
  background: transparent;
  color: var(--dsw-alias-label-primary, var(--text-primary, inherit));
  font-family: var(--dsw-font-family, -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif);
  font-size: 12.5px;
  line-height: 1.45;
}
.dfr-live-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06)));
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.18));
}
.dfr-live-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
}
.dfr-live-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, inherit);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dfr-live-sub {
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.8));
}
.dfr-live-select {
  flex: 1 1 auto;
  min-width: 0;
  max-width: 100%;
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, transparent));
  color: var(--dsw-alias-label-primary, inherit);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  padding: 5px 10px;
  cursor: pointer;
  outline: none;
}
.dfr-live-select:focus {
  border-color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.dfr-live-icon-btn {
  flex: none;
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  background: transparent;
  color: var(--dsw-alias-label-secondary, inherit);
  border-radius: 8px;
  padding: 4px 9px;
  font-size: 11.5px;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.dfr-live-icon-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-primary, inherit);
}
.dfr-live-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 500;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.08));
  color: var(--dsw-alias-label-secondary, inherit);
}
.dfr-live-badge--active {
  color: var(--dsw-alias-brand-primary, #4d6bfe);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 10%, transparent);
}
.dfr-live-badge--error {
  color: var(--dsw-alias-state-error-primary, #dc2626);
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #dc2626) 10%, transparent);
}
.dfr-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex: none;
  background: var(--dsw-alias-label-tertiary, #9ca3af);
}
.dfr-live-dot--active {
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  animation: dfrPulse 1.4s ease-in-out infinite;
}
.dfr-live-dot--done {
  background: var(--dsw-alias-state-success-primary, #16a34a);
}
.dfr-live-dot--error {
  background: var(--dsw-alias-state-error-primary, #dc2626);
}
.dfr-live-dot--warn {
  background: var(--dsw-alias-state-warn-primary, #d97706);
}
@keyframes dfrPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.42; transform: scale(0.82); }
}
.dfr-live-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.dfr-live-metric {
  padding: 7px 9px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dfr-live-metric--accent {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 8%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 26%, transparent);
}
.dfr-live-metric--warn {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d97706) 10%, transparent);
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d97706) 30%, transparent);
}
.dfr-live-metric-val {
  font-size: 14px;
  font-weight: 600;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-primary, inherit);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dfr-live-metric-label {
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.8));
}
.dfr-live-progress-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.05));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
}
.dfr-live-progress-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.dfr-live-progress-summary {
  font-size: 12px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary, inherit);
  min-width: 0;
}
.dfr-live-progress-pct {
  flex: none;
  font-size: 13px;
  font-weight: 700;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.dfr-live-eta-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.1));
  color: var(--dsw-alias-label-secondary, inherit);
}
.dfr-live-eta-pill--counting {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 14%, transparent);
  color: var(--dsw-alias-brand-primary, #4d6bfe);
}
.dfr-live-eta-pill--overtime {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d97706) 15%, transparent);
  color: var(--dsw-alias-state-warn-primary, #d97706);
}
.dfr-live-eta-pill--done {
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #16a34a) 14%, transparent);
  color: var(--dsw-alias-state-success-primary, #16a34a);
}
@keyframes dfrLiveFlow {
  0% { transform: translateX(-60%); }
  100% { transform: translateX(260%); }
}
.dfr-live-bar-fill--indeterminate {
  width: 38%;
  animation: dfrLiveFlow 1.5s ease-in-out infinite;
}
.dfr-live-todo-idx {
  flex: none;
  font-size: 10.5px;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.8));
  min-width: 26px;
}
.dfr-live-step-idx {
  flex: none;
  font-size: 10.5px;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.75));
}
.dfr-live-stream-box {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12));
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, inherit);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.dfr-live-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-secondary, inherit);
}
.dfr-live-bar-track {
  width: 100%;
  height: 5px;
  border-radius: 999px;
  overflow: hidden;
  background: var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
}
.dfr-live-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--dsw-alias-brand-primary, #4d6bfe);
  transition: width 0.25s ease;
}
.dfr-live-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.dfr-live-todo {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  font-size: 12px;
  color: var(--dsw-alias-label-primary, inherit);
}
.dfr-live-todo--done {
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.78));
  text-decoration: line-through;
}
.dfr-live-step {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.04));
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.1));
  min-width: 0;
}
.dfr-live-step-tag {
  flex: none;
  padding: 1px 6px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 500;
  background: var(--dsw-alias-bg-layer-3, rgba(127, 127, 127, 0.12));
  color: var(--dsw-alias-label-secondary, inherit);
}
.dfr-live-step-detail {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 11.5px;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-primary, inherit);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dfr-live-step-time {
  flex: none;
  font-size: 11px;
  font-family: var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.75));
}
.dfr-live-step-link {
  flex: none;
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  background: transparent;
  color: var(--dsw-alias-label-secondary, inherit);
  border-radius: 5px;
  padding: 1px 6px;
  font-size: 10.5px;
  cursor: pointer;
}
.dfr-live-step-link:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.14));
  color: var(--dsw-alias-label-primary, inherit);
}
.dfr-live-empty {
  padding: 20px 10px;
  text-align: center;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary, rgba(127, 127, 127, 0.8));
}
[data-row-key^="workspace:"][data-dfr-ws-pinned="1"] {
  position: relative;
  background-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4d6bfe) 7%, transparent);
  box-shadow: inset 2.5px 0 0 var(--dsw-alias-state-business-primary, #4d6bfe);
}
[data-row-key^="workspace:"][data-dfr-ws-pinned="1"]:hover,
[data-row-key^="workspace:"][data-dfr-ws-hover="1"] {
  background-color: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.14));
}
[data-row-key^="workspace:"][data-dfr-ws-pinned="1"]::before {
  content: "";
  position: absolute;
  right: 8px;
  top: 50%;
  width: 12px;
  height: 12px;
  transform: translateY(-50%);
  pointer-events: none;
  background-color: var(--dsw-alias-state-business-primary, #4d6bfe);
  opacity: 0.78;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Cpath d='M16 3a1 1 0 0 1 .7.3l4 4a1 1 0 0 1-.44 1.66l-2.75.79-3.17 3.17.6 3.59a1 1 0 0 1-1.69.87L10 14.13 5.21 18.92a1 1 0 1 1-1.42-1.42L8.58 12.7 5.34 9.46a1 1 0 0 1 .87-1.69l3.59.6 3.17-3.17.79-2.75A1 1 0 0 1 14.7 1.7L16 3z'/%3E%3C/svg%3E") no-repeat center / contain;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='black'%3E%3Cpath d='M16 3a1 1 0 0 1 .7.3l4 4a1 1 0 0 1-.44 1.66l-2.75.79-3.17 3.17.6 3.59a1 1 0 0 1-1.69.87L10 14.13 5.21 18.92a1 1 0 1 1-1.42-1.42L8.58 12.7 5.34 9.46a1 1 0 0 1 .87-1.69l3.59.6 3.17-3.17.79-2.75A1 1 0 0 1 14.7 1.7L16 3z'/%3E%3C/svg%3E") no-repeat center / contain;
  transition: opacity 0.12s ease;
}
[data-row-key^="workspace:"][data-dfr-ws-pinned="1"]:hover::before,
[data-row-key^="workspace:"][data-dfr-ws-pinned="1"][data-dfr-ws-hover="1"]::before {
  opacity: 0;
}
[data-row-key^="workspace:"][data-dfr-ws-pinned-last="1"] {
  margin-bottom: 7px;
}
[data-row-key^="workspace:"][data-dfr-ws-pinned-last="1"]::after {
  content: "";
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: -4px;
  height: 1px;
  pointer-events: none;
  background: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}
[data-row-key^="workspace:"][data-dfr-ws-archived="1"] {
  position: relative;
  opacity: 0.62;
  background-color: color-mix(in srgb, rgba(148, 163, 184, 1) 5%, transparent);
  box-shadow: inset 2.5px 0 0 rgba(148, 163, 184, 0.52);
  transition: opacity 0.14s ease, background-color 0.14s ease;
}
[data-row-key^="workspace:"][data-dfr-ws-archived="1"]:hover,
[data-row-key^="workspace:"][data-dfr-ws-archived="1"][data-dfr-ws-hover="1"] {
  opacity: 0.96;
  background-color: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.14));
}
[data-row-key^="workspace:"][data-dfr-ws-archived="1"]::before {
  content: "";
  position: absolute;
  right: 8px;
  top: 50%;
  width: 12px;
  height: 12px;
  transform: translateY(-50%);
  pointer-events: none;
  background-color: var(--dsw-alias-label-tertiary, rgba(148, 163, 184, 0.9));
  opacity: 0.72;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 4v12'/%3E%3Cpath d='m7 11 5 5 5-5'/%3E%3Cpath d='M5 20h14'/%3E%3C/svg%3E") no-repeat center / contain;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 4v12'/%3E%3Cpath d='m7 11 5 5 5-5'/%3E%3Cpath d='M5 20h14'/%3E%3C/svg%3E") no-repeat center / contain;
  transition: opacity 0.12s ease;
}
[data-row-key^="workspace:"][data-dfr-ws-archived="1"]:hover::before,
[data-row-key^="workspace:"][data-dfr-ws-archived="1"][data-dfr-ws-hover="1"]::before {
  opacity: 0;
}
[data-row-key^="workspace:"][data-dfr-ws-archived-first="1"] {
  margin-top: 8px;
}
[data-row-key^="workspace:"][data-dfr-ws-archived-first="1"]::after {
  content: "";
  position: absolute;
  left: 10px;
  right: 10px;
  top: -5px;
  height: 1px;
  pointer-events: none;
  background: var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
}
#${WS_PIN_FAB_ID} {
  position: fixed;
  z-index: 2147483000;
  display: none;
  align-items: center;
  gap: 2px;
  padding: 0;
  margin: 0;
  background: transparent;
  border: 0;
}
#${WS_PIN_FAB_ID}[data-busy="1"] {
  opacity: 0.55;
  pointer-events: none;
}
#${WS_PIN_FAB_ID} .dfr-ws-fab-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border-radius: 6px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  background: var(--dsw-specific-sidebar-fill, var(--dsw-alias-bg-layer-2, rgba(32, 33, 38, 0.94)));
  color: var(--dsw-alias-label-secondary, rgba(160, 160, 172, 0.92));
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
  transition: background-color 0.12s ease, color 0.12s ease, border-color 0.12s ease, transform 0.12s ease;
}
#${WS_PIN_FAB_ID} .dfr-ws-fab-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.22));
  color: var(--dsw-alias-label-primary, #ffffff);
  transform: scale(1.06);
}
#${WS_PIN_FAB_ID} .dfr-ws-fab-btn[data-pinned="1"] {
  color: var(--dsw-alias-state-business-primary, #4d6bfe);
  border-color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4d6bfe) 40%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4d6bfe) 14%, var(--dsw-specific-sidebar-fill, #1e1f24));
}
#${WS_PIN_FAB_ID} .dfr-ws-fab-btn[data-pinned="1"]:hover {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4d6bfe) 24%, var(--dsw-specific-sidebar-fill, #1e1f24));
}
#${WS_PIN_FAB_ID} .dfr-ws-fab-btn[data-archived="1"] {
  color: #f59e0b;
  border-color: color-mix(in srgb, #f59e0b 45%, transparent);
  background: color-mix(in srgb, #f59e0b 14%, var(--dsw-specific-sidebar-fill, #1e1f24));
}
#${WS_PIN_FAB_ID} .dfr-ws-fab-btn[data-archived="1"]:hover {
  background: color-mix(in srgb, #f59e0b 24%, var(--dsw-specific-sidebar-fill, #1e1f24));
}
[data-row-key^="session:"][data-dfr-autopin] {
  position: relative;
  background-color: color-mix(in srgb, #f59e0b 9%, transparent);
  box-shadow: inset 2.5px 0 0 #f59e0b;
}
[data-row-key^="session:"][data-dfr-autopin="approval"],
[data-row-key^="session:"][data-dfr-autopin="error"] {
  background-color: color-mix(in srgb, #ef4444 10%, transparent);
  box-shadow: inset 2.5px 0 0 #ef4444;
}
[data-row-key^="session:"][data-dfr-autopin="question"] {
  background-color: color-mix(in srgb, #3b82f6 9%, transparent);
  box-shadow: inset 2.5px 0 0 #3b82f6;
}
[data-row-key^="session:"][data-dfr-autopin]::after {
  content: attr(data-dfr-autopin-label);
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  line-height: 15px;
  letter-spacing: 0.02em;
  pointer-events: none;
  color: #b45309;
  background: color-mix(in srgb, #f59e0b 18%, var(--dsw-specific-sidebar-fill, #ffffff));
  border: 1px solid color-mix(in srgb, #f59e0b 40%, transparent);
  transition: opacity 0.12s ease;
  z-index: 2;
}
[data-row-key^="session:"][data-dfr-autopin="approval"]::after,
[data-row-key^="session:"][data-dfr-autopin="error"]::after {
  color: #dc2626;
  background: color-mix(in srgb, #ef4444 16%, var(--dsw-specific-sidebar-fill, #ffffff));
  border-color: color-mix(in srgb, #ef4444 42%, transparent);
}
[data-row-key^="session:"][data-dfr-autopin="question"]::after {
  color: #2563eb;
  background: color-mix(in srgb, #3b82f6 16%, var(--dsw-specific-sidebar-fill, #ffffff));
  border-color: color-mix(in srgb, #3b82f6 40%, transparent);
}
[data-row-key^="session:"][data-dfr-autopin]:hover::after {
  opacity: 0;
}
@media (prefers-color-scheme: dark) {
  [data-row-key^="session:"][data-dfr-autopin]::after {
    color: #fbbf24;
  }
  [data-row-key^="session:"][data-dfr-autopin="approval"]::after,
  [data-row-key^="session:"][data-dfr-autopin="error"]::after {
    color: #f87171;
  }
  [data-row-key^="session:"][data-dfr-autopin="question"]::after {
    color: #60a5fa;
  }
}
`;

    const ABS_PATH_RE = /(?:file:\/\/\/[^\s"'<>`)\]]+|(?:\/Users|\/Volumes|\/Applications|\/tmp|\/private\/tmp|\/opt|\/var|~)\/[^\s"'<>`)\],;，。；]+)/;

    function getApiOrigin() {
      try {
        const boot = window.__DSH_BOOT__;
        if (boot && typeof boot.apiOrigin === "string" && boot.apiOrigin) return boot.apiOrigin.replace(/\/$/, "");
        if (boot && typeof boot.origin === "string" && boot.origin) return boot.origin.replace(/\/$/, "");
      } catch {}
      return window.location.origin;
    }

    function cleanCandidatePath(raw) {
      if (!raw || typeof raw !== "string") return null;
      let s = raw.trim();
      if (!s) return null;

      if (s.includes("path=")) {
        try {
          const u = new URL(s, window.location.origin);
          const qPath = u.searchParams.get("path");
          if (qPath) s = qPath;
        } catch {}
      }

      if (/^file:\/\//i.test(s)) {
        s = s.split(/[?#]/)[0];
        try {
          s = decodeURIComponent(s.replace(/^file:\/\//i, ""));
        } catch {
          s = s.replace(/^file:\/\//i, "");
        }
      } else {
        s = s.split(/[?#]/)[0];
        try {
          if (/%[0-9A-Fa-f]{2}/.test(s)) s = decodeURIComponent(s);
        } catch {}
      }

      s = s.replace(/:(\d+)(?:[-–:]\d+)*$/, "").trim();
      if (s.startsWith("/") || s.startsWith("~/")) {
        return s;
      }
      return null;
    }

    function extractPathFromTarget(target) {
      let fallbackDir = null;
      const remember = (candidate) => {
        if (!candidate) return null;
        if (HAS_FILE_EXT_RE.test(candidate)) return candidate;
        if (!fallbackDir) fallbackDir = candidate;
        return null;
      };

      const selected = window.getSelection?.()?.toString?.()?.trim();
      if (selected) {
        const m = ABS_PATH_RE.exec(selected);
        if (m) {
          const hit = remember(cleanCandidatePath(m[0]));
          if (hit) return hit;
        }
      }

      let el = target instanceof Element ? target : target?.parentElement;
      for (let depth = 0; el && depth < 10; depth++, el = el.parentElement) {
        const attrs = [
          el.getAttribute?.("data-path"),
          el.getAttribute?.("data-file-path"),
          el.getAttribute?.("data-filepath"),
          el.getAttribute?.("data-full-path"),
          el.getAttribute?.("data-abs-path"),
          el.getAttribute?.("href"),
          el.getAttribute?.("src"),
          el.getAttribute?.("title"),
          el.getAttribute?.("aria-label"),
        ];
        for (const val of attrs) {
          if (!val) continue;
          if (/^file:\/\//i.test(val) || val.includes("path=") || val.startsWith("/") || val.startsWith("~/")) {
            const hit = remember(cleanCandidatePath(val));
            if (hit) return hit;
          }
          const m = ABS_PATH_RE.exec(val);
          if (m) {
            const hit = remember(cleanCandidatePath(m[0]));
            if (hit) return hit;
          }
        }

        if (depth <= 2) {
          const media = el.querySelector?.("img[src], video[src], source[src]");
          const mediaSrc = media?.getAttribute?.("src");
          if (mediaSrc) {
            const hit = remember(cleanCandidatePath(mediaSrc));
            if (hit) return hit;
          }
        }

        const tag = el.tagName?.toUpperCase();
        if (tag === "A" || tag === "CODE" || tag === "SPAN" || tag === "BUTTON" || tag === "DIV" || tag === "LI") {
          const text = (el.textContent || "").trim();
          if (text.length > 0 && text.length <= 400) {
            const re = new RegExp(ABS_PATH_RE.source, "g");
            let match;
            while ((match = re.exec(text)) !== null) {
              const hit = remember(cleanCandidatePath(match[0]));
              if (hit) return hit;
            }
          }
        }
      }
      return fallbackDir;
    }

    function showToast(message) {
      let el = document.getElementById(TOAST_ID);
      if (!el) {
        el = document.createElement("div");
        el.id = TOAST_ID;
        document.body.appendChild(el);
      }
      el.textContent = message;
      el.style.opacity = "1";
      clearTimeout(el._timer);
      el._timer = setTimeout(() => {
        if (el) el.style.opacity = "0";
      }, 2400);
    }

    async function openPath(filePath, reveal, { expectFile = false } = {}) {
      const qs = `path=${encodeURIComponent(filePath)}&reveal=${reveal ? "1" : "0"}${expectFile ? "&expectFile=1" : ""}`;
      const url = `${getApiOrigin()}/plugins/finder-reveal/open?${qs}`;
      try {
        const res = await fetch(url, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          showToast(data.error || `操作失败（HTTP ${res.status}）`);
          return;
        }
        if (data.fallbackParent) {
          showToast("原文件已移动，已在 Finder 打开所在目录");
        }
      } catch (err) {
        showToast(`无法打开：${String(err)}`);
      }
    }

    async function zipPath(filePath) {
      showToast("正在打包 ZIP…");
      const url = `${getApiOrigin()}/plugins/finder-reveal/zip?path=${encodeURIComponent(filePath)}`;
      try {
        const res = await fetch(url, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          showToast(data.error || `打包失败（HTTP ${res.status}）`);
          return;
        }
        showToast("已打包并在 Finder 中显示");
      } catch (err) {
        showToast(`打包失败：${String(err)}`);
      }
    }

    function isVisibleInput(el) {
      if (!el || el.disabled || el.readOnly) return false;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      const style = window.getComputedStyle(el);
      return style.display !== "none" && style.visibility !== "hidden" && style.pointerEvents !== "none";
    }

    function findComposerInput() {
      const selectors = [
        "[data-composer-input]",
        'textarea[data-testid*="composer"]',
        "[data-composer] textarea",
        '[data-composer] [role="textbox"][contenteditable="true"]',
        '[role="textbox"][contenteditable="true"]',
        '[contenteditable="true"]',
        "textarea",
      ];
      for (const sel of selectors) {
        const nodes = Array.from(document.querySelectorAll(sel)).filter(isVisibleInput);
        if (nodes.length > 0) {
          nodes.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
          return nodes[0];
        }
      }
      return null;
    }

    function triggerComposerSubmit(inputEl) {
      const scope =
        inputEl.closest('form, [data-composer], [class*="composer"], [class*="Composer"]') ??
        inputEl.parentElement?.parentElement ??
        document;
      const sendBtns = Array.from(scope.querySelectorAll("button")).filter((btn) => {
        if (!isVisibleInput(btn) || btn.disabled) return false;
        if (btn.type === "submit") return true;
        const hint = `${btn.getAttribute("aria-label") ?? ""} ${btn.getAttribute("title") ?? ""} ${btn.getAttribute("data-testid") ?? ""} ${btn.textContent ?? ""}`.toLowerCase();
        return /(?:^|\b)(send|submit|发送|提交)(?:\b|$)/.test(hint) && !/(cancel|stop|停止|取消)/.test(hint);
      });
      if (sendBtns.length > 0) {
        sendBtns[sendBtns.length - 1].click();
        return true;
      }
      inputEl.focus();
      const evInit = { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true };
      inputEl.dispatchEvent(new KeyboardEvent("keydown", evInit));
      inputEl.dispatchEvent(new KeyboardEvent("keypress", evInit));
      inputEl.dispatchEvent(new KeyboardEvent("keyup", evInit));
      return true;
    }

    /** Write into DSH's chat composer (supports both contenteditable rich editors and React 18 textareas). */
    function sendToComposer(text, { autoSubmit = false } = {}) {
      const inputEl = findComposerInput();
      if (!inputEl) {
        showToast("未找到底部聊天输入框");
        return false;
      }
      inputEl.focus();

      if (inputEl instanceof HTMLTextAreaElement || inputEl instanceof HTMLInputElement) {
        const proto = inputEl instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        const lastValue = inputEl.value ?? "";
        const tracker = inputEl._valueTracker;
        if (tracker && typeof tracker.setValue === "function") tracker.setValue(lastValue);
        if (setter) setter.call(inputEl, text);
        else inputEl.value = text;
        inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
        inputEl.dispatchEvent(new Event("change", { bubbles: true }));
      } else {
        let inserted = false;
        try {
          const sel = window.getSelection?.();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(inputEl);
            sel.removeAllRanges();
            sel.addRange(range);
          }
          inserted = document.execCommand("insertText", false, text);
        } catch {}
        if (!inserted) {
          inputEl.textContent = text;
          inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
        }
      }

      if (autoSubmit) {
        requestAnimationFrame(() => setTimeout(() => triggerComposerSubmit(inputEl), 80));
      }
      return true;
    }

    const CONTEXT_ARIA_RE = /(?:上下文|context|コンテキスト|contexto|contexte|kontext|контекст)/i;
    const QUOTA_LABEL_RE = /(?:额度|余量|quota|5小时|周总|剩余|credit)/i;

    function parseBoundedPercent(raw) {
      if (typeof raw !== "string") return null;
      const m = /(\d{1,3})%/.exec(raw.trim());
      if (!m) return null;
      const v = Number.parseInt(m[1], 10);
      return v >= 0 && v <= 100 ? v : null;
    }

    function isNonContextBadgeElement(el) {
      let cur = el;
      let depth = 0;
      while (cur && depth < 8) {
        const id = typeof cur.id === "string" ? cur.id : "";
        if (id === DOCK_ID) return true;
        const cls = typeof cur.className === "string" ? cur.className : "";
        if (/(?:^|\s)(?:dge-quota-btn|dge-quota-pop|dfr-dock|dfr-pill)(?:\s|$)/.test(cls)) return true;
        if (cur.getAttribute?.("data-dge-quota-badge") === "1") return true;
        if (cur.getAttribute?.("data-metric-kind") === "quota") return true;
        cur = cur.parentElement || null;
        depth += 1;
      }
      return false;
    }

    function isInBottomStatusZone(el, win) {
      if (!el || typeof el.getBoundingClientRect !== "function") return true;
      const rect = el.getBoundingClientRect();
      if (!rect || rect.width === 0) return false;
      const vh = typeof win?.innerHeight === "number" && win.innerHeight > 0 ? win.innerHeight : 0;
      if (vh > 0 && rect.top < vh - 160) return false;
      return true;
    }

    /**
     * Detect current context usage percentage ONLY from DSH's native ContextMeter button.
     * Never scans arbitrary bottom `%` nodes, so companion quota badges (e.g. `.dge-quota-btn`
     * showing `100%` remaining 5h quota) can never be misread as 100% context occupancy.
     */
    function readContextPercent(rootDoc = document, win = window) {
      if (!rootDoc || typeof rootDoc.querySelectorAll !== "function") return null;

      // Pass 1: Authoritative native ContextMeter button (`aria-haspopup="dialog"` + context aria-label)
      const dialogButtons = rootDoc.querySelectorAll('button[aria-haspopup="dialog"]');
      for (const btn of dialogButtons) {
        if (isNonContextBadgeElement(btn) || !isInBottomStatusZone(btn, win)) continue;
        const aria = (btn.getAttribute?.("aria-label") || "").trim();
        if (!aria || QUOTA_LABEL_RE.test(aria) || !CONTEXT_ARIA_RE.test(aria)) continue;
        const fromAria = parseBoundedPercent(aria);
        if (fromAria !== null) return fromAria;
        const exactText = parseBoundedPercent((btn.textContent || "").trim());
        if (exactText !== null) return exactText;
      }

      // Pass 2: Safe fallback if DSH changes `aria-haspopup`, still strictly requiring context semantics
      const labeledNodes = rootDoc.querySelectorAll("button[aria-label], span[aria-label], div[aria-label]");
      for (const el of labeledNodes) {
        if (isNonContextBadgeElement(el) || !isInBottomStatusZone(el, win)) continue;
        const aria = (el.getAttribute?.("aria-label") || "").trim();
        if (!aria || QUOTA_LABEL_RE.test(aria) || !CONTEXT_ARIA_RE.test(aria)) continue;
        const fromAria = parseBoundedPercent(aria);
        if (fromAria !== null) return fromAria;
      }

      return null;
    }

    /**
     * Per-session auto-compact gate: prevents repeating `/acompact` in a loop while
     * DSH's ContextMeter still displays the pre-compaction percentage before the next turn.
     */
    function createAutoCompactController(options = {}) {
      const sweetSpot = typeof options.sweetSpot === "number" ? options.sweetSpot : 65;
      const resetPct = typeof options.resetPct === "number" ? options.resetPct : Math.max(0, sweetSpot - 5);
      const cooldownMs = typeof options.cooldownMs === "number" ? options.cooldownMs : 90_000;
      const lockedSessions = new Set();
      let lastTriggerAt = 0;

      const normalizeSid = (sid) => (typeof sid === "string" && sid.trim() ? sid.trim() : "__default__");

      return {
        markCompacted(sessionId, now = Date.now()) {
          lockedSessions.add(normalizeSid(sessionId));
          lastTriggerAt = now;
        },
        unlock(sessionId) {
          lockedSessions.delete(normalizeSid(sessionId));
        },
        isLocked(sessionId) {
          return lockedSessions.has(normalizeSid(sessionId));
        },
        evaluate({ sessionId, pct, autoEnabled, backendManaged, busy, tailAlreadyCompacted = false, now = Date.now() }) {
          const key = normalizeSid(sessionId);
          if (pct === null || pct === undefined || !Number.isFinite(pct)) return false;
          if (pct <= resetPct) {
            lockedSessions.delete(key);
            return false;
          }
          if (tailAlreadyCompacted) {
            lockedSessions.add(key);
            return false;
          }
          if (backendManaged || !autoEnabled || busy) return false;
          if (pct < sweetSpot) return false;
          if (lockedSessions.has(key)) return false;
          if (lastTriggerAt > 0 && now - lastTriggerAt <= cooldownMs) return false;
          lockedSessions.add(key);
          lastTriggerAt = now;
          return true;
        },
      };
    }

    function isConversationTailAlreadyCompacted(rootDoc = document) {
      try {
        const scrollEl = rootDoc?.querySelector?.("[data-conversation-scroll]");
        if (!scrollEl) return false;
        const tailText = (scrollEl.textContent || "").trim().slice(-2400);
        if (!tailText) return false;
        // Check whether the trailing output is already a freshly completed Session Compacted card/block
        const lastCompactIdx = Math.max(
          tailText.lastIndexOf("Session Compacted"),
          tailText.lastIndexOf("上下文已压缩"),
          tailText.lastIndexOf("</compacted-summary>"),
        );
        if (lastCompactIdx < 0) return false;
        const afterTail = tailText.slice(lastCompactIdx);
        return afterTail.length <= 1800 && (afterTail.includes("</compacted-summary>") || afterTail.includes("clean context"));
      } catch {
        return false;
      }
    }

    function isConversationBusy() {
      return Boolean(
        document.querySelector('button[aria-label*="停止"], button[aria-label*="Stop"], button[title*="停止"]'),
      );
    }

    function dismissMenu() {
      document.getElementById(MENU_ID)?.remove();
    }

    let activeModalCleanup = null;

    function dismissPreviewModal() {
      if (typeof activeModalCleanup === "function") {
        try { activeModalCleanup(); } catch {}
        activeModalCleanup = null;
      }
      document.getElementById(MODAL_ID)?.remove();
    }

    function previewKindOf(filePath) {
      if (WEB_EXT_RE.test(filePath)) return "web";
      if (IMAGE_EXT_RE.test(filePath)) return "image";
      if (VIDEO_EXT_RE.test(filePath)) return "video";
      if (AUDIO_EXT_RE.test(filePath)) return "audio";
      if (MODEL3D_EXT_RE.test(filePath)) return "model3d";
      return null;
    }

    function mountInteractive3dViewer(container, filePath, bar, mkBtn) {
      const statusEl = document.createElement("div");
      statusEl.style.cssText = "padding:10px 14px;font-size:12px;border-bottom:1px solid rgba(127,127,127,0.18);display:flex;gap:12px;flex-wrap:wrap;align-items:center;";
      statusEl.textContent = "⏳ 正在解析 3D 网格与流形闭合性...";
      container.appendChild(statusEl);

      const canvas = document.createElement("canvas");
      canvas.style.cssText = "width:100%;flex:1;min-height:420px;display:block;cursor:grab;background:#111318;";
      container.appendChild(canvas);

      let yaw = 0.65;
      let pitch = 0.55;
      let zoom = 1.0;
      let tris = [];
      let radius = 1;
      let dragging = false;
      let lastX = 0;
      let lastY = 0;

      const draw = () => {
        const dpr = window.devicePixelRatio || 1;
        const w = Math.max(320, canvas.clientWidth || 720);
        const h = Math.max(320, canvas.clientHeight || 520);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx2d = canvas.getContext("2d");
        if (!ctx2d) return;
        ctx2d.save();
        ctx2d.scale(dpr, dpr);
        ctx2d.fillStyle = "#111318";
        ctx2d.fillRect(0, 0, w, h);
        if (tris.length === 0) {
          ctx2d.restore();
          return;
        }
        const cy = Math.cos(yaw), sy = Math.sin(yaw);
        const cp = Math.cos(pitch), sp = Math.sin(pitch);
        const scale = (Math.min(w, h) * 0.38 * zoom) / Math.max(0.001, radius);
        const cx = w / 2, cz = h / 2;
        const projected = [];
        for (let i = 0; i < tris.length; i++) {
          const t = tris[i];
          const rot = (x, y, z) => {
            const x1 = x * cy - y * sy;
            const y1 = x * sy + y * cy;
            const y2 = y1 * cp - z * sp;
            const z2 = y1 * sp + z * cp;
            return [x1, y2, z2];
          };
          const p0 = rot(t[0], t[1], t[2]);
          const p1 = rot(t[3], t[4], t[5]);
          const p2 = rot(t[6], t[7], t[8]);
          const ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2];
          const vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const len = Math.hypot(nx, ny, nz) || 1;
          const light = Math.max(0.18, Math.min(1, Math.abs(nz / len) * 0.78 + Math.max(0, (nx + ny) / (len * 2)) * 0.25));
          const depth = (p0[1] + p1[1] + p2[1]) / 3;
          projected.push([
            depth, light,
            cx + p0[0] * scale, cz - p0[2] * scale,
            cx + p1[0] * scale, cz - p1[2] * scale,
            cx + p2[0] * scale, cz - p2[2] * scale,
          ]);
        }
        projected.sort((a, b) => a[0] - b[0]);
        for (let i = 0; i < projected.length; i++) {
          const p = projected[i];
          const shade = Math.round(70 + p[1] * 165);
          ctx2d.fillStyle = `rgb(${Math.round(shade * 0.52)}, ${Math.round(shade * 0.78)}, ${shade})`;
          ctx2d.beginPath();
          ctx2d.moveTo(p[2], p[3]);
          ctx2d.lineTo(p[4], p[5]);
          ctx2d.lineTo(p[6], p[7]);
          ctx2d.closePath();
          ctx2d.fill();
        }
        ctx2d.restore();
      };

      const setView = (nextYaw, nextPitch) => { yaw = nextYaw; pitch = nextPitch; draw(); };
      bar.appendChild(mkBtn("等轴测", () => setView(0.65, 0.55)));
      bar.appendChild(mkBtn("正视", () => setView(0, 0)));
      bar.appendChild(mkBtn("侧视", () => setView(Math.PI / 2, 0)));
      bar.appendChild(mkBtn("顶视", () => setView(0, Math.PI / 2)));

      let disposed = false;
      const abortCtrl = typeof AbortController === "function" ? new AbortController() : null;

      canvas.addEventListener("pointerdown", (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.style.cursor = "grabbing"; });
      const onMove = (e) => {
        if (!dragging || disposed) return;
        yaw += (e.clientX - lastX) * 0.01;
        pitch = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, pitch + (e.clientY - lastY) * 0.01));
        lastX = e.clientX;
        lastY = e.clientY;
        draw();
      };
      const onUp = () => { dragging = false; canvas.style.cursor = "grab"; };
      const onWheel = (e) => {
        if (disposed) return;
        e.preventDefault();
        zoom = Math.max(0.25, Math.min(5, zoom * (e.deltaY > 0 ? 0.9 : 1.1)));
        draw();
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      canvas.addEventListener("wheel", onWheel, { passive: false });

      fetch(`${getApiOrigin()}/plugins/finder-reveal/mesh-inspect?path=${encodeURIComponent(filePath)}`, {
        cache: "no-store",
        ...(abortCtrl ? { signal: abortCtrl.signal } : {}),
      })
        .then((r) => r.json())
        .then((data) => {
          if (disposed) return;
          if (!data?.ok) {
            statusEl.textContent = `❌ 3D 解析失败：${data?.error || "未知错误"}`;
            return;
          }
          tris = Array.isArray(data.preview) ? data.preview : [];
          const b = data.bounds || { sizeX: 0, sizeY: 0, sizeZ: 0 };
          radius = Math.max(0.001, Math.hypot(b.sizeX, b.sizeY, b.sizeZ) / 2);
          const seal = data.watertight
            ? "✅ 水密闭合（Manifold OK）"
            : `⚠️ 非闭合：开放边 ${data.openBoundaryEdges} · 非流形边 ${data.nonManifoldEdges}`;
          const bed = data.fitsBambuH2C ? "✅ 适配 Bambu H2C" : "⚠️ 超出 H2C 打印床";
          statusEl.textContent = `${seal} ｜ 尺寸 ${b.sizeX} × ${b.sizeY} × ${b.sizeZ} mm ｜ ${bed} ｜ 面片 ${data.triangles.toLocaleString()} ｜ 引擎：${(data.engines || []).join("/")}`;
          draw();
        })
        .catch((err) => {
          if (disposed || err?.name === "AbortError") return;
          statusEl.textContent = `❌ 3D 预览加载失败：${String(err)}`;
        });

      return () => {
        disposed = true;
        try { abortCtrl?.abort(); } catch {}
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("wheel", onWheel);
      };
    }

    function showPreviewModal(filePath) {
      const kind = previewKindOf(filePath);
      if (!kind) return;
      dismissMenu();
      dismissPreviewModal();

      const overlay = document.createElement("div");
      overlay.id = MODAL_ID;
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) dismissPreviewModal();
      });

      const box = document.createElement("div");
      box.className = kind === "audio" ? "dfr-modal-box dfr-modal-box--audio" : "dfr-modal-box";
      if (kind === "web" || kind === "model3d") {
        box.style.height = "92vh";
        box.style.maxHeight = "92vh";
      }

      const bar = document.createElement("div");
      bar.className = "dfr-modal-bar";

      const title = document.createElement("div");
      title.className = "dfr-modal-title";
      title.title = filePath;
      const baseName = filePath.split("/").filter(Boolean).pop() || filePath;
      const icon = kind === "web" ? "🌐" : kind === "image" ? "🖼️" : kind === "video" ? "🎬" : kind === "model3d" ? "🧊" : "🎵";
      title.textContent = `${icon} ${baseName}`;

      const mkBtn = (label, onClick) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dfr-modal-btn";
        b.textContent = label;
        b.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        });
        return b;
      };

      const viewUrl = `${getApiOrigin()}/plugins/finder-reveal/view?path=${encodeURIComponent(filePath)}`;
      bar.appendChild(title);

      let mediaEl = null;
      const modalDisposers = [];
      if (kind === "video" || kind === "audio") {
        const speeds = [0.75, 1, 1.25, 1.5, 2];
        let speedIdx = 1;
        const speedBtn = mkBtn("1.0x", () => {
          speedIdx = (speedIdx + 1) % speeds.length;
          if (mediaEl) mediaEl.playbackRate = speeds[speedIdx];
          speedBtn.textContent = `${speeds[speedIdx]}x`;
        });
        bar.appendChild(speedBtn);
      }

      if (kind === "web") {
        let iframeEl = null;
        let hotReloadOn = true;
        let watchEs = null;
        const startWatch = () => {
          if (watchEs || typeof EventSource !== "function") return;
          watchEs = new EventSource(`${getApiOrigin()}/plugins/finder-reveal/watch?path=${encodeURIComponent(filePath)}`);
          watchEs.addEventListener("reload", () => {
            if (hotReloadOn && iframeEl) {
              iframeEl.src = `${viewUrl}&live=1&_t=${Date.now()}`;
              showToast("🔥 检测到文件变更，画布已热刷新");
            }
          });
        };
        const stopWatch = () => {
          if (watchEs) { try { watchEs.close(); } catch {} watchEs = null; }
        };
        const hotBtn = mkBtn("🔥 热重载:开", () => {
          hotReloadOn = !hotReloadOn;
          hotBtn.textContent = hotReloadOn ? "🔥 热重载:开" : "热重载:关";
          if (hotReloadOn) startWatch();
          else stopWatch();
        });
        bar.appendChild(hotBtn);
        bar.appendChild(mkBtn("⬇️ 下载", () => {
          const a = document.createElement("a");
          a.href = `${viewUrl}&download=1`;
          a.download = baseName;
          a.click();
        }));
        bar.appendChild(mkBtn("↗️ 浏览器打开", () => void openPath(filePath, false)));
        bar.appendChild(mkBtn("📂 在 Finder 中显示", () => void openPath(filePath, true)));
        bar.appendChild(mkBtn("✕ 关闭", dismissPreviewModal));
        box.appendChild(bar);

        iframeEl = document.createElement("iframe");
        iframeEl.src = `${viewUrl}&live=1`;
        iframeEl.style.flex = "1";
        iframeEl.style.height = "100%";
        iframeEl.setAttribute("sandbox", "allow-scripts allow-forms allow-popups allow-modals");
        box.appendChild(iframeEl);

        const errBar = document.createElement("div");
        errBar.style.cssText = "display:none;padding:8px 12px;background:rgba(220,38,38,0.16);border-top:1px solid rgba(220,38,38,0.45);font-size:12px;align-items:center;gap:10px;";
        const errText = document.createElement("span");
        errText.style.cssText = "flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        let lastErrPayload = null;
        const fixBtn = mkBtn("🛠️ 一键带堆栈发给模型修复", () => {
          if (!lastErrPayload) return;
          const prompt = `请修复预览页面 ${filePath} 的运行时脚本错误：\n- 错误：${lastErrPayload.message}${lastErrPayload.line ? ` (第 ${lastErrPayload.line} 行)` : ""}\n${lastErrPayload.stack ? `- 堆栈：\n\`\`\`\n${lastErrPayload.stack.slice(0, 1200)}\n\`\`\`` : ""}`;
          if (sendToComposer(prompt, { autoSubmit: false })) {
            showToast("已将页面报错堆栈填入主输入框");
            dismissPreviewModal();
          }
        });
        errBar.appendChild(errText);
        errBar.appendChild(fixBtn);
        box.appendChild(errBar);

        const onMsg = (ev) => {
          if (!iframeEl || ev?.source !== iframeEl.contentWindow) return;
          const d = ev?.data;
          if (!d || d.type !== "dfr-html-error") return;
          lastErrPayload = d;
          errText.textContent = `❌ 页面脚本报错：${d.message}${d.line ? ` (L${d.line})` : ""}`;
          errBar.style.display = "flex";
        };
        window.addEventListener("message", onMsg);
        startWatch();
        modalDisposers.push(stopWatch, () => window.removeEventListener("message", onMsg));
      } else if (kind === "image") {
        let actualSize = false;
        const stage = document.createElement("div");
        stage.className = "dfr-image-stage";
        const zoomBtn = mkBtn("🔍 原始大小", () => {
          actualSize = !actualSize;
          stage.classList.toggle("dfr-image-actual", actualSize);
          zoomBtn.textContent = actualSize ? "🔍 适应窗口" : "🔍 原始大小";
        });
        bar.appendChild(zoomBtn);
        bar.appendChild(mkBtn("⬇️ 下载", () => {
          const a = document.createElement("a");
          a.href = `${viewUrl}&download=1`;
          a.download = baseName;
          a.click();
        }));
        bar.appendChild(mkBtn("↗️ 系统打开", () => void openPath(filePath, false, { expectFile: true })));
        bar.appendChild(mkBtn("📂 在 Finder 中显示", () => void openPath(filePath, true)));
        bar.appendChild(mkBtn("✕ 关闭", dismissPreviewModal));
        box.appendChild(bar);

        const img = document.createElement("img");
        img.src = viewUrl;
        img.alt = baseName;
        img.addEventListener("load", () => {
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            title.textContent = `${icon} ${baseName} (${img.naturalWidth}×${img.naturalHeight})`;
          }
        });
        img.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          zoomBtn.click();
        });
        img.addEventListener("error", () => {
          img.remove();
          const err = document.createElement("div");
          err.className = "dfr-image-error";
          err.textContent = "图片加载失败，可点击右上角「系统打开」或在 Finder 中查看。";
          stage.appendChild(err);
        });
        stage.appendChild(img);
        box.appendChild(stage);
      } else if (kind === "model3d") {
        const stage = document.createElement("div");
        stage.style.cssText = "display:flex;flex-direction:column;flex:1;min-height:0;";
        const dispose3d = mountInteractive3dViewer(stage, filePath, bar, mkBtn);
        modalDisposers.push(dispose3d);
        bar.appendChild(mkBtn("📂 在 Finder 中显示", () => void openPath(filePath, true)));
        bar.appendChild(mkBtn("✕ 关闭", dismissPreviewModal));
        box.appendChild(bar);
        box.appendChild(stage);
      } else {
        bar.appendChild(mkBtn("↗️ 默认应用打开", () => void openPath(filePath, false)));
        bar.appendChild(mkBtn("📂 在 Finder 中显示", () => void openPath(filePath, true)));
        bar.appendChild(mkBtn("✕ 关闭", dismissPreviewModal));
        box.appendChild(bar);
        const stage = document.createElement("div");
        stage.className = "dfr-media-stage";
        mediaEl = document.createElement(kind === "video" ? "video" : "audio");
        mediaEl.src = viewUrl;
        mediaEl.controls = true;
        mediaEl.autoplay = true;
        mediaEl.playsInline = true;
        stage.appendChild(mediaEl);
        box.appendChild(stage);
      }

      activeModalCleanup = () => {
        for (const fn of modalDisposers) { try { fn(); } catch {} }
      };

      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    function showContextMenu(x, y, filePath) {
      dismissMenu();
      const menu = document.createElement("div");
      menu.id = MENU_ID;

      const header = document.createElement("div");
      header.className = "dfr-path";
      header.title = filePath;
      header.textContent = filePath;
      menu.appendChild(header);

      const kind = previewKindOf(filePath);
      const items = [
        ...(kind
          ? [
              {
                label:
                  kind === "web"
                    ? "🌐 全高热重载预览 / 纠错画布"
                    : kind === "image"
                      ? "🖼️ 内置弹窗看图"
                      : kind === "model3d"
                        ? "🧊 3D 交互预览与闭合性体检"
                        : "▶️ 直接内置播放",
                action: () => showPreviewModal(filePath),
              },
            ]
          : []),
        {
          label: "📂 在 Finder 中显示",
          action: () => void openPath(filePath, true),
        },
        {
          label: "↗️ 用默认应用打开",
          action: () => void openPath(filePath, false),
        },
        {
          label: "🗜️ 打包为 ZIP（方便转发）",
          action: () => void zipPath(filePath),
        },
        {
          label: "📋 复制完整路径",
          action: async () => {
            try {
              await navigator.clipboard.writeText(filePath);
              showToast("已复制路径");
            } catch {
              showToast("复制失败");
            }
          },
        },
      ];

      for (const item of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dfr-item";
        btn.textContent = item.label;
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          dismissMenu();
          item.action();
        });
        menu.appendChild(btn);
      }

      document.body.appendChild(menu);
      const rect = menu.getBoundingClientRect();
      const left = Math.min(x, Math.max(8, window.innerWidth - rect.width - 8));
      const top = Math.min(y, Math.max(8, window.innerHeight - rect.height - 8));
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    }

    function showTableModal(tableEl) {
      dismissMenu();
      dismissPreviewModal();

      const overlay = document.createElement("div");
      overlay.id = MODAL_ID;
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) dismissPreviewModal();
      });

      const box = document.createElement("div");
      box.className = "dfr-modal-box";

      const bar = document.createElement("div");
      bar.className = "dfr-modal-bar";
      const title = document.createElement("div");
      title.className = "dfr-modal-title";
      title.textContent = "📊 表格全屏宽看";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "dfr-modal-btn";
      closeBtn.textContent = "✕ 关闭";
      closeBtn.addEventListener("click", dismissPreviewModal);
      bar.appendChild(title);
      bar.appendChild(closeBtn);
      box.appendChild(bar);

      const body = document.createElement("div");
      body.className = "dfr-table-modal-body";
      const clone = tableEl.cloneNode(true);
      clone.removeAttribute("data-dfr-table");
      clone.style.display = "";
      body.appendChild(clone);
      box.appendChild(body);

      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    function buildCardsFromTable(tableEl) {
      const wrap = document.createElement("div");
      wrap.className = "dfr-table-cards";

      const headerCells = Array.from(tableEl.querySelectorAll("thead tr:first-child th, thead tr:first-child td"));
      let bodyRows = Array.from(tableEl.querySelectorAll("tbody tr"));
      let headers = headerCells.map((el) => (el.textContent || "").trim());
      if (headers.length === 0) {
        const allRows = Array.from(tableEl.querySelectorAll("tr"));
        if (allRows.length > 0) {
          headers = Array.from(allRows[0].children).map((el) => (el.textContent || "").trim());
          bodyRows = allRows.slice(1);
        }
      }

      for (const tr of bodyRows) {
        const cells = Array.from(tr.children);
        if (cells.length === 0) continue;
        const card = document.createElement("div");
        card.className = "dfr-table-card";

        const head = document.createElement("div");
        head.className = "dfr-table-card-head";
        head.innerHTML = cells[0].innerHTML;
        card.appendChild(head);

        for (let i = 1; i < cells.length; i++) {
          const valHtml = cells[i].innerHTML.trim();
          if (!valHtml) continue;
          const row = document.createElement("div");
          row.className = "dfr-table-card-row";

          const key = document.createElement("div");
          key.className = "dfr-table-card-key";
          key.textContent = headers[i] || `列 ${i + 1}`;

          const val = document.createElement("div");
          val.className = "dfr-table-card-val";
          val.innerHTML = valHtml;

          row.appendChild(key);
          row.appendChild(val);
          card.appendChild(row);
        }
        wrap.appendChild(card);
      }
      return wrap;
    }

    const DSH_BRIEF_BLOCK_RE = /^(?:<!--\s*dsh-brief\b[\s\S]*-->|<dsh-brief\b[\s\S]*<\/dsh-brief>)$/i;

    function isInsideBriefExemptContext(el) {
      if (!el || typeof el.closest !== "function") return false;
      if (el.closest(`pre, code, kbd, samp, textarea, #${MODAL_ID}, #${RADAR_DRAWER_ID}`)) {
        return true;
      }
      if (el.tagName === "P" && typeof el.querySelector === "function") {
        const codeChild = el.querySelector("code, pre, kbd, samp");
        if (codeChild) {
          const ownText = (el.textContent || "").trim();
          const codeText = (codeChild.textContent || "").trim();
          if (ownText && ownText === codeText) return true;
        }
      }
      return false;
    }

    function setBriefHiddenState(el, hidden) {
      if (!el) return;
      if (hidden) {
        if (el.style) el.style.display = "none";
        el.setAttribute?.("aria-hidden", "true");
        el.setAttribute?.("data-dsh-brief-hidden", "1");
      } else if (el.getAttribute?.("data-dsh-brief-hidden") === "1") {
        if (el.style) el.style.display = "";
        el.removeAttribute?.("aria-hidden");
        el.removeAttribute?.("data-dsh-brief-hidden");
      }
    }

    function hideDshBriefBlocks(roots = null) {
      try {
        const scopeRoots =
          roots && typeof roots[Symbol.iterator] === "function"
            ? Array.from(roots).filter(Boolean)
            : typeof document !== "undefined"
              ? [document]
              : [];
        if (scopeRoots.length === 0) return;

        const seenBriefs = new Set();
        const seenParagraphs = new Set();

        for (const root of scopeRoots) {
          if (!root) continue;
          if (root.isConnected === false) continue;

          if (root.tagName === "DSH-BRIEF") seenBriefs.add(root);
          else if (root.tagName === "P") seenParagraphs.add(root);

          if (typeof root.querySelectorAll === "function") {
            const briefs = root.querySelectorAll("dsh-brief");
            for (const el of briefs) seenBriefs.add(el);
            const ps = root.querySelectorAll("p");
            for (const el of ps) seenParagraphs.add(el);
          }
        }

        for (const el of seenBriefs) {
          if (!el || el.nodeType !== 1) continue;
          if (isInsideBriefExemptContext(el)) {
            setBriefHiddenState(el, false);
            continue;
          }
          setBriefHiddenState(el, true);
        }

        for (const el of seenParagraphs) {
          if (!el || el.nodeType !== 1) continue;
          const txt = (el.textContent || "").trim();
          const lenStr = String(txt.length);
          const ds = el.dataset;
          if (ds && ds.dshBriefLen === lenStr && ds.dshBriefDone === "1") continue;

          if (isInsideBriefExemptContext(el)) {
            setBriefHiddenState(el, false);
            if (ds) {
              ds.dshBriefLen = lenStr;
              ds.dshBriefDone = "1";
            }
            continue;
          }

          if (!txt) {
            setBriefHiddenState(el, false);
            continue;
          }

          if (DSH_BRIEF_BLOCK_RE.test(txt)) {
            setBriefHiddenState(el, true);
            if (ds) {
              ds.dshBriefLen = lenStr;
              ds.dshBriefDone = "1";
            }
          } else {
            setBriefHiddenState(el, false);
            if (ds) {
              ds.dshBriefLen = lenStr;
              // 若前缀仍可能是未闭合的流式 dsh-brief 块，暂不锁定 Done，待闭合标签流式到达后复查
              const lower = txt.slice(0, 20).toLowerCase();
              const maybePartial = lower.startsWith("<!--") || lower.startsWith("<dsh-brief");
              ds.dshBriefDone = maybePartial ? "0" : "1";
            }
          }
        }
      } catch {}
    }

    function enhanceMarkdownTables(roots = null) {
      const scopeRoots =
        roots && typeof roots[Symbol.iterator] === "function"
          ? Array.from(roots).filter(Boolean)
          : typeof document !== "undefined"
            ? [document]
            : [];
      if (scopeRoots.length === 0) return;

      hideDshBriefBlocks(scopeRoots);

      const tableSet = new Set();
      for (const root of scopeRoots) {
        if (!root || root.isConnected === false) continue;
        if (root.tagName === "TABLE") tableSet.add(root);
        else if (typeof root.closest === "function") {
          const ancestorTable = root.closest("table");
          if (ancestorTable) tableSet.add(ancestorTable);
        }
        if (typeof root.querySelectorAll === "function") {
          const found = root.querySelectorAll("table");
          for (const t of found) tableSet.add(t);
        }
      }

      for (const table of tableSet) {
        if (table.closest(`#${MODAL_ID}`)) continue;
        const firstRow = table.querySelector("thead tr, tr");
        if (!firstRow) continue;
        const colCount = firstRow.children.length;
        const rowCount = table.querySelectorAll("tr").length;
        if (colCount < 2 || rowCount < 2) continue;

        table.setAttribute("data-dfr-table", "1");
        const scrollWrap = table.parentElement;
        if (scrollWrap && scrollWrap.tagName === "DIV" && scrollWrap.children.length === 1) {
          scrollWrap.style.overflowX = "visible";
        }

        if (colCount < 4) continue;

        const sig = `${colCount}x${rowCount}:${(table.textContent || "").length}`;
        const prevSig = table.getAttribute("data-dfr-sig");
        if (prevSig === sig) continue;
        table.setAttribute("data-dfr-sig", sig);

        const host = scrollWrap && scrollWrap.tagName === "DIV" && scrollWrap.children.length === 1 ? scrollWrap : table;
        const parent = host.parentElement;
        if (!parent) continue;

        const existingBar = host.previousElementSibling?.classList?.contains("dfr-table-bar")
          ? host.previousElementSibling
          : null;
        const existingCards = host.nextElementSibling?.classList?.contains("dfr-table-cards")
          ? host.nextElementSibling
          : null;
        const preferredMode = table.getAttribute("data-dfr-mode") || "cards";

        const cards = buildCardsFromTable(table);
        if (existingCards) existingCards.replaceWith(cards);
        else host.insertAdjacentElement("afterend", cards);

        const applyMode = (mode, toggleBtn) => {
          table.setAttribute("data-dfr-mode", mode);
          const liveCards = host.nextElementSibling?.classList?.contains("dfr-table-cards")
            ? host.nextElementSibling
            : null;
          if (mode === "cards") {
            host.style.display = "none";
            if (liveCards) liveCards.style.display = "flex";
            if (toggleBtn) toggleBtn.textContent = "切回横表";
          } else {
            host.style.display = "";
            if (liveCards) liveCards.style.display = "none";
            if (toggleBtn) toggleBtn.textContent = "卡片视图";
          }
        };

        let toggleBtn = existingBar?.querySelector("button[data-dfr-toggle]");
        if (!existingBar) {
          const bar = document.createElement("div");
          bar.className = "dfr-table-bar";

          toggleBtn = document.createElement("button");
          toggleBtn.type = "button";
          toggleBtn.setAttribute("data-dfr-toggle", "1");
          toggleBtn.addEventListener("click", () => {
            const cur = table.getAttribute("data-dfr-mode") || "cards";
            applyMode(cur === "cards" ? "table" : "cards", toggleBtn);
          });

          const zoomBtn = document.createElement("button");
          zoomBtn.type = "button";
          zoomBtn.textContent = "全屏宽看";
          zoomBtn.addEventListener("click", () => showTableModal(table));

          bar.appendChild(toggleBtn);
          bar.appendChild(zoomBtn);
          host.insertAdjacentElement("beforebegin", bar);
        }

        applyMode(preferredMode, toggleBtn);
      }
    }

    function createQuickDockComponent() {
      let ReactMod = null;
      try {
        ReactMod = require("react");
      } catch {
        return null;
      }
      const h = ReactMod?.createElement;
      const useState = ReactMod?.useState;
      const useEffect = ReactMod?.useEffect;
      const useRef = ReactMod?.useRef;
      if (typeof h !== "function" || typeof useState !== "function" || typeof useEffect !== "function") {
        return null;
      }

      const SafeQuickCompactDock = function SafeQuickCompactDock(props) {
        const dockSid = props?.sessionId || props?.session?.id || "";
        if (typeof dockSid === "string" && dockSid.trim()) {
          latestDockSessionId = dockSid.trim();
        }
        const [autoCompact, setAutoCompact] = useState(() => {
          try {
            return localStorage.getItem(AUTO_COMPACT_KEY) !== "0";
          } catch {
            return true;
          }
        });
        const [collapsed, setCollapsed] = useState(() => {
          try {
            return localStorage.getItem(COLLAPSED_KEY) === "1";
          } catch {
            return false;
          }
        });
        const AUTO_COMPACT_SWEET_SPOT = 65;
        const WARN_COMPACT_THRESHOLD = 55;
        const [pct, setPct] = useState(null);
        const [backendManaged, setBackendManaged] = useState(() => Boolean(window.__dshAgyLinkAutoCompactManaged));
        const autoCtrlRef = useRef(null);
        if (!autoCtrlRef.current) {
          autoCtrlRef.current = createAutoCompactController({
            sweetSpot: AUTO_COMPACT_SWEET_SPOT,
            resetPct: AUTO_COMPACT_SWEET_SPOT - 5,
            cooldownMs: 90_000,
          });
        }
        const autoRef = useRef(autoCompact);
        autoRef.current = autoCompact;

        useEffect(() => {
          const tick = () => {
            const nextPct = readContextPercent();
            const isBackendManaged = Boolean(window.__dshAgyLinkAutoCompactManaged);
            setPct(nextPct);
            setBackendManaged(isBackendManaged);
            const curSid = detectCurrentPageSessionId() || latestDockSessionId || "__default__";
            const shouldFire = autoCtrlRef.current.evaluate({
              sessionId: curSid,
              pct: nextPct,
              autoEnabled: autoRef.current,
              backendManaged: isBackendManaged,
              busy: isConversationBusy(),
              tailAlreadyCompacted: nextPct !== null && nextPct >= AUTO_COMPACT_SWEET_SPOT
                ? isConversationTailAlreadyCompacted(document)
                : false,
            });
            if (shouldFire) {
              if (sendToComposer("/acompact", { autoSubmit: true })) {
                showToast(`上下文已达 ${nextPct}%（甜点区阈值 ${AUTO_COMPACT_SWEET_SPOT}%），已自动触发 /acompact 压缩`);
              } else {
                autoCtrlRef.current.unlock(curSid);
              }
            }
          };
          tick();
          const timer = setInterval(tick, 2500);
          return () => clearInterval(timer);
        }, []);

        const onCompactClick = () => {
          if (isConversationBusy()) {
            showToast("当前正在回复中，稍等片刻再压缩");
            return;
          }
          const curSid = detectCurrentPageSessionId() || latestDockSessionId || "__default__";
          if (sendToComposer("/acompact", { autoSubmit: true })) {
            autoCtrlRef.current?.markCompacted(curSid);
            showToast("已发送 /acompact 压缩上下文");
          }
        };

        const onToggleAuto = () => {
          if (backendManaged) {
            showToast("已由底层 AGY_CLI_AUTO_COMPACT_OVERRIDE 统一托管自动压缩，避免双层失步");
            return;
          }
          const next = !autoCompact;
          setAutoCompact(next);
          try {
            localStorage.setItem(AUTO_COMPACT_KEY, next ? "1" : "0");
          } catch {}
          showToast(next ? `已开启 ≥${AUTO_COMPACT_SWEET_SPOT}% 甜点区自动压缩` : "已关闭自动压缩");
        };

        const onToggleCollapsed = () => {
          const next = !collapsed;
          setCollapsed(next);
          try {
            localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
          } catch {}
        };

        let compactClass = "dfr-pill";
        let compactLabel = "⚡ 压缩";
        if (pct !== null && pct >= AUTO_COMPACT_SWEET_SPOT) {
          compactClass = "dfr-pill dfr-pill--danger";
          compactLabel = `⚡ 立即压缩 ${pct}%`;
        } else if (pct !== null && pct >= WARN_COMPACT_THRESHOLD) {
          compactClass = "dfr-pill dfr-pill--warn";
          compactLabel = `⚡ 建议压缩 ${pct}%`;
        }

        const quickBtn = (label, cmd, autoSubmit, key) =>
          h(
            "button",
            {
              key,
              type: "button",
              className: "dfr-pill",
              onClick: () => sendToComposer(cmd, { autoSubmit }),
            },
            label,
          );

        return h(
          "div",
          { id: DOCK_ID, className: "dfr-dock" },
          h(
            "div",
            { className: "dfr-dock-group" },
            h(
              "button",
              {
                key: "compact",
                type: "button",
                className: compactClass,
                title: "一键发送 /acompact 压缩上下文",
                onClick: onCompactClick,
              },
              compactLabel,
            ),
            !collapsed &&
              h(
                "button",
                {
                  key: "auto",
                  type: "button",
                  className: backendManaged ? "dfr-pill" : autoCompact ? "dfr-pill dfr-pill--on" : "dfr-pill",
                  title: backendManaged
                    ? "已由 dsh-agy-link 底层 AGY_CLI_AUTO_COMPACT_OVERRIDE 单一托管，前端自动退让防失步"
                    : `上下文 ≥${AUTO_COMPACT_SWEET_SPOT}%（黄金甜点区）且空闲时自动发送 /acompact`,
                  onClick: onToggleAuto,
                },
                backendManaged ? "自动压缩:底层托管" : autoCompact ? "自动压缩:开" : "自动压缩:关",
              ),
            !collapsed && quickBtn("计划", "/plan ", false, "plan"),
            !collapsed && quickBtn("目标", "/goal ", false, "goal"),
            !collapsed && quickBtn("文档", "/md", true, "md"),
            h(
              "button",
              {
                key: "radar",
                type: "button",
                className: "dfr-pill",
                title: "一键呼出/收起 DSH 实时施工进度面板",
                onClick: () => toggleTaskRadarDrawer(),
              },
              "实时进度",
            ),
            h(
              "button",
              {
                key: "toggle",
                type: "button",
                className: "dfr-pill dfr-pill--toggle",
                title: collapsed ? "展开快捷指令条" : "收起快捷指令条",
                onClick: onToggleCollapsed,
              },
              collapsed ? "▸" : "▾",
            ),
          ),
        );
      };

      const ComponentBase = ReactMod?.Component;
      if (typeof ComponentBase !== "function") {
        return SafeQuickCompactDock;
      }

      return class QuickCompactDockBoundary extends ComponentBase {
        constructor(props) {
          super(props);
          this.state = { failed: false };
        }
        static getDerivedStateFromError() {
          return { failed: true };
        }
        componentDidCatch(err) {
          console.warn("[dsh-finder-reveal] QuickCompactDock error caught:", err);
        }
        render() {
          if (this.state.failed) return null;
          return h(SafeQuickCompactDock, this.props);
        }
      };
    }

    let activeDrawerCleanup = null;

    function formatCountdownClock(ms) {
      const totalSec = Math.max(0, Math.ceil((ms || 0) / 1000));
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function computeLiveProgressView(current, nowTs) {
      const isActive = current?.status === "running" || current?.status === "streaming";
      const elapsedMs =
        isActive && current?.turnStartedAt
          ? Math.max(0, nowTs - current.turnStartedAt)
          : current?.lastEventAt && current?.turnStartedAt && current.lastEventAt >= current.turnStartedAt
            ? current.lastEventAt - current.turnStartedAt
            : 0;

      const todos = Array.isArray(current?.todos) ? current.todos : [];
      const p = current?.progress || null;
      const isEstimatedPlan = p?.mode === "estimated";
      const hasPlan = (p && (p.mode === "todos" || p.mode === "estimated") && p.total > 0) || todos.length > 0;

      if (hasPlan) {
        const total = p?.total ?? todos.length;
        const done = p?.done ?? todos.filter((t) => t.status === "done" || t.status === "skipped").length;
        const inProgress = p?.inProgress ?? todos.filter((t) => t.status === "in_progress").length;
        const remaining = p?.remaining ?? Math.max(0, total - done);
        const percent = p?.percent ?? (total > 0 ? Math.round((done / total) * 100) : 0);

        let etaText = "—";
        let etaSub = isEstimatedPlan ? "估算倒计时" : "预计倒计时";
        let etaState = "none";

        if (remaining === 0) {
          etaText = "已完成";
          etaSub = "全部完成";
          etaState = "done";
        } else if (isActive && p?.etaTargetAt > 0) {
          const leftMs = p.etaTargetAt - nowTs;
          if (leftMs > 0) {
            etaText = formatCountdownClock(leftMs);
            etaSub = p.etaConfidence === "measured" ? "预计还剩" : "估算还剩";
            etaState = "counting";
          } else {
            etaText = `+${formatDurationShort(Math.abs(leftMs))}`;
            etaSub = "即将收尾 · 已超预估";
            etaState = "overtime";
          }
        } else if (p?.estimatedRemainingMs > 0) {
          etaText = formatCountdownClock(p.estimatedRemainingMs);
          etaSub = p.etaConfidence === "measured" ? "预计还剩" : "估算还剩";
          etaState = "counting";
        }

        const prefix = isEstimatedPlan ? "约 " : "";
        const summaryLine =
          remaining === 0
            ? `全部 ${total} 步已完成`
            : inProgress > 0
              ? `已做 ${done} 步 · 进行中 ${inProgress} 步 · 还剩 ${prefix}${remaining} 步`
              : `已做 ${done} 步 · 还剩 ${prefix}${remaining} 步（共 ${prefix}${total} 步）`;

        return {
          hasPlan: true,
          isEstimatedPlan,
          isActive,
          elapsedMs,
          total,
          done,
          inProgress,
          remaining,
          percent,
          etaText,
          etaSub,
          etaState,
          summaryLine,
          doneMetricVal: `${done}/${total}`,
          doneMetricLabel: isEstimatedPlan ? "已完成 / 预计总步数" : "已完成 / 总步数",
          remainMetricVal: remaining === 0 ? "0 步" : `${prefix}${remaining} 步`,
          remainMetricLabel: remaining === 0 ? "剩余步数（已清零）" : isEstimatedPlan ? "预计还剩" : "还剩步数",
        };
      }

      const doneTools = p?.done ?? current?.stats?.doneTools ?? Math.max(0, (current?.stats?.totalTools ?? 0) - (current?.stats?.runningTools ?? 0));
      const runningTools = p?.inProgress ?? current?.stats?.runningTools ?? 0;
      const totalTools = current?.stats?.totalTools ?? doneTools + runningTools;
      const summaryLine = isActive
        ? runningTools > 0
          ? `已执行 ${doneTools} 步 · 进行中 ${runningTools} 步`
          : doneTools > 0
            ? `已执行 ${doneTools} 步 · 正在推进下一步…`
            : "本轮刚启动，等待首个步骤…"
        : totalTools > 0
          ? `本轮共执行 ${totalTools} 步`
          : "等待当前会话开始执行";

      return {
        hasPlan: false,
        isActive,
        elapsedMs,
        total: null,
        done: doneTools,
        inProgress: runningTools,
        remaining: runningTools,
        percent: null,
        etaText: isActive ? "待拆清单" : "—",
        etaSub: isActive ? "暂无总步数" : "预计剩余",
        etaState: "none",
        summaryLine,
        doneMetricVal: `${doneTools} 步`,
        doneMetricLabel: "已执行步数",
        remainMetricVal: runningTools > 0 ? `${runningTools} 步进行中` : "—",
        remainMetricLabel: "剩余步数（无清单）",
      };
    }

    function formatDurationShort(ms) {
      const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
      if (totalSec < 60) return `${totalSec}s`;
      const m = Math.floor(totalSec / 60);
      const s = totalSec % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function formatStepMs(ms) {
      if (!ms || ms < 0) return "";
      if (ms < 1000) return `${ms}ms`;
      if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
      return formatDurationShort(ms);
    }

    function renderLivePulseIcon(h) {
      return h(
        "svg",
        {
          width: 14,
          height: 14,
          viewBox: "0 0 16 16",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          style: { display: "block" },
        },
        h("polyline", { points: "1.5 8.5 4.5 8.5 6.2 3.5 9.5 12.5 11.4 8.5 14.5 8.5" }),
      );
    }

    let runtimeCtx = null;
    let runtimeBetterSidebar = null;
    let latestDockSessionId = "";

    function readSessionIdFromSidebarRight(ctxObj) {
      try {
        const sr = ctxObj?.sidebarRight ?? ctxObj?.get?.("sidebarRight");
        const mounted = sr?.mounted;
        if (!mounted) return "";
        if (typeof mounted === "string") return mounted.trim();
        if (typeof mounted.getSnapshot === "function") {
          const snap = mounted.getSnapshot();
          if (typeof snap === "string" && snap.trim()) return snap.trim();
          if (typeof snap?.sessionId === "string" && snap.sessionId.trim()) return snap.sessionId.trim();
          if (typeof snap?.id === "string" && snap.id.trim()) return snap.id.trim();
        }
        if (typeof mounted.sessionId === "string" && mounted.sessionId.trim()) return mounted.sessionId.trim();
      } catch {}
      return "";
    }

    function detectCurrentPageSessionId() {
      // 1. Official betterSidebar active session snapshot (authoritative in DSH desktop)
      try {
        const bsSid = runtimeBetterSidebar?.getSnapshot?.()?.sessionId;
        if (typeof bsSid === "string" && bsSid.trim()) return bsSid.trim();
      } catch {}
      // 2. Official DSH sidebarRight.mounted active seat session
      const srSid = readSessionIdFromSidebarRight(runtimeCtx);
      if (srSid) return srSid;
      // 3. Session id received from conversation.input.right slot props
      if (latestDockSessionId) return latestDockSessionId;
      // 4. URL / DOM fallbacks
      if (typeof window === "undefined") return "";
      try {
        const href = `${window.location.pathname || ""} ${window.location.search || ""} ${window.location.hash || ""}`;
        const m = href.match(/session-[0-9a-f]{8}-[0-9a-f-]{12,}/i) || href.match(/session-[a-z0-9_-]{8,}/i);
        if (m && m[0]) return m[0];
        const params = new URLSearchParams(window.location.search || "");
        const qSid = params.get("sessionId") || params.get("session");
        if (qSid && qSid.trim()) return qSid.trim();
      } catch {}
      try {
        const el = document.querySelector("[data-session-id]");
        const attr = el?.getAttribute?.("data-session-id");
        if (attr && attr.trim()) return attr.trim();
      } catch {}
      return "";
    }

    function createDshLiveMonitorComponent() {
      const React = resolveReact();
      if (!React || typeof React.createElement !== "function") return null;
      const { useState, useEffect, useRef, useCallback } = React;
      const h = React.createElement;

      return function DshLiveMonitorPanel(props) {
        const propSessionId = props?.scope?.sessionId || props?.sessionId || "";
        const visible = props?.visible !== false;
        const [pageSessionId, setPageSessionId] = useState(() => propSessionId || detectCurrentPageSessionId());
        const [selectedSessionId, setSelectedSessionId] = useState(() => propSessionId || detectCurrentPageSessionId());
        const [payload, setPayload] = useState(null);
        const [nowTs, setNowTs] = useState(() => Date.now());
        const [connState, setConnState] = useState("connecting");
        const esRef = useRef(null);

        useEffect(() => {
          if (propSessionId) {
            setPageSessionId(propSessionId);
            setSelectedSessionId(propSessionId);
          }
        }, [propSessionId]);

        useEffect(() => {
          if (!visible) return undefined;
          const syncFromUrl = () => {
            const next = propSessionId || detectCurrentPageSessionId();
            if (!next) return;
            setPageSessionId((prev) => {
              if (prev !== next) {
                setSelectedSessionId(next);
                return next;
              }
              return prev;
            });
          };
          syncFromUrl();
          let offBs = null;
          try {
            if (typeof runtimeBetterSidebar?.subscribeSnapshot === "function") {
              offBs = runtimeBetterSidebar.subscribeSnapshot(() => syncFromUrl());
            }
          } catch {}
          window.addEventListener("popstate", syncFromUrl);
          window.addEventListener("hashchange", syncFromUrl);
          const urlPoll = setInterval(syncFromUrl, 800);
          return () => {
            if (typeof offBs === "function") {
              try {
                offBs();
              } catch {}
            }
            window.removeEventListener("popstate", syncFromUrl);
            window.removeEventListener("hashchange", syncFromUrl);
            clearInterval(urlPoll);
          };
        }, [visible, propSessionId]);

        const effectiveSessionId = selectedSessionId || pageSessionId || propSessionId || "";
        const fetchSeqRef = useRef(0);
        const fetchAbortRef = useRef(null);

        const fetchOnce = useCallback(async () => {
          const seq = ++fetchSeqRef.current;
          try { fetchAbortRef.current?.abort(); } catch {}
          const abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
          fetchAbortRef.current = abortCtrl;
          try {
            const q = effectiveSessionId ? `?sessionId=${encodeURIComponent(effectiveSessionId)}` : "";
            const res = await fetch(`${getApiOrigin()}/plugins/finder-reveal/live${q}`, {
              cache: "no-store",
              ...(abortCtrl ? { signal: abortCtrl.signal } : {}),
            });
            if (!res.ok || seq !== fetchSeqRef.current) return;
            const data = await res.json();
            if (seq !== fetchSeqRef.current) return;
            if (data && data.ok) {
              setPayload(data);
              setConnState("live");
            }
          } catch (err) {
            if (err?.name === "AbortError" || seq !== fetchSeqRef.current) return;
            setConnState("offline");
          }
        }, [effectiveSessionId]);

        useEffect(() => {
          if (!visible) return undefined;
          let closed = false;
          void fetchOnce();

          const q = effectiveSessionId ? `?sessionId=${encodeURIComponent(effectiveSessionId)}` : "";
          const streamUrl = `${getApiOrigin()}/plugins/finder-reveal/live/stream${q}`;
          let es = null;
          try {
            es = new EventSource(streamUrl);
            esRef.current = es;
            es.addEventListener("snapshot", (ev) => {
              if (closed) return;
              try {
                const parsed = JSON.parse(ev.data);
                if (parsed && parsed.ok) {
                  setPayload(parsed);
                  setConnState("live");
                }
              } catch {}
            });
            es.onerror = () => {
              if (!closed) setConnState("reconnecting");
            };
          } catch {
            setConnState("offline");
          }

          return () => {
            closed = true;
            fetchSeqRef.current += 1;
            try { fetchAbortRef.current?.abort(); } catch {}
            fetchAbortRef.current = null;
            if (es) {
              try {
                es.close();
              } catch {}
            }
            esRef.current = null;
          };
        }, [visible, effectiveSessionId, fetchOnce]);

        const current = payload?.current || null;
        const sessions = Array.isArray(payload?.sessions) ? payload.sessions : [];
        const isActive = current?.status === "running" || current?.status === "streaming";
        const isError = current?.status === "error";

        useEffect(() => {
          if (!visible || !isActive) return undefined;
          const timer = setInterval(() => setNowTs(Date.now()), 1000);
          return () => clearInterval(timer);
        }, [visible, isActive]);

        const pv = computeLiveProgressView(current, nowTs);
        const todos = Array.isArray(current?.todos) ? current.todos : [];
        const subagents = Array.isArray(current?.subagents) ? current.subagents : [];
        const steps = Array.isArray(current?.steps) ? current.steps : [];

        const dotClass = isActive
          ? "dfr-live-dot dfr-live-dot--active"
          : isError
            ? "dfr-live-dot dfr-live-dot--error"
            : "dfr-live-dot";
        const badgeClass = isActive
          ? "dfr-live-badge dfr-live-badge--active"
          : isError
            ? "dfr-live-badge dfr-live-badge--error"
            : "dfr-live-badge";
        const etaPillClass =
          pv.etaState === "counting"
            ? "dfr-live-eta-pill dfr-live-eta-pill--counting"
            : pv.etaState === "overtime"
              ? "dfr-live-eta-pill dfr-live-eta-pill--overtime"
              : pv.etaState === "done"
                ? "dfr-live-eta-pill dfr-live-eta-pill--done"
                : "dfr-live-eta-pill";

        return h(
          "div",
          { className: "dfr-live-root" },
          // Card 1: Session header, progress bar, countdown & 4-grid metrics
          h(
            "div",
            { className: "dfr-live-card" },
            h(
              "div",
              { className: "dfr-live-row" },
              sessions.length > 1
                ? h(
                    "select",
                    {
                      className: "dfr-live-select",
                      value: current?.sessionId || effectiveSessionId,
                      onChange: (e) => setSelectedSessionId(e.target.value),
                      title: "切换查看本机其他活跃 DSH 会话",
                    },
                    sessions.map((s) =>
                      h(
                        "option",
                        { key: s.sessionId, value: s.sessionId },
                        `${s.status === "running" || s.status === "streaming" ? "● " : ""}${s.title}`,
                      ),
                    ),
                  )
                : h("div", { className: "dfr-live-title" }, current?.title || "等待当前 DSH 会话活动"),
              h(
                "button",
                {
                  type: "button",
                  className: "dfr-live-icon-btn",
                  onClick: () => void fetchOnce(),
                  title: "立即同步最新状态",
                },
                "刷新",
              ),
            ),
            h(
              "div",
              { className: "dfr-live-row" },
              h(
                "span",
                { className: badgeClass },
                h("span", { className: dotClass }),
                h("span", null, current?.phaseLabel || (connState === "offline" ? "未连接" : "空闲")),
              ),
              pv.etaState !== "none"
                ? h(
                    "span",
                    { className: etaPillClass, title: pv.etaSub },
                    pv.etaState === "counting"
                      ? `剩 ${pv.etaText}`
                      : pv.etaState === "overtime"
                        ? `收尾 ${pv.etaText}`
                        : pv.etaText,
                  )
                : h(
                    "span",
                    { className: "dfr-live-sub" },
                    pv.elapsedMs > 0 ? `已用 ${formatDurationShort(pv.elapsedMs)}` : connState === "live" ? "实时同步中" : "连接中…",
                  ),
            ),
            current &&
              h(
                "div",
                { className: "dfr-live-progress-wrap" },
                h(
                  "div",
                  { className: "dfr-live-progress-head" },
                  h("span", { className: "dfr-live-progress-summary" }, pv.summaryLine),
                  pv.hasPlan
                    ? h("span", { className: "dfr-live-progress-pct" }, `${pv.percent}%`)
                    : h("span", { className: "dfr-live-sub" }, pv.elapsedMs > 0 ? `已用 ${formatDurationShort(pv.elapsedMs)}` : ""),
                ),
                h(
                  "div",
                  { className: "dfr-live-bar-track" },
                  pv.hasPlan
                    ? h("div", { className: "dfr-live-bar-fill", style: { width: `${pv.percent}%` } })
                    : pv.isActive
                      ? h("div", { className: "dfr-live-bar-fill dfr-live-bar-fill--indeterminate" })
                      : h("div", { className: "dfr-live-bar-fill", style: { width: pv.done > 0 ? "100%" : "0%" } }),
                ),
              ),
            current &&
              h(
                "div",
                { className: "dfr-live-metrics" },
                h(
                  "div",
                  { className: "dfr-live-metric" },
                  h("span", { className: "dfr-live-metric-val" }, pv.doneMetricVal),
                  h("span", { className: "dfr-live-metric-label" }, pv.doneMetricLabel),
                ),
                h(
                  "div",
                  { className: "dfr-live-metric" },
                  h("span", { className: "dfr-live-metric-val" }, pv.remainMetricVal),
                  h("span", { className: "dfr-live-metric-label" }, pv.remainMetricLabel),
                ),
                h(
                  "div",
                  {
                    className:
                      pv.etaState === "counting"
                        ? "dfr-live-metric dfr-live-metric--accent"
                        : pv.etaState === "overtime"
                          ? "dfr-live-metric dfr-live-metric--warn"
                          : "dfr-live-metric",
                  },
                  h("span", { className: "dfr-live-metric-val" }, pv.etaText),
                  h("span", { className: "dfr-live-metric-label" }, pv.etaSub),
                ),
                h(
                  "div",
                  { className: "dfr-live-metric" },
                  h("span", { className: "dfr-live-metric-val" }, pv.elapsedMs > 0 ? formatDurationShort(pv.elapsedMs) : "0s"),
                  h(
                    "span",
                    { className: "dfr-live-metric-label" },
                    `已耗时 · 改 ${current.stats?.editedFiles ?? 0} 文件`,
                  ),
                ),
              ),
            isActive &&
              current?.liveText &&
              h("div", { className: "dfr-live-stream-box", title: current.liveText }, current.liveText),
          ),

          // Card 2: Goal & Todos (only shown when present)
          (current?.goal || todos.length > 0) &&
            h(
              "div",
              { className: "dfr-live-card" },
              h(
                "div",
                { className: "dfr-live-sec-head" },
                h("span", null, current?.goal ? `目标 · ${current.goal.title}` : pv.isEstimatedPlan ? "阶段进度（智能估步）" : "步骤清单"),
                todos.length > 0 &&
                  h("span", { className: "dfr-live-sub" }, `已做 ${pv.done} / 还剩 ${pv.remaining}`),
              ),
              todos.length > 0 &&
                h(
                  "div",
                  { className: "dfr-live-list" },
                  todos.map((item, idx) => {
                    const tDot =
                      item.status === "done"
                        ? "dfr-live-dot dfr-live-dot--done"
                        : item.status === "in_progress"
                          ? "dfr-live-dot dfr-live-dot--active"
                          : item.status === "failed"
                            ? "dfr-live-dot dfr-live-dot--error"
                            : "dfr-live-dot";
                    return h(
                      "div",
                      {
                        key: `${idx}-${item.title}`,
                        className: item.status === "done" ? "dfr-live-todo dfr-live-todo--done" : "dfr-live-todo",
                      },
                      h("span", { className: tDot, style: { marginTop: "5px" } }),
                      h("span", { className: "dfr-live-todo-idx" }, `${idx + 1}/${todos.length}`),
                      h("span", null, item.title),
                    );
                  }),
                ),
            ),

          // Card 3: Subagents (only shown when present)
          subagents.length > 0 &&
            h(
              "div",
              { className: "dfr-live-card" },
              h(
                "div",
                { className: "dfr-live-sec-head" },
                h("span", null, "子助手线程"),
                h(
                  "span",
                  { className: "dfr-live-sub" },
                  `${subagents.filter((s) => s.activity === "running").length} 运行中`,
                ),
              ),
              h(
                "div",
                { className: "dfr-live-list" },
                subagents.map((sub) =>
                  h(
                    "div",
                    {
                      key: sub.id,
                      className: "dfr-live-step",
                      style: { paddingLeft: `${8 + Math.min(3, Math.max(0, (sub.depth || 1) - 1)) * 12}px` },
                    },
                    h("span", {
                      className: sub.activity === "running" ? "dfr-live-dot dfr-live-dot--active" : "dfr-live-dot dfr-live-dot--done",
                    }),
                    h("span", { className: "dfr-live-step-detail" }, sub.label),
                    h("span", { className: "dfr-live-step-time" }, sub.activity === "running" ? "运行中" : "已结束"),
                  ),
                ),
              ),
            ),

          // Card 4: Live execution timeline
          h(
            "div",
            { className: "dfr-live-card" },
            h(
              "div",
              { className: "dfr-live-sec-head" },
              h("span", null, "执行时间轴"),
              h(
                "span",
                { className: "dfr-live-sub" },
                steps.length > 0
                  ? `已完成 ${current?.stats?.doneTools ?? 0} · 进行中 ${current?.stats?.runningTools ?? 0}`
                  : "暂无工具记录",
              ),
            ),
            steps.length === 0
              ? h("div", { className: "dfr-live-empty" }, "当前会话开始调用读写文件或执行命令后，这里会实时同步每一步进度。")
              : h(
                  "div",
                  { className: "dfr-live-list" },
                  steps.map((step) => {
                    const sDot =
                      step.status === "running"
                        ? "dfr-live-dot dfr-live-dot--active"
                        : step.status === "error"
                          ? "dfr-live-dot dfr-live-dot--error"
                          : "dfr-live-dot dfr-live-dot--done";
                    const liveStepElapsed =
                      step.status === "running" && step.startedAt
                        ? Math.max(0, nowTs - step.startedAt)
                        : step.durationMs;
                    return h(
                      "div",
                      { key: step.callId, className: "dfr-live-step", title: `${step.actionLabel}: ${step.detail}` },
                      h("span", { className: sDot }),
                      step.stepIndex && h("span", { className: "dfr-live-step-idx" }, `#${step.stepIndex}`),
                      h("span", { className: "dfr-live-step-tag" }, step.actionLabel),
                      h("span", { className: "dfr-live-step-detail" }, step.detail),
                      liveStepElapsed > 0 &&
                        h(
                          "span",
                          { className: "dfr-live-step-time" },
                          step.status === "running" ? `跑 ${formatStepMs(liveStepElapsed)}` : formatStepMs(liveStepElapsed),
                        ),
                      step.filePath &&
                        h(
                          "button",
                          {
                            type: "button",
                            className: "dfr-live-step-link",
                            title: `在访达中定位：${step.filePath}`,
                            onClick: () => void openPath(step.filePath, true),
                          },
                          "定位",
                        ),
                    );
                  }),
                ),
          ),
        );
      };
    }

    function dismissTaskRadarDrawer() {
      if (typeof activeDrawerCleanup === "function") {
        try {
          activeDrawerCleanup();
        } catch {}
        activeDrawerCleanup = null;
      }
      document.getElementById(RADAR_DRAWER_ID)?.remove();
    }

    function renderLiveDrawerDom(container, data, nowTs = Date.now(), opts = {}) {
      container.textContent = "";
      const root = document.createElement("div");
      root.className = "dfr-live-root";
      const current = data?.current || null;
      const sessions = Array.isArray(data?.sessions) ? data.sessions : [];
      const isActive = current?.status === "running" || current?.status === "streaming";
      const isError = current?.status === "error";
      const pv = computeLiveProgressView(current, nowTs);
      const todos = Array.isArray(current?.todos) ? current.todos : [];

      const headCard = document.createElement("div");
      headCard.className = "dfr-live-card";
      const row1 = document.createElement("div");
      row1.className = "dfr-live-row";
      if (sessions.length > 1 && typeof opts.onSelectSession === "function") {
        const sel = document.createElement("select");
        sel.className = "dfr-live-select";
        sel.title = "切换查看其他独立线程的进度";
        for (const s of sessions) {
          const opt = document.createElement("option");
          opt.value = s.sessionId;
          opt.textContent = `${s.status === "running" || s.status === "streaming" ? "● " : ""}${s.title}`;
          sel.appendChild(opt);
        }
        sel.value = current?.sessionId || opts.selectedSessionId || sessions[0]?.sessionId || "";
        sel.onchange = (e) => opts.onSelectSession(e.target.value);
        row1.appendChild(sel);
      } else {
        const title = document.createElement("div");
        title.className = "dfr-live-title";
        title.textContent = current?.title || "等待当前 DSH 线程活动";
        row1.appendChild(title);
      }
      headCard.appendChild(row1);

      const row2 = document.createElement("div");
      row2.className = "dfr-live-row";
      const badge = document.createElement("span");
      badge.className = isActive ? "dfr-live-badge dfr-live-badge--active" : isError ? "dfr-live-badge dfr-live-badge--error" : "dfr-live-badge";
      const dot = document.createElement("span");
      dot.className = isActive ? "dfr-live-dot dfr-live-dot--active" : isError ? "dfr-live-dot dfr-live-dot--error" : "dfr-live-dot";
      const lbl = document.createElement("span");
      lbl.textContent = current?.phaseLabel || "空闲";
      badge.appendChild(dot);
      badge.appendChild(lbl);
      row2.appendChild(badge);

      const etaPill = document.createElement("span");
      if (pv.etaState !== "none") {
        etaPill.className =
          pv.etaState === "counting"
            ? "dfr-live-eta-pill dfr-live-eta-pill--counting"
            : pv.etaState === "overtime"
              ? "dfr-live-eta-pill dfr-live-eta-pill--overtime"
              : "dfr-live-eta-pill dfr-live-eta-pill--done";
        etaPill.textContent =
          pv.etaState === "counting" ? `剩 ${pv.etaText}` : pv.etaState === "overtime" ? `收尾 ${pv.etaText}` : pv.etaText;
      } else {
        etaPill.className = "dfr-live-sub";
        etaPill.textContent = pv.elapsedMs > 0 ? `已用 ${formatDurationShort(pv.elapsedMs)}` : "实时同步中";
      }
      row2.appendChild(etaPill);
      headCard.appendChild(row2);

      if (current) {
        const progWrap = document.createElement("div");
        progWrap.className = "dfr-live-progress-wrap";
        const progHead = document.createElement("div");
        progHead.className = "dfr-live-progress-head";
        const sumSpan = document.createElement("span");
        sumSpan.className = "dfr-live-progress-summary";
        sumSpan.textContent = pv.summaryLine;
        progHead.appendChild(sumSpan);
        if (pv.hasPlan) {
          const pctSpan = document.createElement("span");
          pctSpan.className = "dfr-live-progress-pct";
          pctSpan.textContent = `${pv.percent}%`;
          progHead.appendChild(pctSpan);
        }
        progWrap.appendChild(progHead);

        const track = document.createElement("div");
        track.className = "dfr-live-bar-track";
        const fill = document.createElement("div");
        if (pv.hasPlan) {
          fill.className = "dfr-live-bar-fill";
          fill.style.width = `${pv.percent}%`;
        } else if (pv.isActive) {
          fill.className = "dfr-live-bar-fill dfr-live-bar-fill--indeterminate";
        } else {
          fill.className = "dfr-live-bar-fill";
          fill.style.width = pv.done > 0 ? "100%" : "0%";
        }
        track.appendChild(fill);
        progWrap.appendChild(track);
        headCard.appendChild(progWrap);

        const metrics = document.createElement("div");
        metrics.className = "dfr-live-metrics";
        const metricRows = [
          [pv.doneMetricVal, pv.doneMetricLabel, ""],
          [pv.remainMetricVal, pv.remainMetricLabel, ""],
          [
            pv.etaText,
            pv.etaSub,
            pv.etaState === "counting" ? " dfr-live-metric--accent" : pv.etaState === "overtime" ? " dfr-live-metric--warn" : "",
          ],
          [pv.elapsedMs > 0 ? formatDurationShort(pv.elapsedMs) : "0s", `已耗时 · 改 ${current.stats?.editedFiles ?? 0} 文件`, ""],
        ];
        for (const [val, nameText, extraCls] of metricRows) {
          const m = document.createElement("div");
          m.className = `dfr-live-metric${extraCls}`;
          const v = document.createElement("span");
          v.className = "dfr-live-metric-val";
          v.textContent = String(val);
          const l = document.createElement("span");
          l.className = "dfr-live-metric-label";
          l.textContent = nameText;
          m.appendChild(v);
          m.appendChild(l);
          metrics.appendChild(m);
        }
        headCard.appendChild(metrics);
      }
      root.appendChild(headCard);

      if (current?.goal || todos.length > 0) {
        const todoCard = document.createElement("div");
        todoCard.className = "dfr-live-card";
        const tHead = document.createElement("div");
        tHead.className = "dfr-live-sec-head";
        const tTitle = document.createElement("span");
        tTitle.textContent = current?.goal ? `目标 · ${current.goal.title}` : pv.isEstimatedPlan ? "阶段进度（智能估步）" : "步骤清单";
        tHead.appendChild(tTitle);
        if (todos.length > 0) {
          const tSub = document.createElement("span");
          tSub.className = "dfr-live-sub";
          tSub.textContent = `已做 ${pv.done} / 还剩 ${pv.remaining}`;
          tHead.appendChild(tSub);
        }
        todoCard.appendChild(tHead);

        if (todos.length > 0) {
          const tList = document.createElement("div");
          tList.className = "dfr-live-list";
          todos.forEach((item, idx) => {
            const row = document.createElement("div");
            row.className = item.status === "done" ? "dfr-live-todo dfr-live-todo--done" : "dfr-live-todo";
            const tDot = document.createElement("span");
            tDot.className =
              item.status === "done"
                ? "dfr-live-dot dfr-live-dot--done"
                : item.status === "in_progress"
                  ? "dfr-live-dot dfr-live-dot--active"
                  : item.status === "failed"
                    ? "dfr-live-dot dfr-live-dot--error"
                    : "dfr-live-dot";
            tDot.style.marginTop = "5px";
            const idxSpan = document.createElement("span");
            idxSpan.className = "dfr-live-todo-idx";
            idxSpan.textContent = `${idx + 1}/${todos.length}`;
            const textSpan = document.createElement("span");
            textSpan.textContent = item.title;
            row.appendChild(tDot);
            row.appendChild(idxSpan);
            row.appendChild(textSpan);
            tList.appendChild(row);
          });
          todoCard.appendChild(tList);
        }
        root.appendChild(todoCard);
      }

      const stepsCard = document.createElement("div");
      stepsCard.className = "dfr-live-card";
      const secHead = document.createElement("div");
      secHead.className = "dfr-live-sec-head";
      const secTitle = document.createElement("span");
      secTitle.textContent = "执行时间轴";
      const secSub = document.createElement("span");
      secSub.className = "dfr-live-sub";
      const steps = Array.isArray(current?.steps) ? current.steps : [];
      secSub.textContent =
        steps.length > 0
          ? `已完成 ${current?.stats?.doneTools ?? 0} · 进行中 ${current?.stats?.runningTools ?? 0}`
          : "暂无工具记录";
      secHead.appendChild(secTitle);
      secHead.appendChild(secSub);
      stepsCard.appendChild(secHead);

      const list = document.createElement("div");
      list.className = "dfr-live-list";
      if (steps.length === 0) {
        const empty = document.createElement("div");
        empty.className = "dfr-live-empty";
        empty.textContent = "当前会话开始调用读写文件或执行命令后，这里会实时同步每一步进度。";
        list.appendChild(empty);
      } else {
        for (const step of steps) {
          const item = document.createElement("div");
          item.className = "dfr-live-step";
          const sDot = document.createElement("span");
          sDot.className = step.status === "running" ? "dfr-live-dot dfr-live-dot--active" : step.status === "error" ? "dfr-live-dot dfr-live-dot--error" : "dfr-live-dot dfr-live-dot--done";
          item.appendChild(sDot);
          if (step.stepIndex) {
            const idxEl = document.createElement("span");
            idxEl.className = "dfr-live-step-idx";
            idxEl.textContent = `#${step.stepIndex}`;
            item.appendChild(idxEl);
          }
          const tag = document.createElement("span");
          tag.className = "dfr-live-step-tag";
          tag.textContent = step.actionLabel;
          const detail = document.createElement("span");
          detail.className = "dfr-live-step-detail";
          detail.textContent = step.detail;
          item.appendChild(tag);
          item.appendChild(detail);
          const liveStepElapsed =
            step.status === "running" && step.startedAt
              ? Math.max(0, nowTs - step.startedAt)
              : step.durationMs;
          if (liveStepElapsed > 0) {
            const tm = document.createElement("span");
            tm.className = "dfr-live-step-time";
            tm.textContent = step.status === "running" ? `跑 ${formatStepMs(liveStepElapsed)}` : formatStepMs(liveStepElapsed);
            item.appendChild(tm);
          }
          if (step.filePath) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "dfr-live-step-link";
            btn.textContent = "定位";
            btn.onclick = () => void openPath(step.filePath, true);
            item.appendChild(btn);
          }
          list.appendChild(item);
        }
      }
      stepsCard.appendChild(list);
      root.appendChild(stepsCard);
      container.appendChild(root);
    }

    function openTaskRadarDrawer() {
      dismissTaskRadarDrawer();
      const drawer = document.createElement("aside");
      drawer.id = RADAR_DRAWER_ID;
      drawer.setAttribute("role", "complementary");
      drawer.setAttribute("aria-label", "DSH 实时进度");

      const head = document.createElement("div");
      head.className = "dfr-drawer-head";
      const title = document.createElement("span");
      title.textContent = "DSH 实时进度";

      const actions = document.createElement("div");
      actions.style.display = "flex";
      actions.style.gap = "6px";

      const body = document.createElement("div");
      body.className = "dfr-drawer-body";

      let latestData = null;
      let pageSid = detectCurrentPageSessionId();
      let selectedSid = pageSid;
      let es = null;
      let drawerClosed = false;
      let fetchSeq = 0;
      let fetchAbort = null;

      const renderLatest = () => {
        if (drawerClosed) return;
        if (latestData) {
          renderLiveDrawerDom(body, latestData, Date.now(), {
            selectedSessionId: selectedSid,
            onSelectSession: (nextSid) => {
              if (!nextSid || nextSid === selectedSid) return;
              selectedSid = nextSid;
              connectStream();
            },
          });
        }
      };

      const fetchAndRender = async () => {
        const seq = ++fetchSeq;
        const targetSid = selectedSid;
        try { fetchAbort?.abort(); } catch {}
        const abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
        fetchAbort = abortCtrl;
        try {
          const q = targetSid ? `?sessionId=${encodeURIComponent(targetSid)}` : "";
          const res = await fetch(`${getApiOrigin()}/plugins/finder-reveal/live${q}`, {
            cache: "no-store",
            ...(abortCtrl ? { signal: abortCtrl.signal } : {}),
          });
          if (drawerClosed || seq !== fetchSeq || targetSid !== selectedSid) return;
          const data = await res.json();
          if (drawerClosed || seq !== fetchSeq || targetSid !== selectedSid) return;
          if (data && data.ok) {
            latestData = data;
            renderLatest();
          }
        } catch {}
      };

      const connectStream = () => {
        if (drawerClosed) return;
        if (es) {
          try {
            es.close();
          } catch {}
          es = null;
        }
        void fetchAndRender();
        try {
          const streamSid = selectedSid;
          const q = streamSid ? `?sessionId=${encodeURIComponent(streamSid)}` : "";
          es = new EventSource(`${getApiOrigin()}/plugins/finder-reveal/live/stream${q}`);
          es.addEventListener("snapshot", (ev) => {
            if (drawerClosed || streamSid !== selectedSid) return;
            try {
              const parsed = JSON.parse(ev.data);
              if (parsed && parsed.ok) {
                latestData = parsed;
                renderLatest();
              }
            } catch {}
          });
        } catch {}
      };

      const reloadBtn = document.createElement("button");
      reloadBtn.type = "button";
      reloadBtn.className = "dfr-live-icon-btn";
      reloadBtn.textContent = "刷新";
      reloadBtn.onclick = () => void fetchAndRender();

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "dfr-live-icon-btn";
      closeBtn.textContent = "收起";
      closeBtn.onclick = dismissTaskRadarDrawer;

      actions.appendChild(reloadBtn);
      actions.appendChild(closeBtn);
      head.appendChild(title);
      head.appendChild(actions);
      drawer.appendChild(head);
      drawer.appendChild(body);
      document.body.appendChild(drawer);

      connectStream();
      const syncActiveSession = () => {
        if (drawerClosed) return false;
        const curPageSid = detectCurrentPageSessionId();
        if (curPageSid && curPageSid !== pageSid) {
          pageSid = curPageSid;
          selectedSid = curPageSid;
          connectStream();
          return true;
        }
        return false;
      };
      let offBsSub = null;
      try {
        if (typeof runtimeBetterSidebar?.subscribeSnapshot === "function") {
          offBsSub = runtimeBetterSidebar.subscribeSnapshot(() => {
            syncActiveSession();
          });
        }
      } catch {}
      const tickTimer = setInterval(() => {
        if (drawerClosed || (typeof document !== "undefined" && document.hidden)) return;
        if (syncActiveSession()) return;
        const st = latestData?.current?.status;
        if (st === "running" || st === "streaming") {
          renderLatest();
        }
      }, 1000);

      activeDrawerCleanup = () => {
        drawerClosed = true;
        fetchSeq += 1;
        try { fetchAbort?.abort(); } catch {}
        fetchAbort = null;
        clearInterval(tickTimer);
        if (typeof offBsSub === "function") {
          try {
            offBsSub();
          } catch {}
        }
        if (es) {
          try {
            es.close();
          } catch {}
        }
        es = null;
      };
    }

    function toggleTaskRadarDrawer() {
      if (document.getElementById(RADAR_DRAWER_ID)) {
        dismissTaskRadarDrawer();
      } else {
        openTaskRadarDrawer();
      }
    }

    function isElementEffectivelyVisible(el) {
      if (!el || el.hidden) return false;
      try {
        if (typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
          const style = window.getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden") return false;
        }
      } catch {}
      if (typeof el.getBoundingClientRect === "function") {
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 && rect.height <= 0) return false;
      }
      return true;
    }

    /**
     * Self-heal stale `data-lc-surface` left on `[data-conversation-scroll]` by `dsh-context`,
     * whose CSS hides `[data-composer-seat]` with `display: none`.
     * Only removes the attribute when no visible dsh-context view (`.lc-root` / `.lc-fleet`) exists inside.
     */
    function healStaleContextSurface(doc) {
      const rootDoc = doc ?? (typeof document !== "undefined" ? document : null);
      if (!rootDoc || typeof rootDoc.querySelectorAll !== "function") return 0;
      const marked = rootDoc.querySelectorAll("[data-conversation-scroll][data-lc-surface]");
      let healed = 0;
      for (const scroller of marked) {
        const surfaces = scroller.querySelectorAll(".lc-root, .lc-fleet");
        let hasVisibleSurface = false;
        for (const el of surfaces) {
          if (isElementEffectivelyVisible(el)) {
            hasVisibleSurface = true;
            break;
          }
        }
        if (!hasVisibleSurface) {
          scroller.removeAttribute("data-lc-surface");
          healed += 1;
        }
      }
      return healed;
    }

    const recentClientErrors = [];
    function recordClientError(kind, msg, stack) {
      recentClientErrors.push({
        ts: new Date().toISOString(),
        kind,
        msg: String(msg || "").slice(0, 240),
        stack: String(stack || "").slice(0, 300),
      });
      if (recentClientErrors.length > 5) recentClientErrors.shift();
    }

    function readElemAttrs(el) {
      if (!el || !el.attributes) return {};
      const out = {};
      for (const a of Array.from(el.attributes)) {
        if (a.name.startsWith("data-") || a.name === "class" || a.name === "id" || a.name === "hidden") {
          out[a.name] = String(a.value || "").slice(0, 140);
        }
      }
      return out;
    }

    function roundRect(el) {
      if (!el || typeof el.getBoundingClientRect !== "function") return null;
      const r = el.getBoundingClientRect();
      return {
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        left: Math.round(r.left),
        right: Math.round(r.right),
        width: Math.round(r.width),
        height: Math.round(r.height),
      };
    }

    function inspectComposerHealth(doc) {
      const rootDoc = doc ?? (typeof document !== "undefined" ? document : null);
      if (!rootDoc || typeof rootDoc.querySelector !== "function") {
        return { inConversation: false, missing: false, missingReason: null };
      }
      const winH = typeof window !== "undefined" && Number.isFinite(window.innerHeight) ? window.innerHeight : 900;
      const winW = typeof window !== "undefined" && Number.isFinite(window.innerWidth) ? window.innerWidth : 1440;
      const contentEl = rootDoc.querySelector("[data-conversation-content]");
      const scrollEl = rootDoc.querySelector("[data-conversation-scroll]");
      if (!contentEl && !scrollEl) {
        return { inConversation: false, missing: false, missingReason: null };
      }

      const rootPhaseEl = contentEl?.closest?.("[data-phase]") ?? rootDoc.querySelector("[data-phase]");
      const seatEl = (scrollEl ?? rootDoc).querySelector("[data-composer-seat]");
      const cardEl = (seatEl ?? rootDoc).querySelector("[data-composer-card]");
      const slotErrorEls = Array.from(rootDoc.querySelectorAll("[data-slot-error]"));
      const slotErrors = slotErrorEls.map((el) => el.getAttribute("data-slot-error") || "unknown");

      const approvalOrQuestionEl = rootDoc.querySelector(
        "[data-approval-key], [data-plan-review-key], [data-question-card], [data-conversation-composer-overlay]",
      );
      const hasApprovalOrQuestion = Boolean(approvalOrQuestionEl && isElementEffectivelyVisible(approvalOrQuestionEl));

      const contextSurfaces = Array.from((scrollEl ?? rootDoc).querySelectorAll(".lc-root, .lc-fleet"));
      const hasVisibleContextView = contextSurfaces.some((el) => isElementEffectivelyVisible(el));

      const getStyle = (el) => {
        if (!el || typeof window === "undefined" || typeof window.getComputedStyle !== "function") return null;
        try {
          const s = window.getComputedStyle(el);
          return {
            display: s.display,
            visibility: s.visibility,
            opacity: s.opacity,
            position: s.position,
            bottom: s.bottom,
            overflowY: s.overflowY,
            zIndex: s.zIndex,
            transform: s.transform,
          };
        } catch {
          return null;
        }
      };

      const seatStyle = getStyle(seatEl);
      const seatRect = roundRect(seatEl);
      const cardRect = roundRect(cardEl);
      const scrollStyle = getStyle(scrollEl);

      let inputFound = false;
      if (seatEl && typeof seatEl.querySelectorAll === "function") {
        const inputs = Array.from(
          seatEl.querySelectorAll('[data-composer-input], textarea, [role="textbox"][contenteditable="true"], [contenteditable="true"]'),
        );
        inputFound = inputs.some((el) => isElementEffectivelyVisible(el));
      }

      let missingReason = null;
      if (!hasApprovalOrQuestion && !hasVisibleContextView) {
        if (!seatEl) {
          missingReason = "seat-absent";
        } else if (seatStyle && (seatStyle.display === "none" || seatStyle.visibility === "hidden" || seatStyle.opacity === "0")) {
          missingReason = `seat-hidden:${seatStyle.display}/${seatStyle.visibility}/${seatStyle.opacity}`;
        } else if (seatRect && (seatRect.height <= 4 || seatRect.width <= 4)) {
          missingReason = `seat-zero-size:${seatRect.width}x${seatRect.height}`;
        } else if (seatRect && (seatRect.top >= winH - 2 || seatRect.bottom <= 2)) {
          missingReason = `seat-offscreen:top=${seatRect.top},bottom=${seatRect.bottom},winH=${winH}`;
        } else if (slotErrors.some((s) => s.includes("composer") || s.includes("input"))) {
          missingReason = `slot-error:${slotErrors.join(",")}`;
        } else if (!cardEl && !inputFound) {
          missingReason = "card-and-input-absent";
        }
      }

      return {
        inConversation: true,
        missing: Boolean(missingReason),
        missingReason,
        viewport: { width: winW, height: winH },
        phase: rootPhaseEl?.getAttribute?.("data-phase") ?? null,
        contentPhase: contentEl?.getAttribute?.("data-content-phase") ?? null,
        sessionId: contentEl?.getAttribute?.("data-conversation-session") ?? null,
        scrollAttrs: readElemAttrs(scrollEl),
        scrollMetrics: scrollEl
          ? {
              scrollTop: Math.round(scrollEl.scrollTop || 0),
              scrollHeight: Math.round(scrollEl.scrollHeight || 0),
              clientHeight: Math.round(scrollEl.clientHeight || 0),
              overflowY: scrollStyle?.overflowY ?? null,
            }
          : null,
        seatPresent: Boolean(seatEl),
        seatAttrs: readElemAttrs(seatEl),
        seatRect,
        seatStyle,
        seatChildCount: seatEl?.children?.length ?? 0,
        seatFirstChild: seatEl?.firstElementChild
          ? {
              tag: seatEl.firstElementChild.tagName,
              attrs: readElemAttrs(seatEl.firstElementChild),
            }
          : null,
        seatTextPreview: String(seatEl?.textContent || "").trim().slice(0, 80),
        cardPresent: Boolean(cardEl),
        cardRect,
        inputFound,
        slotErrors,
        hasApprovalOrQuestion,
        hasVisibleContextView,
        recentErrors: recentClientErrors.slice(),
      };
    }

    function postComposerBlackbox(event, snapshot, extra) {
      try {
        fetch(`${getApiOrigin()}/plugins/finder-reveal/diag/composer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event, snapshot, ...(extra ? { extra } : {}) }),
        }).catch(() => {});
      } catch {}
    }

    function dismissRescueButton() {
      document.getElementById(RESCUE_BTN_ID)?.remove();
    }

    function attemptComposerRescue() {
      const before = inspectComposerHealth(document);
      const actions = [];
      const healedSurface = healStaleContextSurface(document);
      if (healedSurface > 0) actions.push(`cleared-data-lc-surface:${healedSurface}`);
      const revived = reviveComposerBarSlot(runtimeCtx?.slots);
      if (revived > 0) actions.push(`revived-composer-slot:${revived}`);

      const seatEl = document.querySelector("[data-composer-seat]");
      if (seatEl) {
        if (seatEl.style.display === "none") {
          seatEl.style.display = "";
          actions.push("reset-seat-inline-display");
        }
        if (seatEl.style.visibility === "hidden") {
          seatEl.style.visibility = "";
          actions.push("reset-seat-inline-visibility");
        }
        if (seatEl.style.opacity === "0") {
          seatEl.style.opacity = "";
          actions.push("reset-seat-inline-opacity");
        }
        try {
          seatEl.scrollIntoView({ block: "end", behavior: "instant" });
          actions.push("scroll-seat-into-view");
        } catch {}
      }
      const scrollEl = document.querySelector("[data-conversation-scroll]");
      if (scrollEl && before.missingReason?.startsWith("seat-offscreen")) {
        try {
          scrollEl.scrollTop = scrollEl.scrollHeight;
          actions.push("scroll-container-to-bottom");
        } catch {}
      }

      const after = inspectComposerHealth(document);
      postComposerBlackbox("manual-rescue", before, { actions, recovered: !after.missing, afterReason: after.missingReason });
      if (!after.missing) {
        dismissRescueButton();
        showToast("已唤回输入框，并记录黑匣子现场日志");
      } else {
        showToast(`已记录黑匣子现场（${after.missingReason || "未知原因"}），可点右侧“刷新界面”恢复`);
      }
    }

    function syncRescueButton(missing, snapshot) {
      const existing = document.getElementById(RESCUE_BTN_ID);
      if (!missing) {
        if (existing) existing.remove();
        return;
      }
      if (existing) {
        const label = existing.querySelector("[data-dfr-rescue-label]");
        if (label) label.textContent = `输入框异常(${snapshot?.missingReason || "missing"})`;
        return;
      }
      if (!document.body) return;
      const wrap = document.createElement("div");
      wrap.id = RESCUE_BTN_ID;

      const text = document.createElement("span");
      text.setAttribute("data-dfr-rescue-label", "1");
      text.textContent = `输入框异常(${snapshot?.missingReason || "missing"})`;

      const rescueBtn = document.createElement("button");
      rescueBtn.type = "button";
      rescueBtn.textContent = "记录并唤回";
      rescueBtn.addEventListener("click", () => attemptComposerRescue());

      const reloadBtn = document.createElement("button");
      reloadBtn.type = "button";
      reloadBtn.className = "dfr-rescue-reload";
      reloadBtn.textContent = "刷新界面";
      reloadBtn.addEventListener("click", () => {
        postComposerBlackbox("manual-reload", inspectComposerHealth(document));
        setTimeout(() => window.location.reload(), 120);
      });

      wrap.appendChild(text);
      wrap.appendChild(rescueBtn);
      wrap.appendChild(reloadBtn);
      document.body.appendChild(wrap);
    }

    /**
     * Revive an abdicated `conversation.composer.bar` (or `conversation.composer`)
     * slot entry inside DSH's SlotCore so clicking "记录并唤回" can restore a
     * blacklisted composer bar without forcing a full page reload.
     */
    function reviveComposerBarSlot(slots) {
      const core = slots?._core;
      if (!core || !core.abdicated || typeof core.abdicated.delete !== "function" || !core.records) {
        return 0;
      }
      let revived = 0;
      for (const key of ["conversation.composer.bar", "conversation.composer"]) {
        try {
          const rec = typeof core.records.get === "function" ? core.records.get(key) : null;
          const entries = Array.isArray(rec?.entries) ? rec.entries : [];
          let touched = false;
          for (const entry of entries) {
            if (typeof core.abdicated.has === "function" && core.abdicated.has(entry)) {
              core.abdicated.delete(entry);
              touched = true;
              revived += 1;
            }
          }
          if (touched && typeof core.markDirty === "function") {
            core.markDirty(key, rec);
          }
        } catch {}
      }
      return revived;
    }

    /**
     * Guard DSH's SlotCore.reportEntryError so a transient render error in
     * `conversation.composer.bar` does not permanently abdicate (blacklist) the
     * composer across every session, while capturing the raw Error stack directly.
     */
    function installComposerSlotGuard(slots, onErrorReport) {
      const cleanups = [];
      const core = slots?._core;
      let coreWrapped = false;
      const emitReport = (key, error, originalAbdicate) => {
        if (typeof onErrorReport !== "function") return;
        try {
          const errName = error instanceof Error ? error.name : error?.name || null;
          const errMsg = error instanceof Error ? error.message : String(error?.message ?? error ?? "");
          const errStack = String(error?.stack || "").slice(0, 1600) || null;
          onErrorReport({
            key,
            errorName: errName,
            errorMessage: errMsg.slice(0, 400),
            errorStack: errStack,
            originalAbdicate: Boolean(originalAbdicate),
          });
        } catch {}
      };
      if (core && typeof core.reportEntryError === "function") {
        const origReportEntryError = core.reportEntryError;
        const guardedReportEntryError = function (key, entry, error, info) {
          let nextInfo = info;
          if (key === "conversation.composer.bar" || key === "conversation.composer") {
            emitReport(key, error, info?.abdicate);
            nextInfo = info && typeof info === "object" ? { ...info, abdicate: false } : { abdicate: false };
          }
          return origReportEntryError.call(this, key, entry, error, nextInfo);
        };
        core.reportEntryError = guardedReportEntryError;
        coreWrapped = true;
        cleanups.push(() => {
          if (core.reportEntryError === guardedReportEntryError) {
            core.reportEntryError = origReportEntryError;
          }
        });
      }
      // Fallback public API listener in case `_core` is ever renamed/encapsulated.
      if (!coreWrapped && typeof slots?.onEntryError === "function") {
        try {
          const off = slots.onEntryError((key, _entry, error, info) => {
            if (key === "conversation.composer.bar" || key === "conversation.composer") {
              emitReport(key, error, info?.abdicated);
            }
          });
          if (typeof off === "function") cleanups.push(off);
        } catch {}
      }
      return () => {
        for (const fn of cleanups) {
          try {
            fn();
          } catch {}
        }
      };
    }

    function installWorkspacePinController(ctx, options = {}) {
      const rootDoc = options.document || document;
      const win = options.window || window;
      const fetchImpl = options.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
      const notify = options.showToast || showToast;
      const apiBase = options.apiOrigin || getApiOrigin();

      let pinnedIds = [];
      let archivedIds = [];
      try {
        const cached = JSON.parse(win?.localStorage?.getItem?.(WS_PIN_CACHE_KEY) || "[]");
        if (Array.isArray(cached)) pinnedIds = cached.filter((x) => typeof x === "string" && x.trim());
      } catch {}
      try {
        const cachedArch = JSON.parse(win?.localStorage?.getItem?.(WS_ARCHIVE_CACHE_KEY) || "[]");
        if (Array.isArray(cachedArch)) {
          const pinSet = new Set(pinnedIds);
          archivedIds = cachedArch.filter((x) => typeof x === "string" && x.trim() && !pinSet.has(x.trim()));
        }
      } catch {}

      let workspacesSvc = null;
      let disposed = false;
      let busy = false;
      let reconcileInFlight = false;
      let lastKnownWorkspaceIds = new Set();
      let hoveredRow = null;
      let hoveredWorkspaceId = "";
      let fabEl = null;
      let pinBtnEl = null;
      let sinkBtnEl = null;
      let syncDomTimer = null;

      const menuListeners = new Set();
      let menuVersion = 0;
      const pinMenuObservable = {
        getSnapshot: () => menuVersion,
        subscribe: (listener) => {
          menuListeners.add(listener);
          return () => menuListeners.delete(listener);
        },
      };
      const notifyPinChange = () => {
        menuVersion += 1;
        for (const fn of [...menuListeners]) {
          try { fn(); } catch {}
        }
      };

      const saveLocalCache = (nextPinned, nextArchived) => {
        try {
          win?.localStorage?.setItem?.(WS_PIN_CACHE_KEY, JSON.stringify(nextPinned));
          win?.localStorage?.setItem?.(WS_ARCHIVE_CACHE_KEY, JSON.stringify(nextArchived));
        } catch {}
      };

      const normalizeIdList = (ids, exclude = null) => {
        const clean = [];
        const seen = new Set();
        for (const raw of Array.isArray(ids) ? ids : []) {
          const id = typeof raw === "string" ? raw.trim() : "";
          if (!id || seen.has(id)) continue;
          if (exclude && exclude.has(id)) continue;
          seen.add(id);
          clean.push(id);
        }
        return clean;
      };

      const setWorkspacePinState = (nextPinnedIds, nextArchivedIds = archivedIds) => {
        const cleanPinned = normalizeIdList(nextPinnedIds);
        const cleanArchived = normalizeIdList(nextArchivedIds, new Set(cleanPinned));
        const samePinned = cleanPinned.length === pinnedIds.length && cleanPinned.every((v, i) => v === pinnedIds[i]);
        const sameArchived = cleanArchived.length === archivedIds.length && cleanArchived.every((v, i) => v === archivedIds[i]);
        pinnedIds = cleanPinned;
        archivedIds = cleanArchived;
        saveLocalCache(cleanPinned, cleanArchived);
        syncPinnedRowAttributes();
        updateFabVisual();
        if (!samePinned || !sameArchived) notifyPinChange();
      };

      const getWorkspaceOrder = () => {
        try {
          const snap = workspacesSvc?.list?.getSnapshot?.();
          if (Array.isArray(snap?.items)) {
            return snap.items.map((w) => String(w?.workspaceId ?? w?.id ?? "").trim()).filter(Boolean);
          }
        } catch {}
        return [];
      };

      const getWorkspaceTitle = (workspaceId, fallbackRow = null) => {
        try {
          const snap = workspacesSvc?.list?.getSnapshot?.();
          const hit = snap?.items?.find?.((w) => String(w?.workspaceId ?? w?.id ?? "") === workspaceId);
          if (hit?.title && String(hit.title).trim()) return String(hit.title).trim();
          if (hit?.path) {
            const parts = String(hit.path).replace(/[\\/]+$/, "").split(/[\\/]/);
            if (parts.length > 0 && parts[parts.length - 1]) return parts[parts.length - 1];
          }
        } catch {}
        const rowTitle = fallbackRow?.textContent?.trim?.();
        return rowTitle || "该项目";
      };

      const syncPinnedRowAttributes = () => {
        if (!rootDoc || typeof rootDoc.querySelectorAll !== "function") return;
        const rows = rootDoc.querySelectorAll('[data-row-key^="workspace:"]');
        const pinSet = new Set(pinnedIds);
        const archSet = new Set(archivedIds);
        let lastPinnedRow = null;
        let hasNonPinnedRow = false;
        let firstArchivedRow = null;
        let hasNonArchivedRow = false;
        for (const row of rows) {
          const key = row.getAttribute?.("data-row-key") || "";
          const wsId = key.startsWith("workspace:") ? key.slice("workspace:".length).trim() : "";
          const isPinned = Boolean(wsId) && pinSet.has(wsId);
          const isArchived = Boolean(wsId) && !isPinned && archSet.has(wsId);
          if (isPinned) {
            if (row.getAttribute?.("data-dfr-ws-pinned") !== "1") {
              row.setAttribute?.("data-dfr-ws-pinned", "1");
            }
            lastPinnedRow = row;
          } else {
            if (wsId) hasNonPinnedRow = true;
            if (row.hasAttribute?.("data-dfr-ws-pinned")) {
              row.removeAttribute?.("data-dfr-ws-pinned");
            }
          }
          if (isArchived) {
            if (row.getAttribute?.("data-dfr-ws-archived") !== "1") {
              row.setAttribute?.("data-dfr-ws-archived", "1");
            }
            if (!firstArchivedRow) firstArchivedRow = row;
          } else {
            if (wsId) hasNonArchivedRow = true;
            if (row.hasAttribute?.("data-dfr-ws-archived")) {
              row.removeAttribute?.("data-dfr-ws-archived");
            }
          }
          if (row.hasAttribute?.("data-dfr-ws-pinned-last")) {
            row.removeAttribute?.("data-dfr-ws-pinned-last");
          }
          if (row.hasAttribute?.("data-dfr-ws-archived-first")) {
            row.removeAttribute?.("data-dfr-ws-archived-first");
          }
        }
        if (lastPinnedRow && hasNonPinnedRow) {
          lastPinnedRow.setAttribute?.("data-dfr-ws-pinned-last", "1");
        }
        if (firstArchivedRow && hasNonArchivedRow) {
          firstArchivedRow.setAttribute?.("data-dfr-ws-archived-first", "1");
        }
      };

      const scheduleSyncDom = () => {
        if (syncDomTimer) clearTimeout(syncDomTimer);
        syncDomTimer = setTimeout(() => {
          syncDomTimer = null;
          if (!disposed) syncPinnedRowAttributes();
        }, 60);
      };

      const pinSvgMarkup = (isPinned) =>
        isPinned
          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16 3a1 1 0 0 1 .7.3l4 4a1 1 0 0 1-.44 1.66l-2.75.79-3.17 3.17.6 3.59a1 1 0 0 1-1.69.87L10 14.13 5.21 18.92a1 1 0 1 1-1.42-1.42L8.58 12.7 5.34 9.46a1 1 0 0 1 .87-1.69l3.59.6 3.17-3.17.79-2.75A1 1 0 0 1 14.7 1.7L16 3z"/></svg>'
          : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';

      const sinkSvgMarkup = (isArchived) =>
        isArchived
          ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V8"/><path d="m7 13 5-5 5 5"/><path d="M5 4h14"/></svg>'
          : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/></svg>';

      const clearHoveredRow = () => {
        if (hoveredRow?.hasAttribute?.("data-dfr-ws-hover")) {
          hoveredRow.removeAttribute("data-dfr-ws-hover");
        }
        hoveredRow = null;
        hoveredWorkspaceId = "";
        if (fabEl) fabEl.style.display = "none";
      };

      const updateFabVisual = () => {
        if (!fabEl || !hoveredWorkspaceId) return;
        const isPinned = pinnedIds.includes(hoveredWorkspaceId);
        const isArchived = archivedIds.includes(hoveredWorkspaceId);
        const title = getWorkspaceTitle(hoveredWorkspaceId, hoveredRow);
        fabEl.setAttribute("data-busy", busy ? "1" : "0");
        if (pinBtnEl) {
          pinBtnEl.setAttribute("data-pinned", isPinned ? "1" : "0");
          const pinTip = isPinned ? `取消置顶「${title}」` : `一键置顶「${title}」`;
          pinBtnEl.title = pinTip;
          pinBtnEl.setAttribute("aria-label", pinTip);
          pinBtnEl.innerHTML = pinSvgMarkup(isPinned);
        }
        if (sinkBtnEl) {
          sinkBtnEl.setAttribute("data-archived", isArchived ? "1" : "0");
          const sinkTip = isArchived ? `取消封板「${title}」` : `封板沉底「${title}」`;
          sinkBtnEl.title = sinkTip;
          sinkBtnEl.setAttribute("aria-label", sinkTip);
          sinkBtnEl.innerHTML = sinkSvgMarkup(isArchived);
        }
      };

      const positionFabForRow = (row, workspaceId) => {
        if (!fabEl || !row || typeof row.getBoundingClientRect !== "function") return;
        const rowRect = row.getBoundingClientRect();
        if (!rowRect || rowRect.width <= 0 || rowRect.height <= 0) {
          clearHoveredRow();
          return;
        }
        if (hoveredRow && hoveredRow !== row && hoveredRow.hasAttribute?.("data-dfr-ws-hover")) {
          hoveredRow.removeAttribute("data-dfr-ws-hover");
        }
        hoveredRow = row;
        hoveredWorkspaceId = workspaceId;
        row.setAttribute?.("data-dfr-ws-hover", "1");

        const fabHeight = 22;
        const fabWidth = 46;
        let left = rowRect.right - 56 - fabWidth;
        const lastChild = row.lastElementChild;
        if (lastChild && typeof lastChild.getBoundingClientRect === "function" && lastChild.querySelector?.("button")) {
          const actRect = lastChild.getBoundingClientRect();
          if (actRect && actRect.width > 0) {
            left = actRect.left - fabWidth - 3;
          }
        }
        const minLeft = rowRect.left + 32;
        if (left < minLeft) left = Math.max(rowRect.left + 4, rowRect.right - fabWidth - 4);
        const top = rowRect.top + (rowRect.height - fabHeight) / 2;

        fabEl.style.left = `${Math.round(left)}px`;
        fabEl.style.top = `${Math.round(top)}px`;
        fabEl.style.display = "inline-flex";
        updateFabVisual();
      };

      const runPinAction = async (workspaceId, action = "toggle", displayTitle = "") => {
        const id = typeof workspaceId === "string" ? workspaceId.trim() : "";
        if (!id || busy || !fetchImpl) return null;
        busy = true;
        updateFabVisual();
        try {
          const resp = await fetchImpl(`${apiBase}/plugins/finder-reveal/workspace-pins`, {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ workspaceId: id, action }),
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok || !data?.ok) {
            notify(`项目排序操作失败：${data?.error || `HTTP ${resp.status}`}`);
            return null;
          }
          if (!data.appliedOnHost && Array.isArray(data.moves) && typeof workspacesSvc?.insertBefore === "function") {
            for (const m of data.moves) {
              try { await workspacesSvc.insertBefore(m.id, m.beforeId); } catch {}
            }
          }
          setWorkspacePinState(data.pinnedIds || [], Array.isArray(data.archivedIds) ? data.archivedIds : archivedIds);
          const title = displayTitle || data.title || getWorkspaceTitle(id, hoveredRow);
          if (action === "move-top") {
            notify(`已将「${title}」移到最顶`);
          } else if (action === "move-bottom") {
            notify(`已将「${title}」移到最底`);
          } else if (action === "archive" || (action === "toggle-archive" && data.archived)) {
            notify(`已封板沉底「${title}」`);
          } else if (action === "unarchive" || (action === "toggle-archive" && !data.archived)) {
            notify(`已取消封板「${title}」`);
          } else if (data.pinned) {
            notify(`已置顶项目「${title}」`);
          } else {
            notify(`已取消置顶「${title}」`);
          }
          clearHoveredRow();
          return data;
        } catch (err) {
          notify(`项目排序操作失败：${err instanceof Error ? err.message : String(err)}`);
          return null;
        } finally {
          busy = false;
          updateFabVisual();
        }
      };

      const reconcilePinnedOrderIfNeeded = async () => {
        if (disposed || reconcileInFlight || !fetchImpl || (pinnedIds.length === 0 && archivedIds.length === 0)) return;
        const order = getWorkspaceOrder();
        if (order.length <= 1) return;
        const validPinned = pinnedIds.filter((id) => order.includes(id));
        const validPinnedSet = new Set(validPinned);
        const validArchived = archivedIds.filter((id) => order.includes(id) && !validPinnedSet.has(id));
        if (validPinned.length === 0 && validArchived.length === 0) return;
        const alreadyAtTop = validPinned.every((id, idx) => order[idx] === id);
        const bottomStart = order.length - validArchived.length;
        const alreadyAtBottom = validArchived.every((id, idx) => order[bottomStart + idx] === id);
        if (alreadyAtTop && alreadyAtBottom) return;
        reconcileInFlight = true;
        try {
          const resp = await fetchImpl(`${apiBase}/plugins/finder-reveal/workspace-pins`, {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "reconcile" }),
          });
          const data = await resp.json().catch(() => ({}));
          if (resp.ok && data?.ok) {
            if (!data.appliedOnHost && Array.isArray(data.moves) && typeof workspacesSvc?.insertBefore === "function") {
              for (const m of data.moves) {
                try { await workspacesSvc.insertBefore(m.id, m.beforeId); } catch {}
              }
            }
            if (Array.isArray(data.pinnedIds) || Array.isArray(data.archivedIds)) {
              setWorkspacePinState(
                Array.isArray(data.pinnedIds) ? data.pinnedIds : pinnedIds,
                Array.isArray(data.archivedIds) ? data.archivedIds : archivedIds,
              );
            }
          }
        } catch {} finally {
          reconcileInFlight = false;
        }
      };

      let initialPinsLoaded = false;
      let initialRetryTimer = null;
      const postLoadSyncTimers = [];
      const RETRY_DELAYS_MS = [600, 1800, 4000];

      const schedulePostLoadDomSync = () => {
        for (const delay of [120, 500, 1500]) {
          const t = setTimeout(() => {
            if (!disposed) syncPinnedRowAttributes();
          }, delay);
          t?.unref?.();
          postLoadSyncTimers.push(t);
        }
      };

      const loadInitialPins = async (attempt = 0) => {
        if (disposed || !fetchImpl) return;
        try {
          const resp = await fetchImpl(`${apiBase}/plugins/finder-reveal/workspace-pins`, {
            method: "GET",
            credentials: "same-origin",
          });
          const data = await resp.json().catch(() => ({}));
          if (!disposed && resp.ok && data?.ok && Array.isArray(data.pinnedIds)) {
            initialPinsLoaded = true;
            setWorkspacePinState(data.pinnedIds, Array.isArray(data.archivedIds) ? data.archivedIds : []);
            schedulePostLoadDomSync();
            void reconcilePinnedOrderIfNeeded();
            return;
          }
        } catch {}
        if (!disposed && attempt < RETRY_DELAYS_MS.length) {
          if (initialRetryTimer) clearTimeout(initialRetryTimer);
          initialRetryTimer = setTimeout(() => {
            initialRetryTimer = null;
            void loadInitialPins(attempt + 1);
          }, RETRY_DELAYS_MS[attempt]);
          initialRetryTimer?.unref?.();
        }
      };

      if (rootDoc?.body && typeof rootDoc.createElement === "function") {
        rootDoc.getElementById?.(WS_PIN_FAB_ID)?.remove?.();
        fabEl = rootDoc.createElement("div");
        fabEl.id = WS_PIN_FAB_ID;
        fabEl.addEventListener?.("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
        });

        pinBtnEl = rootDoc.createElement("button");
        pinBtnEl.type = "button";
        pinBtnEl.className = "dfr-ws-fab-btn";
        pinBtnEl.setAttribute?.("data-dfr-ws-action", "pin");
        pinBtnEl.addEventListener?.("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
        pinBtnEl.addEventListener?.("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (hoveredWorkspaceId) {
            void runPinAction(hoveredWorkspaceId, "toggle");
          }
        });

        sinkBtnEl = rootDoc.createElement("button");
        sinkBtnEl.type = "button";
        sinkBtnEl.className = "dfr-ws-fab-btn";
        sinkBtnEl.setAttribute?.("data-dfr-ws-action", "archive");
        sinkBtnEl.addEventListener?.("pointerdown", (e) => {
          e.preventDefault();
          e.stopPropagation();
        });
        sinkBtnEl.addEventListener?.("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (hoveredWorkspaceId) {
            void runPinAction(hoveredWorkspaceId, "toggle-archive");
          }
        });

        fabEl.appendChild?.(pinBtnEl);
        fabEl.appendChild?.(sinkBtnEl);
        rootDoc.body.appendChild(fabEl);
      }

      const onPointerMove = (e) => {
        if (disposed || !fabEl) return;
        const target = e.target;
        if (fabEl === target || fabEl.contains?.(target)) return;
        const el = target && typeof target.closest === "function" ? target : target?.parentElement;
        const row = el && typeof el.closest === "function" ? el.closest('[data-row-key^="workspace:"]') : null;
        if (!row) {
          if (hoveredRow) clearHoveredRow();
          return;
        }
        const key = row.getAttribute?.("data-row-key") || "";
        const wsId = key.startsWith("workspace:") ? key.slice("workspace:".length).trim() : "";
        if (!wsId) {
          if (hoveredRow) clearHoveredRow();
          return;
        }
        positionFabForRow(row, wsId);
      };

      const onScrollOrResize = () => {
        if (hoveredRow) clearHoveredRow();
      };

      rootDoc?.addEventListener?.("pointermove", onPointerMove, true);
      rootDoc?.addEventListener?.("scroll", onScrollOrResize, true);
      win?.addEventListener?.("resize", onScrollOrResize);
      win?.addEventListener?.("blur", onScrollOrResize);

      const cleanups = [];
      let workspacesAttached = false;
      const attachWorkspaces = (ws) => {
        if (disposed || !ws || workspacesAttached || workspacesSvc === ws) return;
        workspacesAttached = true;
        workspacesSvc = ws;
        const handleSnapshot = () => {
          if (disposed) return;
          const ids = getWorkspaceOrder();
          let hasNewWorkspace = false;
          if (lastKnownWorkspaceIds.size > 0) {
            for (const id of ids) {
              if (!lastKnownWorkspaceIds.has(id)) {
                hasNewWorkspace = true;
                break;
              }
            }
          }
          lastKnownWorkspaceIds = new Set(ids);
          scheduleSyncDom();
          if (hasNewWorkspace && (pinnedIds.length > 0 || archivedIds.length > 0)) {
            void reconcilePinnedOrderIfNeeded();
          }
        };
        handleSnapshot();
        if (typeof ws.list?.subscribe === "function") {
          const unsub = ws.list.subscribe(handleSnapshot);
          if (typeof unsub === "function") cleanups.push(unsub);
        }
      };

      const directWs = ctx?.workspaces ?? ctx?.get?.("workspaces");
      if (directWs) {
        attachWorkspaces(directWs);
      } else if (typeof ctx?.inject === "function") {
        try {
          ctx.inject(["workspaces"], (sub) => {
            if (disposed) return;
            attachWorkspaces(sub?.workspaces ?? sub?.get?.("workspaces"));
          });
        } catch {}
      }

      let menuRegistered = false;
      const attachContextMenu = (contextMenus) => {
        if (disposed || !contextMenus || typeof contextMenus.register !== "function" || menuRegistered) return;
        menuRegistered = true;
        try {
          const offMenu = contextMenus.register({
            id: "dfr.workspace.pin",
            target: "workspace",
            order: 40,
            observe: () => {
              const sources = [pinMenuObservable];
              if (workspacesSvc?.list) sources.push(workspacesSvc.list);
              return sources;
            },
            resolve: ({ workspaceId, displayTitle }) => {
              const id = typeof workspaceId === "string" ? workspaceId.trim() : "";
              if (!id) return [];
              const pinIdx = pinnedIds.indexOf(id);
              const isPinned = pinIdx >= 0;
              const archIdx = archivedIds.indexOf(id);
              const isArchived = !isPinned && archIdx >= 0;
              const items = [];
              if (!isPinned) {
                items.push({
                  id: "pin-workspace",
                  label: "置顶项目",
                  icon: { key: "workspace.pin" },
                  run: () => {
                    void runPinAction(id, "pin", displayTitle || "");
                  },
                });
              } else {
                if (pinIdx > 0) {
                  items.push({
                    id: "move-workspace-top",
                    label: "移到最顶",
                    icon: { key: "workspace.pin" },
                    run: () => {
                      void runPinAction(id, "move-top", displayTitle || "");
                    },
                  });
                }
                items.push({
                  id: "unpin-workspace",
                  label: "取消置顶",
                  icon: { key: "workspace.unpin" },
                  run: () => {
                    void runPinAction(id, "unpin", displayTitle || "");
                  },
                });
              }

              if (!isArchived) {
                items.push({
                  id: "archive-workspace-bottom",
                  label: "封板沉底",
                  icon: { key: "workspace.archive" },
                  run: () => {
                    void runPinAction(id, "archive", displayTitle || "");
                  },
                });
              } else {
                if (archIdx < archivedIds.length - 1) {
                  items.push({
                    id: "move-workspace-bottom",
                    label: "移到最底",
                    icon: { key: "workspace.archive" },
                    run: () => {
                      void runPinAction(id, "move-bottom", displayTitle || "");
                    },
                  });
                }
                items.push({
                  id: "unarchive-workspace",
                  label: "取消封板",
                  icon: { key: "workspace.unpin" },
                  run: () => {
                    void runPinAction(id, "unarchive", displayTitle || "");
                  },
                });
              }
              return items;
            },
          });
          if (typeof offMenu === "function") cleanups.push(offMenu);
        } catch {}
      };

      const directMenus = ctx?.contextMenus ?? ctx?.get?.("contextMenus");
      if (directMenus) {
        attachContextMenu(directMenus);
      } else if (typeof ctx?.inject === "function") {
        try {
          ctx.inject(["contextMenus"], (sub) => {
            if (disposed) return;
            attachContextMenu(sub?.contextMenus ?? sub?.get?.("contextMenus"));
          });
        } catch {}
      }

      syncPinnedRowAttributes();
      void loadInitialPins();

      return {
        syncDom: syncPinnedRowAttributes,
        scheduleSyncDom,
        getPinnedIds: () => [...pinnedIds],
        getArchivedIds: () => [...archivedIds],
        runPinAction,
        dispose: () => {
          disposed = true;
          if (syncDomTimer) {
            clearTimeout(syncDomTimer);
            syncDomTimer = null;
          }
          if (initialRetryTimer) {
            clearTimeout(initialRetryTimer);
            initialRetryTimer = null;
          }
          for (const t of postLoadSyncTimers) {
            clearTimeout(t);
          }
          postLoadSyncTimers.length = 0;
          clearHoveredRow();
          rootDoc?.removeEventListener?.("pointermove", onPointerMove, true);
          rootDoc?.removeEventListener?.("scroll", onScrollOrResize, true);
          win?.removeEventListener?.("resize", onScrollOrResize);
          win?.removeEventListener?.("blur", onScrollOrResize);
          fabEl?.remove?.();
          fabEl = null;
          pinBtnEl = null;
          sinkBtnEl = null;
          if (typeof rootDoc?.querySelectorAll === "function") {
            for (const row of rootDoc.querySelectorAll('[data-row-key^="workspace:"]')) {
              row.removeAttribute?.("data-dfr-ws-pinned");
              row.removeAttribute?.("data-dfr-ws-pinned-last");
              row.removeAttribute?.("data-dfr-ws-archived");
              row.removeAttribute?.("data-dfr-ws-archived-first");
              row.removeAttribute?.("data-dfr-ws-hover");
            }
          }
          for (const fn of cleanups) {
            try { fn(); } catch {}
          }
          cleanups.length = 0;
        },
      };
    }

    function installSessionAutoPinBadgeController(ctx, options = {}) {
      const rootDoc = options.document || document;
      const win = options.window || window;
      const fetchImpl = options.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
      const apiBase = options.apiOrigin || getApiOrigin();
      const pollIntervalMs = Number(options.pollIntervalMs || 5000);

      const REASON_LABELS = {
        turn_end: "待回",
        approval: "审批",
        question: "待选",
        error: "异常",
      };
      const VIEW_DISMISSABLE_REASONS = new Set(["turn_end", "error"]);
      const viewDwellMs = Math.max(0, Number(options.viewDwellMs ?? 1200));
      const getActiveSessionId =
        typeof options.getActiveSessionId === "function"
          ? options.getActiveSessionId
          : () => {
              const detected = detectCurrentPageSessionId();
              if (detected) return detected;
              try {
                const el = rootDoc?.querySelector?.("[data-conversation-session]");
                const attr = el?.getAttribute?.("data-conversation-session");
                if (attr && attr.trim()) return attr.trim();
              } catch {}
              return "";
            };

      let itemsMap = {};
      try {
        const cached = JSON.parse(win?.localStorage?.getItem?.(AUTO_PIN_CACHE_KEY) || "{}");
        if (cached && typeof cached === "object" && !Array.isArray(cached)) itemsMap = cached;
      } catch {}

      let disposed = false;
      let syncDomTimer = null;
      let fetchTimer = null;
      let pollTimer = null;
      let viewTimer = null;
      let viewTimerSid = "";
      let clickCheckTimer = null;
      let lastActiveSid = "";
      const dismissingSids = new Set();
      let inFlight = false;
      let needsResync = false;
      let fetchSeq = 0;
      let abortCtrl = null;
      let workspacesAttached = false;
      const cleanups = [];

      const isViewDismissable = (sid) => {
        if (!sid) return false;
        const meta = itemsMap[sid];
        return Boolean(meta && VIEW_DISMISSABLE_REASONS.has(String(meta.reason || "turn_end")));
      };

      const clearViewTimer = () => {
        if (viewTimer) {
          clearTimeout(viewTimer);
          viewTimer = null;
        }
        viewTimerSid = "";
      };

      const markSessionViewed = async (sid) => {
        const cleanSid = String(sid || "").trim();
        if (disposed || !fetchImpl || !cleanSid) return;
        if (!isViewDismissable(cleanSid) || dismissingSids.has(cleanSid)) return;
        dismissingSids.add(cleanSid);
        try {
          const resp = await fetchImpl(`${apiBase}/plugins/finder-reveal/auto-pins`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "viewed", sessionId: cleanSid }),
          });
          if (disposed) return;
          const data = await resp.json().catch(() => ({}));
          if (!disposed && resp.ok && data?.ok && data.items) {
            applyItems(data.items);
          }
        } catch {} finally {
          dismissingSids.delete(cleanSid);
        }
      };

      const checkActiveSessionViewed = () => {
        if (disposed) return;
        if (rootDoc?.visibilityState === "hidden") {
          clearViewTimer();
          return;
        }
        const activeSid = String(getActiveSessionId() || "").trim();
        if (lastActiveSid && lastActiveSid !== activeSid) {
          const prevSid = lastActiveSid;
          lastActiveSid = activeSid;
          clearViewTimer();
          if (isViewDismissable(prevSid)) {
            void markSessionViewed(prevSid);
          }
        } else if (activeSid) {
          lastActiveSid = activeSid;
        }

        if (!activeSid || !isViewDismissable(activeSid)) {
          clearViewTimer();
          return;
        }
        if (viewTimer && viewTimerSid === activeSid) return;
        clearViewTimer();
        viewTimerSid = activeSid;
        if (viewDwellMs === 0) {
          void markSessionViewed(activeSid);
          return;
        }
        viewTimer = setTimeout(() => {
          viewTimer = null;
          const target = viewTimerSid;
          viewTimerSid = "";
          if (disposed || rootDoc?.visibilityState === "hidden") return;
          const current = String(getActiveSessionId() || "").trim();
          if (target && (current === target || isViewDismissable(target))) {
            void markSessionViewed(target);
          }
        }, viewDwellMs);
      };

      const saveCache = (nextMap) => {
        try {
          win?.localStorage?.setItem?.(AUTO_PIN_CACHE_KEY, JSON.stringify(nextMap));
        } catch {}
      };

      const syncSessionRowAttributes = () => {
        if (!rootDoc || typeof rootDoc.querySelectorAll !== "function") return;
        const rows = rootDoc.querySelectorAll('[data-row-key^="session:"]');
        for (const row of rows) {
          const key = row.getAttribute?.("data-row-key") || "";
          const sid = key.startsWith("session:") ? key.slice("session:".length).trim() : "";
          const meta = sid && itemsMap[sid] ? itemsMap[sid] : null;
          if (meta) {
            const reason = String(meta.reason || "turn_end");
            const label = REASON_LABELS[reason] || "待回";
            if (row.getAttribute?.("data-dfr-autopin") !== reason) {
              row.setAttribute?.("data-dfr-autopin", reason);
            }
            if (row.getAttribute?.("data-dfr-autopin-label") !== label) {
              row.setAttribute?.("data-dfr-autopin-label", label);
            }
          } else {
            if (row.hasAttribute?.("data-dfr-autopin")) {
              row.removeAttribute?.("data-dfr-autopin");
            }
            if (row.hasAttribute?.("data-dfr-autopin-label")) {
              row.removeAttribute?.("data-dfr-autopin-label");
            }
          }
        }
      };

      const scheduleSyncDom = () => {
        if (disposed) return;
        if (syncDomTimer) clearTimeout(syncDomTimer);
        syncDomTimer = setTimeout(() => {
          syncDomTimer = null;
          if (!disposed) syncSessionRowAttributes();
        }, 50);
      };

      const applyItems = (nextItems) => {
        const clean = {};
        if (nextItems && typeof nextItems === "object" && !Array.isArray(nextItems)) {
          for (const [sid, meta] of Object.entries(nextItems)) {
            const id = String(sid || "").trim();
            if (!id || !meta || typeof meta !== "object") continue;
            clean[id] = {
              autoPinned: Boolean(meta.autoPinned),
              reason: String(meta.reason || "turn_end"),
            };
          }
        }
        itemsMap = clean;
        saveCache(clean);
        syncSessionRowAttributes();
        checkActiveSessionViewed();
      };

      const refreshFromHost = async () => {
        if (disposed || !fetchImpl) return;
        if (inFlight) {
          needsResync = true;
          return;
        }
        inFlight = true;
        needsResync = false;
        const seq = ++fetchSeq;
        abortCtrl = typeof AbortController === "function" ? new AbortController() : null;
        try {
          const resp = await fetchImpl(`${apiBase}/plugins/finder-reveal/auto-pins`, {
            method: "GET",
            ...(abortCtrl ? { signal: abortCtrl.signal } : {}),
          });
          if (disposed || seq !== fetchSeq) return;
          const data = await resp.json().catch(() => ({}));
          if (!disposed && seq === fetchSeq && resp.ok && data?.ok) {
            applyItems(data.items || {});
          }
        } catch {} finally {
          if (seq === fetchSeq) {
            inFlight = false;
            abortCtrl = null;
            if (needsResync && !disposed) {
              needsResync = false;
              scheduleRefresh(20);
            }
          }
        }
      };

      const scheduleRefresh = (delayMs = 80) => {
        if (disposed) return;
        if (fetchTimer) clearTimeout(fetchTimer);
        fetchTimer = setTimeout(() => {
          fetchTimer = null;
          void refreshFromHost();
        }, delayMs);
      };

      // 订阅官方 workspaces.list 变更：每次后端 pinSession / unpinSession 推送即毫秒级同步角标
      const attachWorkspaces = (ws) => {
        if (disposed || workspacesAttached || !ws || typeof ws.list?.subscribe !== "function") return;
        workspacesAttached = true;
        const unsub = ws.list.subscribe(() => {
          if (!disposed) scheduleRefresh(80);
        });
        if (typeof unsub === "function") cleanups.push(unsub);
      };
      const directWs = ctx?.workspaces ?? ctx?.get?.("workspaces");
      if (directWs) {
        attachWorkspaces(directWs);
      } else if (typeof ctx?.inject === "function") {
        try {
          ctx.inject(["workspaces"], (sub) => {
            if (disposed) return;
            attachWorkspaces(sub?.workspaces ?? sub?.get?.("workspaces"));
          });
        } catch {}
      }

      const onFocusOrVisible = () => {
        if (disposed || rootDoc?.visibilityState === "hidden") {
          clearViewTimer();
          return;
        }
        scheduleRefresh(60);
        checkActiveSessionViewed();
      };
      const onNavigationChange = () => {
        if (disposed) return;
        checkActiveSessionViewed();
      };
      const onSidebarRowClick = (ev) => {
        if (disposed) return;
        const target = ev?.target;
        const row = target && typeof target.closest === "function" ? target.closest('[data-row-key^="session:"]') : null;
        if (!row) return;
        if (clickCheckTimer) clearTimeout(clickCheckTimer);
        clickCheckTimer = setTimeout(() => {
          clickCheckTimer = null;
          if (!disposed) checkActiveSessionViewed();
        }, 80);
      };
      win?.addEventListener?.("focus", onFocusOrVisible);
      win?.addEventListener?.("popstate", onNavigationChange);
      rootDoc?.addEventListener?.("visibilitychange", onFocusOrVisible);
      rootDoc?.addEventListener?.("click", onSidebarRowClick, true);

      if (runtimeBetterSidebar && typeof runtimeBetterSidebar.subscribe === "function") {
        try {
          const unsubBs = runtimeBetterSidebar.subscribe(() => {
            if (!disposed) checkActiveSessionViewed();
          });
          if (typeof unsubBs === "function") cleanups.push(unsubBs);
        } catch {}
      }

      if (pollIntervalMs > 0) {
        pollTimer = setInterval(() => {
          if (disposed || rootDoc?.visibilityState === "hidden") return;
          checkActiveSessionViewed();
          void refreshFromHost();
        }, pollIntervalMs);
      }

      syncSessionRowAttributes();
      checkActiveSessionViewed();
      void refreshFromHost();

      return {
        syncDom: syncSessionRowAttributes,
        scheduleSyncDom,
        refresh: refreshFromHost,
        checkViewed: checkActiveSessionViewed,
        getItems: () => ({ ...itemsMap }),
        dispose: () => {
          disposed = true;
          fetchSeq += 1;
          needsResync = false;
          try { abortCtrl?.abort(); } catch {}
          abortCtrl = null;
          clearViewTimer();
          if (clickCheckTimer) {
            clearTimeout(clickCheckTimer);
            clickCheckTimer = null;
          }
          if (syncDomTimer) {
            clearTimeout(syncDomTimer);
            syncDomTimer = null;
          }
          if (fetchTimer) {
            clearTimeout(fetchTimer);
            fetchTimer = null;
          }
          if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
          }
          win?.removeEventListener?.("focus", onFocusOrVisible);
          win?.removeEventListener?.("popstate", onNavigationChange);
          rootDoc?.removeEventListener?.("visibilitychange", onFocusOrVisible);
          rootDoc?.removeEventListener?.("click", onSidebarRowClick, true);
          if (typeof rootDoc?.querySelectorAll === "function") {
            for (const row of rootDoc.querySelectorAll('[data-row-key^="session:"]')) {
              row.removeAttribute?.("data-dfr-autopin");
              row.removeAttribute?.("data-dfr-autopin-label");
            }
          }
          for (const fn of cleanups) {
            try { fn(); } catch {}
          }
          cleanups.length = 0;
        },
      };
    }

    const PLUGIN_OWNED_SELECTOR = `#${MENU_ID}, #${MODAL_ID}, #${RADAR_DRAWER_ID}, #${TOAST_ID}, #${WS_PIN_FAB_ID}, #${RESCUE_BTN_ID}, .dfr-table-bar, .dfr-table-cards`;

    function isPluginOwnedNode(node) {
      if (!node) return false;
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (!el) return false;
      if (typeof el.closest === "function" && el.closest(PLUGIN_OWNED_SELECTOR)) return true;
      return false;
    }

    function elementMatchesOrContains(node, selector) {
      if (!node || node.nodeType !== 1 || isPluginOwnedNode(node)) return false;
      if (typeof node.matches === "function" && node.matches(selector)) return true;
      if (typeof node.querySelector === "function" && node.querySelector(selector)) return true;
      return false;
    }

    function classifyMutationBatch(mutations) {
      let needTables = false;
      let needHeal = false;
      let needWsPins = false;
      const tableRoots = new Set();

      const addTableRoot = (node) => {
        if (!node || isPluginOwnedNode(node)) return;
        needTables = true;
        tableRoots.add(node);
      };

      for (const m of mutations || []) {
        if (!m) continue;
        if (m.type === "attributes" && m.attributeName === "data-lc-surface") {
          if (!isPluginOwnedNode(m.target)) needHeal = true;
          continue;
        }
        const target = m.target;
        if (target && isPluginOwnedNode(target)) continue;

        const added = m.addedNodes || [];
        const removed = m.removedNodes || [];
        if (added.length === 0 && removed.length === 0 && m.type !== "characterData") continue;

        let targetInTableOrBrief = false;
        if (target && target.nodeType === 1 && typeof target.closest === "function") {
          if (!target.closest("pre, code, kbd, samp, textarea")) {
            const tableOrBrief = target.closest("table, dsh-brief, p");
            if (tableOrBrief && !isPluginOwnedNode(tableOrBrief)) {
              addTableRoot(tableOrBrief);
              targetInTableOrBrief = true;
            }
          }
          if (!needHeal && target.closest("[data-conversation-scroll], .lc-root, .lc-fleet")) {
            needHeal = true;
          }
          if (!needWsPins && target.closest('[data-row-key^="workspace:"], [data-row-key^="session:"]')) {
            needWsPins = true;
          }
        }

        for (const node of added) {
          if (!node) continue;
          if (node.nodeType === 1) {
            if (isPluginOwnedNode(node)) continue;
            if (elementMatchesOrContains(node, "table, dsh-brief, p")) {
              addTableRoot(node);
            }
            if (!needHeal && elementMatchesOrContains(node, "[data-conversation-scroll], .lc-root, .lc-fleet, [data-lc-surface]")) {
              needHeal = true;
            }
            if (!needWsPins && elementMatchesOrContains(node, '[data-row-key^="workspace:"], [data-row-key^="session:"]')) {
              needWsPins = true;
            }
          } else if (node.nodeType === 3 && !targetInTableOrBrief && target && target.nodeType === 1) {
            const p = typeof target.closest === "function" ? target.closest("table, dsh-brief, p") : null;
            if (p && !target.closest?.("pre, code, kbd, samp, textarea")) {
              addTableRoot(p);
            }
          }
        }

        if (!needHeal || !needWsPins) {
          for (const node of removed) {
            if (!node || node.nodeType !== 1 || isPluginOwnedNode(node)) continue;
            if (!needHeal && elementMatchesOrContains(node, "[data-conversation-scroll], .lc-root, .lc-fleet, [data-lc-surface]")) {
              needHeal = true;
            }
            if (!needWsPins && elementMatchesOrContains(node, '[data-row-key^="workspace:"], [data-row-key^="session:"]')) {
              needWsPins = true;
            }
          }
        }
      }

      return { needTables, needHeal, needWsPins, tableRoots };
    }

    function apply(ctx) {
      if (typeof document === "undefined") return;
      const install = () => {
        let disposed = false;
        if (!document.getElementById(STYLE_ID)) {
          const style = document.createElement("style");
          style.id = STYLE_ID;
          style.textContent = CSS;
          document.head.appendChild(style);
        }

        let disposeDockSlot = null;
        const disposeSlotGuard = installComposerSlotGuard(ctx?.slots, (detail) => {
          recordClientError("slot-core-error", `${detail.key}: ${detail.errorName || "Error"}: ${detail.errorMessage}`, detail.errorStack);
          postComposerBlackbox("slot-core-error", inspectComposerHealth(document), detail);
        });
        try {
          const QuickCompactDock = createQuickDockComponent();
          if (QuickCompactDock && ctx?.slots && typeof ctx.slots.inject === "function" && typeof ctx.slots.register === "function") {
            disposeDockSlot = ctx.slots.inject("conversation.input.right", () =>
              ctx.slots.register(
                {
                  name: "conversation.input.right",
                  id: "dfr-quick-dock",
                  order: -100,
                },
                QuickCompactDock,
              ),
            );
          }
        } catch (err) {
          console.warn("[dsh-finder-reveal] failed to mount input right slot:", err);
        }

        // Register a native DSH Live Monitor tab in dsh-better-sidebar (optional — safe no-op if absent).
        runtimeCtx = ctx;
        let disposeRadarSidebarTab = null;
        try {
          const mountRadarTab = (bs) => {
            if (disposed || !bs || typeof bs.registerTab !== "function") return;
            runtimeBetterSidebar = bs;
            if (disposeRadarSidebarTab) return;
            const React = resolveReact();
            const LivePanel = createDshLiveMonitorComponent();
            if (!React || typeof React.createElement !== "function" || !LivePanel) return;
            const h = React.createElement;
            disposeRadarSidebarTab = bs.registerTab({
              id: "dfr-live-monitor",
              title: "实时进度",
              description: "实时查看当前 DSH 会话的执行状态、待办进度、子助手与工具时间轴",
              icon: () => renderLivePulseIcon(h),
              order: 35,
              single: true,
              component: LivePanel,
            });
          };
          const directBs = ctx?.betterSidebar ?? ctx?.get?.("betterSidebar");
          if (directBs) {
            mountRadarTab(directBs);
          } else if (typeof ctx?.inject === "function") {
            ctx.inject(["betterSidebar"], (sub) => {
              if (disposed) return;
              mountRadarTab(sub?.betterSidebar ?? sub?.get?.("betterSidebar"));
            });
          }
        } catch (err) {
          console.warn("[dsh-finder-reveal] failed to register betterSidebar live-monitor tab:", err);
        }

        // Install one-click workspace pinning (floating hover pin button + native context menu + persistent markers).
        let workspacePinCtrl = null;
        try {
          workspacePinCtrl = installWorkspacePinController(ctx);
        } catch (err) {
          console.warn("[dsh-finder-reveal] failed to install workspace pin controller:", err);
        }

        // Install auto-pin-on-reply subtle badge controller (marks pending reply / approval sessions without mutating React DOM).
        let sessionAutoPinCtrl = null;
        try {
          sessionAutoPinCtrl = installSessionAutoPinBadgeController(ctx);
        } catch (err) {
          console.warn("[dsh-finder-reveal] failed to install session auto-pin badge controller:", err);
        }

        const onContextMenu = (e) => {
          const filePath = extractPathFromTarget(e.target);
          if (!filePath) return;
          e.preventDefault();
          e.stopPropagation();
          showContextMenu(e.clientX, e.clientY, filePath);
        };

        const onPointerDown = (e) => {
          const menu = document.getElementById(MENU_ID);
          if (menu && !menu.contains(e.target)) dismissMenu();
        };

        const resolveClickableFilePath = (target) => {
          const el = target instanceof Element ? target : target?.parentElement;
          if (!el) return null;
          // Never hijack clicks inside our own overlays or dsh-agy-link owned media/cards.
          if (
            el.closest(
              `#${MENU_ID}, #${MODAL_ID}, #${RADAR_DRAWER_ID}, .agy-lightbox, .agy-embed, .agy-btw-dock, .agy-image-link-chip, [data-agy-link-enhanced="true"], [data-agy-video-enhanced="true"], [data-agy-audio-enhanced="true"]`,
            )
          ) {
            return null;
          }
          const anchor = el.closest("a[href], [data-path], [data-file-path], [data-filepath]");
          if (!anchor) return null;
          const rawCandidates = [
            anchor.getAttribute("href"),
            anchor.getAttribute("data-path"),
            anchor.getAttribute("data-file-path"),
            anchor.getAttribute("data-filepath"),
            anchor.getAttribute("title"),
          ];
          for (const raw of rawCandidates) {
            if (!raw) continue;
            const p = cleanCandidatePath(raw);
            if (p && HAS_FILE_EXT_RE.test(p)) return p;
          }
          return null;
        };

        const onClick = (e) => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          const filePath = resolveClickableFilePath(e.target);
          if (!filePath) return;
          if (previewKindOf(filePath)) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
            showPreviewModal(filePath);
            return;
          }
          if (EXTERNAL_DOC_EXT_RE.test(filePath)) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === "function") e.stopImmediatePropagation();
            void openPath(filePath, false, { expectFile: true });
          }
        };

        const onKeyDown = (e) => {
          if (e.key === "Escape") {
            dismissMenu();
            dismissPreviewModal();
            dismissTaskRadarDrawer();
          }
        };

        let tableTimer = null;
        let tableRafId = null;
        let healTimer = null;
        let lastTableFlushAt = 0;
        const pendingTableRoots = new Set();

        const flushEnhanceTables = () => {
          tableTimer = null;
          tableRafId = null;
          if (disposed) {
            pendingTableRoots.clear();
            return;
          }
          lastTableFlushAt = Date.now();
          const roots = pendingTableRoots.size > 0 ? Array.from(pendingTableRoots) : [document];
          pendingTableRoots.clear();
          enhanceMarkdownTables(roots);
        };

        const scheduleTableRaf = () => {
          if (disposed || tableRafId !== null) return;
          if (typeof window?.requestAnimationFrame === "function") {
            tableRafId = window.requestAnimationFrame(flushEnhanceTables);
          } else {
            tableTimer = setTimeout(flushEnhanceTables, 16);
          }
        };

        const scheduleEnhanceTables = (roots = null) => {
          if (disposed) return;
          if (roots && typeof roots[Symbol.iterator] === "function") {
            for (const r of roots) {
              if (!pendingTableRoots.has(document)) {
                pendingTableRoots.add(r);
              }
            }
            if (pendingTableRoots.size > 64) {
              pendingTableRoots.clear();
              pendingTableRoots.add(document);
            }
          } else {
            pendingTableRoots.clear();
            pendingTableRoots.add(document);
          }
          if (tableRafId !== null || tableTimer !== null) return;
          const elapsed = Date.now() - lastTableFlushAt;
          if (elapsed >= 180) {
            scheduleTableRaf();
          } else {
            tableTimer = setTimeout(() => {
              tableTimer = null;
              scheduleTableRaf();
            }, 180 - elapsed);
          }
        };

        const scheduleHealSurface = () => {
          if (disposed || healTimer) return;
          healTimer = setTimeout(() => {
            healTimer = null;
            if (!disposed) healStaleContextSurface(document);
          }, 120);
        };
        scheduleEnhanceTables([document]);
        healStaleContextSurface(document);
        let consecutiveMissing = 0;
        let lastAutoReportAt = 0;
        const runComposerWatchdog = () => {
          if (disposed || (typeof document !== "undefined" && document.hidden)) return;
          healStaleContextSurface(document);
          const health = inspectComposerHealth(document);
          if (health.missing) {
            consecutiveMissing += 1;
            if (consecutiveMissing >= 2) {
              const now = Date.now();
              if (now - lastAutoReportAt > 60_000) {
                lastAutoReportAt = now;
                postComposerBlackbox("auto-detected-missing", health);
              }
              syncRescueButton(true, health);
            }
          } else {
            if (consecutiveMissing >= 2) {
              postComposerBlackbox("auto-recovered", health);
            }
            consecutiveMissing = 0;
            syncRescueButton(false, health);
          }
        };
        const healInterval = setInterval(runComposerWatchdog, 1200);
        const onWindowError = (ev) => {
          recordClientError("error", ev?.message || ev?.error?.message, ev?.error?.stack);
        };
        const onUnhandledRejection = (ev) => {
          const r = ev?.reason;
          recordClientError("unhandledrejection", r?.message || r, r?.stack);
        };
        window.addEventListener("error", onWindowError);
        window.addEventListener("unhandledrejection", onUnhandledRejection);
        const origConsoleError = typeof console !== "undefined" && typeof console.error === "function" ? console.error : null;
        let wrappedConsoleError = null;
        if (origConsoleError) {
          wrappedConsoleError = function (...args) {
            try {
              const textParts = [];
              let errObj = null;
              for (const arg of args) {
                if (arg instanceof Error) {
                  if (!errObj) errObj = arg;
                  textParts.push(`${arg.name}: ${arg.message}`);
                } else if (typeof arg === "string") {
                  textParts.push(arg);
                } else if (arg && typeof arg === "object" && typeof arg.message === "string") {
                  if (!errObj) errObj = arg;
                  textParts.push(arg.message);
                }
              }
              const joined = textParts.join(" ").slice(0, 400);
              const isSlotCrash = /slot entry crashed in/i.test(joined);
              if (isSlotCrash || errObj) {
                const stackStr = String(errObj?.stack || "").slice(0, 1400);
                recordClientError(isSlotCrash ? "slot-crash" : "console-error", joined || errObj?.message, stackStr);
                if (isSlotCrash) {
                  postComposerBlackbox("slot-crash-trace", inspectComposerHealth(document), {
                    summary: joined,
                    errorName: errObj?.name || null,
                    errorMessage: errObj?.message || null,
                    errorStack: stackStr || null,
                  });
                }
              }
            } catch {}
            return origConsoleError.apply(this, args);
          };
          console.error = wrappedConsoleError;
        }
        const tableObserver = typeof MutationObserver !== "undefined"
          ? new MutationObserver((mutations) => {
              if (disposed) return;
              const { needTables, needHeal, needWsPins, tableRoots } = classifyMutationBatch(mutations);
              if (needTables) scheduleEnhanceTables(tableRoots);
              if (needHeal) scheduleHealSurface();
              if (needWsPins) {
                workspacePinCtrl?.scheduleSyncDom?.();
                sessionAutoPinCtrl?.scheduleSyncDom?.();
              }
            })
          : null;
        if (tableObserver && document.body) {
          tableObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["data-lc-surface"],
          });
        }

        window.__dshWorkspaceFileHandlerOwner = "dsh-finder-reveal";
        document.addEventListener("click", onClick, true);
        document.addEventListener("contextmenu", onContextMenu, true);
        document.addEventListener("pointerdown", onPointerDown, true);
        document.addEventListener("keydown", onKeyDown, true);
        window.addEventListener("blur", dismissMenu);

        return () => {
          disposed = true;
          if (window.__dshWorkspaceFileHandlerOwner === "dsh-finder-reveal") {
            delete window.__dshWorkspaceFileHandlerOwner;
          }
          dismissMenu();
          dismissPreviewModal();
          dismissTaskRadarDrawer();
          dismissRescueButton();
          if (tableRafId !== null && typeof window?.cancelAnimationFrame === "function") {
            try { window.cancelAnimationFrame(tableRafId); } catch {}
          }
          tableRafId = null;
          if (tableTimer) clearTimeout(tableTimer);
          tableTimer = null;
          pendingTableRoots.clear();
          if (healTimer) clearTimeout(healTimer);
          healTimer = null;
          clearInterval(healInterval);
          window.removeEventListener("error", onWindowError);
          window.removeEventListener("unhandledrejection", onUnhandledRejection);
          if (tableObserver) tableObserver.disconnect();
          // Unregister React-managed slots first and NEVER call `.remove()` on `DOCK_ID`:
          // `DOCK_ID` is owned by React inside `conversation.input.right` (`InputBar`);
          // detaching it manually before SlotCore's microtask flush causes React's commit
          // unmount `removeChild` to throw NotFoundError and crash `conversation.composer.bar`.
          try {
            if (typeof disposeDockSlot === "function") disposeDockSlot();
          } catch {}
          try {
            if (typeof disposeRadarSidebarTab === "function") disposeRadarSidebarTab();
          } catch {}
          try {
            workspacePinCtrl?.dispose?.();
          } catch {}
          try {
            sessionAutoPinCtrl?.dispose?.();
          } catch {}
          document.removeEventListener("click", onClick, true);
          document.removeEventListener("contextmenu", onContextMenu, true);
          document.removeEventListener("pointerdown", onPointerDown, true);
          document.removeEventListener("keydown", onKeyDown, true);
          window.removeEventListener("blur", dismissMenu);
          document.getElementById(STYLE_ID)?.remove();
          // Defer tearing down error observers until after SlotCore's microtask flush so
          // any HMR unmount error is still guarded and captured in the blackbox log.
          setTimeout(() => {
            if (origConsoleError && console.error === wrappedConsoleError) {
              console.error = origConsoleError;
            }
            try {
              if (typeof disposeSlotGuard === "function") disposeSlotGuard();
            } catch {}
          }, 0);
        };
      };

      if (ctx && typeof ctx.effect === "function") {
        ctx.effect(install);
      } else {
        install();
      }
    }

    exports.apply = apply;
    exports.inject = inject;
    exports.name = name;
    exports.healStaleContextSurface = healStaleContextSurface;
    exports.inspectComposerHealth = inspectComposerHealth;
    exports.installComposerSlotGuard = installComposerSlotGuard;
    exports.reviveComposerBarSlot = reviveComposerBarSlot;
    exports.readContextPercent = readContextPercent;
    exports.createAutoCompactController = createAutoCompactController;
    exports.installWorkspacePinController = installWorkspacePinController;
    exports.installSessionAutoPinBadgeController = installSessionAutoPinBadgeController;
    exports.hideDshBriefBlocks = hideDshBriefBlocks;
    exports.enhanceMarkdownTables = enhanceMarkdownTables;
    exports.classifyMutationBatch = classifyMutationBatch;
    exports.isPluginOwnedNode = isPluginOwnedNode;
    return module.exports;
  },
});
