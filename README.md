# BSLab · DSH Compact, Preview & Sidebar Power-Pack (`dsh-compact-preview-bslab` v1.3.0)

> **简体中文** | [English](./README.en.md) | 官网：[bslab.cn](https://bslab.cn)
>
> *原包名 `dsh-finder-reveal` 全新升级更名为 `dsh-compact-preview-bslab`（BSLab 系列插件）；内部协议与配置 100% 向下兼容。*
>
> **DeepSeek Harness (DSH) & DSH Go 桌面效率与侧栏增强全家桶** — 侧栏项目置顶与 AI 完工自动置顶、实时施工进度直播、65% 智能自动压缩、热重载 HTML 纠错画布、零依赖 3D（STL/3MF）流形预览、Finder 访达与 ZIP 转发、宽表卡片与手机端原生联动。零核心侵入，官方升级不丢失。
>
> **All-in-one Workspace, Sidebar, Preview & Auto-Compact Power-Pack for DeepSeek Harness & DSH Go** — auto-pin finished/approval threads, live task progress, HTML live-reload error canvas, 3D STL/3MF preview, 65% auto `/compact`, Finder reveal & ZIP export.

---

## 核心亮点一览

| 模块 | 解决的痛点 | 核心能力 |
| :--- | :--- | :--- |
| **侧栏项目置顶 & AI 完工自动置顶（v1.3.0）** | 并发开十几个会话，AI 跑完或等你审批时找不到在哪条线程 | 悬停图钉/右键/ `/pin` 持久化置顶常用项目；**AI 回复完成或等待审批时自动浮至侧栏最顶**，你一回复自动归位（保护手动置顶，支持 `/autopin`） |
| **DSH Go 手机端原生协议联动（v1.3.0）** | 出门用手机端看不到电脑端实时进度、也没法一键压缩或起标题 | 原生接入 DSH Go 插件协议 v1，手机端直接展示实时进度状态条、一键压缩/起标题按钮与快捷工具面板 |
| **DSH 实时进度（施工直播）** | 长任务黑盒等待、多会话并行难追踪 | 原生右侧栏 + 底部一键抽屉、步骤清单/智能估步、**预计剩余时间（ETA）倒计时**、产物路径一键访达定位、多会话绝不串台 |
| **底栏一键压缩 & 65% 自动压缩** | 反复手敲斜杠命令、上下文膨胀拖慢速度 | 原生底栏 `⚡ 压缩`、`自动压缩:开/关`（65% 黄金甜点区 + 底层托管自动退让）、`计划 / 目标 / 文档 / 实时进度` 一键直达与 `▾/▸` 折叠 |
| **热重载 HTML 纠错画布** | 前端改一版手动刷一次、报错还得手动复制堆栈 | 92vh 全高画布 + SSE 文件变更热重载 + 自动注入 JS/Promise 报错捕获桥 + **「一键带堆栈发给模型修复」** + 单文件下载 |
| **零依赖 3D（STL/3MF）体检预览** | 发给切片软件才知道模型漏面、尺寸超床 | 纯前端零依赖解析二进制/ASCII `.stl` 与 `.3mf`，自动检测**水密流形闭合性（开放边/非流形边）**、打印床尺寸适配（如 Bambu H2C `325×320×325 mm`）、本地 Blender/OpenSCAD 探测与 360°/四视图交互预览 |
| **全品类产物预览 & 办公文档直开** | 点击文档误开文件夹、视频不能拖进度条、转发文件要先找目录 | 右键 Codex 风格菜单（访达显示 / 默认应用打开 / 一键 `ditto` 打包 ZIP / 复制路径）；左键内置预览网页/矢量/音视频（支持 `Range 206` 拖动与 `0.75x–2.0x` 倍速）；**16 类办公文档左键直开系统对应应用** |
| **Markdown 表格零横滑 & 宽表卡片** | 窄窗口看多列表格疯狂左右横滑 | 自动按容器满宽折行；**4 列及以上宽表**自动转为清爽纵向卡片，附「切回横表」与「全屏宽看」 |
| **中心思想自动起标题** | 默认会话名全是截断的开头半句，回看难找 | 首轮回复后自动提炼 6–16 字中心思想（自动剥离斜杠命令前缀、寒暄轮第 2 轮精炼），桌面端与 DSH Go 手机端双端同步，支持 `/title` |

---

## 功能详解 / Features

### 1. DSH 实时进度（施工直播右侧栏 + 底部一键呼出抽屉）
- **原生体验，零 `iframe` 侵入**：直接订阅 DSH 原生事件流（SSE）并自适应官方明暗主题；
- **双形态随时看**：输入框底栏常驻 **「实时进度」** 按钮，一键呼出/收起底部抽屉，也可在右侧栏独立标签页常驻盯盘；
- **精准估步与 ETA 倒计时**：自动折叠当前会话的步骤清单（无清单时智能估步）、执行目标、子助手状态、读写文件与命令时间轴，并实时计算**预计剩余时间倒计时（ETA）**与超时提醒；
- **一键直达产物 & 多线程不串台**：直连官方侧栏与席位当前激活会话 ID，多个独立会话自由切换不串台，点击时间轴中的文件路径可直接定位到访达。

### 2. 免敲命令行：底栏一键压缩、65% 自动压缩与快捷命令条
- **原生插槽零抖动**：挂载于 DSH 官方原生插槽（`conversation.input.right`），紧贴上下文环左侧、零额外垂直占位，内置热重载卸载防护（避免卸载时误伤 React 托管 DOM 导致输入框插槽被吊销）；
- **「⚡ 压缩」**：一点直接发送 `/acompact`（自动兼容 `/compact` 与 `/acp`）；上下文占比偏高时自动切换琥珀/珊瑚红预警色；
- **「自动压缩:开/关」**：默认开启并本地记忆状态，上下文到达 **65% 黄金甜点区** 且对话空闲时自动触发压缩（90 秒防重）；当检测到 `dsh-agy-link` 已接管底层托管压缩（`window.__dshAgyLinkAutoCompactManaged`）时自动退让，避免双层失步；
- **常用指令免敲直达**：并排集成 **`计划 (/plan)`、`目标 (/goal)`、`文档 (/md)`、`实时进度`** 一键按钮，条末提供 **`▾ / ▸`** 随时折叠精简。
> 注：若需要把原生 `/compact` 桥接至 `/acompact` 或 `/acp`，该命令桥接现已统一由配套插件 [dsh-go-effort](https://github.com/dawangjiaowolaixunshan-dot/dsh-go-effort) 维护，避免两款插件重复注册同一斜杠命令产生冲突。

### 3. 全高热重载 HTML 纠错画布
- 左键点击本地 `.html` / `.htm` / `.xhtml` 产物直接开启 92vh 全高热重载画布；
- 后端 `/plugins/finder-reveal/watch` 实时监听文件改动，保存即自动刷新画布，支持 `?download=1` 一键下载当前单文件；
- 自动向预览页注入轻量报错捕获桥（`window.onerror` & `unhandledrejection`），一旦页面出现运行时 JS 异常，底部立即弹出红色报错条，点击 **「一键带堆栈发给模型修复」** 直接将完整错误堆栈回填发送至当前对话。

### 4. 零依赖 3D（STL / 3MF）流形自检与交互预览
- 左键点击 `.stl`（同时支持二进制与 ASCII 格式）或 `.3mf`（上限 64MB）即可零外部依赖完成网格体检与交互预览；
- **自动几何与可打印性体检**：统计三角面数、长宽高包络尺寸、**开放边界边数与非流形边数（水密闭合判定）**、自动校验是否适配大尺寸打印床（内置 Bambu H2C `325 × 320 × 325 mm` 适配提示）并自动探测本机 Blender / OpenSCAD 引擎；
- **内置 3D 交互画布**：支持 360° 鼠标拖拽旋转、缩放与四视图快速切换，无需离开对话即可验收建模结果。

### 5. 右键文件快捷菜单、音视频流式预览 & 16 类办公文档左键直开
- **右键 Codex 风格快捷菜单**：右键点击对话中的 `file://` 链接、媒体产物或路径文字，可一键执行：内置预览/播放、**在 Finder 中显示**（`open -R`，原文件已移走时自动回退定位上级目录）、用系统默认应用打开、**一键打包 ZIP 转发**（`ditto --sequesterRsrc --keepParent`，保护中文文件名与资源分支）、复制完整路径；右键普通聊天文字完全不拦截；
- **全品类媒体左键内置预览**：左键 `.html` / `.svg` / `.mp4` / `.mov` / `.webm` / `.mp3` / `.wav` / `.m4a` 直接弹窗预览播放（后端完整支持 HTTP `Range 206` 分片拖动进度条，音视频支持 `0.75x–2.0x` 倍速与 `Esc` 快捷关闭）；
- **16 类办公文档左键直开**：左键点击 `.doc` / `.docx` / `.xls` / `.xlsx` / `.xlsm` / `.ppt` / `.pptx` / `.pdf` / `.pages` / `.numbers` / `.key` / `.rtf` / `.wps` / `.odt` / `.ods` / `.odp` 直接用系统对应应用打开，精准提取路径，彻底杜绝误开所在文件夹；
- **工作台文件拦截协作主权**：自动声明 `window.__dshWorkspaceFileHandlerOwner = "dsh-finder-reveal"`，与 `dsh-agy-link` 专属卡片容器安全避让，避免重复弹窗。

### 6. Markdown 表格零横滑 & 宽表纵向卡片
- 对话中所有 Markdown 表格自动按容器宽度折行（包括长文件路径与行内代码），彻底告别横向滚动条；
- **4 列及以上宽表**自动切换为高可读性的纵向卡片布局，卡片右上角提供 **「切回横表」** 与 **「全屏宽看」** 两个即时切换按钮。

### 7. 中心思想自动起标题 & `/title`（桌面端 + DSH Go 手机端双端同步）
- 首轮对话结束后，综合「用户需求 + 助手核心结论」自动提炼 6–16 字的线程中心思想作为会话标题（若首轮仅为寒暄，第 2 轮进入正题后自动再次精炼），并自动剥离开头斜杠命令，避免漏起标题；
- 优先经由轻量省流通道独立一次性会话提炼（规避 `AUX_DISABLED` 报错），异常时自动回退至本地零额度提炼，保证从不拖慢主对话；
- 支持双端通用斜杠命令 **`/title`**（不带参数自动重新提炼，`/title 自定义标题` 手动改名）。

---

## 安装与配置 / Installation & Configuration

### 通过 npm 安装（推荐）

```bash
dsh plugin add dsh-compact-preview-bslab
```

### 通过 GitHub 安装

```bash
dsh plugin add github:dawangjiaowolaixunshan-dot/dsh-compact-preview-bslab
```

安装完成后重启一次 DSH 桌面端即可生效（仅更新前端时可直接刷新界面）。

### 可选配置（`cordis.patch.yml`）

在 DSH 配置目录的 `cordis.patch.yml` 中，可在 `id: finder-reveal` 的 `config` 下按需调整：

```yaml
- insert:
    - id: finder-reveal
      name: "dsh-finder-reveal"
      config:
        enabled: true
        autoTitle: true          # 是否自动提炼线程标题（默认 true）
        titleProvider: ""        # 可选：指定提炼标题所用渠道（留空自动选择省流通道）
        titleModel: ""           # 可选：指定提炼标题所用模型（留空自动选择）
```

> 插件运行日志内置自动轮转机制，防止长期运行导致日志文件膨胀占满磁盘。

---

## 本地测试 / Testing

```bash
npm test
```

---

## 安全说明 / Security

- **强制连接准入校验**：全部后端 HTTP 路由（`/plugins/finder-reveal/open`、`/view`、`/zip`、`/watch`、`/mesh-inspect`、`/diag/composer`、`/live`、`/live/stream`）均强制接入 DSH 宿主连接准入层（`connection.requestRejection(req)` / `connection.admit(req)`）；若宿主缺少 `connection` 服务则拒绝挂载，未认证或跨站请求直接返回 `401` / `403`；
- **最小权限预览白名单与沙箱隔离**：`/view` 与 `/mesh-inspect` 仅放行白名单媒体/网页/3D 网格扩展名，不对外暴露任意源码、文本或密钥文件读取；预览 `iframe` 已移除同源权限并强校验 `postMessage` 来源，SVG 预览附带严格 CSP 沙箱，彻底杜绝同源 XSS。

---

## DSH 效率全家桶联动

本插件可独立运行，与同系列插件搭配时自动开启协同能力，无需额外配置：

| 插件 | 核心定位 | 与本插件的协同方式 |
| :--- | :--- | :--- |
| **[dsh-compact-preview-bslab](https://github.com/dawangjiaowolaixunshan-dot/dsh-compact-preview-bslab)**（本插件） | 上下文压缩、HTML/3D/音视频预览、侧栏置顶与办公文档直开全家桶 | 负责工作台文件拦截主权、实时施工直播、热重载 HTML、3D 体检、宽表卡片与 65% 上下文自动压缩 |
| **[dsh-quota-gemini-bslab](https://github.com/dawangjiaowolaixunshan-dot/dsh-quota-gemini-bslab)** | 双环 AI 额度/用量、智能思考、免费双子星与远程控制 | 接管 `/compact` 命令桥接（零冲突）；底栏与本插件按钮并排无重叠；共享 `/md` 长文阅读与手机端 DSH Go 双端体验 |
| **[dsh-image-video-canvas-bslab](https://github.com/dawangjiaowolaixunshan-dot/dsh-image-video-canvas-bslab)** | 五通道多引擎 AI 生图与视频无限画布 | 图片产物自动交由无限画布接管展开精修与图生视频；非图片产物（网页/视频/3D/办公文档）继续由本插件处理，互不抢占 |

## License

MIT
