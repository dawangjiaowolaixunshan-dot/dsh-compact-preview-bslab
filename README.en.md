# BSLab · DSH Compact, Preview & Sidebar Power-Pack (`dsh-compact-preview-bslab` v1.3.0)

> [简体中文](./README.md) | **English** | Website: [bslab.cn](https://bslab.cn)
>
> *Renamed from `dsh-finder-reveal` to `dsh-compact-preview-bslab` as part of the BSLab DSH plugin suite; internal protocols and settings remain 100% compatible.*
>
> **All-in-one Workspace, Sidebar, Preview & Auto-Compact Power-Pack for DeepSeek Harness (DSH) & DSH Go** — zero core patches, survives official upgrades.

---

## Why Use It

| Module | What It Solves | Key Capabilities |
| :--- | :--- | :--- |
| **Sidebar Pin & AI Auto-Pin** | Hard to spot finished or approval-pending threads among dozens of chats | One-click pin (`/pin`), plus automatic float-to-top when an AI turn completes or waits for approval—returns automatically once you reply (`/autopin`) |
| **Live Task Progress Monitor** | Long agent runs feel like a black box | Native right sidebar & bottom drawer subscribing to DSH SSE events, step tracker, live ETA countdown, and clickable output paths |
| **Composer Auto `/compact` (65%)** | Context bloat slows models down and wastes tokens | One-tap `⚡ Compact`, smart 65% sweet-spot auto-compact (auto-yields when managed by `dsh-agy-link`), plus quick buttons for `/plan`, `/goal`, `/md` |
| **Live-Reload HTML Error Canvas** | Manual reloads and copy-pasting stack traces | Full-height live-reload HTML preview with automatic `window.onerror` / `unhandledrejection` capture and one-click send-stack-to-model fix |
| **Zero-Dependency 3D (STL / 3MF) Preview** | Finding mesh defects only after opening a slicer | Pure frontend binary/ASCII STL & 3MF inspector with watertight/manifold check, build-plate fit check, and interactive 360° / quad-view |
| **Finder Reveal, ZIP Export & Media Preview** | Opening folders or external players for every artifact | Codex-style right-click menu (Reveal in Finder, Open in Default App, ZIP export via `ditto`, Copy Path), Range-206 audio/video player, and 16 Office formats direct open |
| **Zero-Scroll Markdown Cards & Auto Titles** | Horizontal scrolling on wide tables and truncated thread titles | Auto-wraps tables, converts 4+ column tables into clean vertical cards, auto-summarizes thread titles (`/title`), and syncs with **DSH Go** via Native Plugin Protocol v1 |

---

## Installation

```bash
# Install via npm (Recommended)
dsh plugin add dsh-compact-preview-bslab

# Or install directly from GitHub
dsh plugin add github:dawangjiaowolaixunshan-dot/dsh-compact-preview-bslab
```

Restart DSH Desktop once after installation.

---

## Security & Testing

- **Host Connection Admission Gate**: All HTTP endpoints enforce DSH host `connection.requestRejection(req)` / `connection.admit(req)` authentication; unauthenticated or cross-site requests receive `401` / `403`.
- **Sandboxed Previews**: Preview `iframe` drops same-origin privileges with strict `postMessage` origin validation and SVG CSP isolation.
- **Run tests locally**:

```bash
npm test
```

## License

MIT
