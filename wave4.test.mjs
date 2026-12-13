import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import test from "node:test";
import {
  handleAutoPinsRequest,
  handleMeshInspectRequest,
  handleOpenRequest,
  handleViewRequest,
  handleWatchRequest,
  handleWorkspacePinsRequest,
  handleZipRequest,
  isAllowedOrigin,
  normalizeLocalPath,
} from "./index.js";
import { inspectMeshFile, parse3mfModelXml, parseStlBuffer } from "./mesh-inspect.js";

function makeMockRes() {
  let status = 0;
  let headers = {};
  let body = "";
  return {
    writeHead(s, h) { status = s; headers = h || {}; },
    end(c) { body = String(c || ""); },
    get status() { return status; },
    get headers() { return headers; },
    get body() { return body; },
  };
}

test("wave4 HTML canvas: ?live=1 injects window.onerror bridge and ?download=1 sets attachment header", () => {
  const html = "<!doctype html><html><head><title>Demo</title></head><body><h1>Hi</h1></body></html>";
  const rLive = makeMockRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/tmp/app.html&live=1", headers: {} },
    rLive,
    { exists: () => true, stat: () => ({ isFile: () => true, size: html.length }), readFile: () => Buffer.from(html) },
  );
  assert.equal(rLive.status, 200);
  assert.match(rLive.body, /data-dfr-error-bridge/);
  assert.match(rLive.body, /dfr-html-error/);

  const rDl = makeMockRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/tmp/app.html&download=1", headers: {} },
    rDl,
    { exists: () => true, stat: () => ({ isFile: () => true, size: html.length }), readFile: () => Buffer.from(html) },
  );
  assert.equal(rDl.status, 200);
  assert.match(String(rDl.headers["Content-Disposition"]), /attachment; filename="app\.html"/);
});

test("wave4 3D mesh-inspect: detects watertight closed tetrahedron STL and open-hole non-watertight mesh", () => {
  // Closed tetrahedron (4 triangles, 6 shared edges -> watertight = true)
  const closedAscii = `solid tetra
facet normal 0 0 -1
 outer loop
  vertex 0 0 0
  vertex 10 0 0
  vertex 0 10 0
 endloop
endfacet
facet normal 0 -1 0
 outer loop
  vertex 0 0 0
  vertex 0 0 10
  vertex 10 0 0
 endloop
endfacet
facet normal -1 0 0
 outer loop
  vertex 0 0 0
  vertex 0 10 0
  vertex 0 0 10
 endloop
endfacet
facet normal 1 1 1
 outer loop
  vertex 10 0 0
  vertex 0 0 10
  vertex 0 10 0
 endloop
endfacet
endsolid tetra`;
  const closed = parseStlBuffer(Buffer.from(closedAscii, "utf8"));
  assert.equal(closed.triangles, 4);
  assert.equal(closed.watertight, true);
  assert.equal(closed.openBoundaryEdges, 0);
  assert.equal(closed.fitsBambuH2C, true);
  assert.deepEqual(closed.bounds, { sizeX: 10, sizeY: 10, sizeZ: 10 });

  // Open single triangle -> 3 open boundary edges -> watertight = false
  const openXml = `<model><resources><object id="1"><mesh><vertices>
    <vertex x="0" y="0" z="0"/><vertex x="20" y="0" z="0"/><vertex x="0" y="30" z="0"/>
  </vertices><triangles><triangle v1="0" v2="1" v3="2"/></triangles></mesh></object></resources></model>`;
  const open = parse3mfModelXml(openXml);
  assert.equal(open.triangles, 1);
  assert.equal(open.watertight, false);
  assert.equal(open.openBoundaryEdges, 3);

  const res = makeMockRes();
  handleMeshInspectRequest(
    { method: "GET", url: "/plugins/finder-reveal/mesh-inspect?path=/tmp/part.stl", headers: {} },
    res,
    { inspect: () => ({ ...closed, engines: ["builtin-canvas3d"] }) },
  );
  assert.equal(res.status, 200);
  assert.equal(JSON.parse(res.body).watertight, true);
});

test("第6轮：3MF乱序属性与多mesh解析、NaN/退化三角形过滤、SVG沙箱CSP与live报错风暴限流", () => {
  // 1. 乱序属性 (z/y/x, v3/v1/v2) + 多 <mesh> + 退化三角形
  const reordered3mf = `<model><resources>
    <object id="1"><mesh>
      <vertices>
        <vertex z="0" y="0" x="0"/><vertex y="0" z="0" x="10"/><vertex x="0" z="0" y="10"/>
      </vertices>
      <triangles>
        <triangle v3="2" v1="0" v2="1"/>
        <triangle v1="0" v2="0" v3="1"/>
      </triangles>
    </mesh></object>
    <object id="2"><mesh>
      <vertices>
        <vertex x="0" y="0" z="5"/><vertex x="10" y="0" z="5"/><vertex x="0" y="10" z="5"/>
      </vertices>
      <triangles><triangle v1="0" v2="1" v3="2"/></triangles>
    </mesh></object>
  </resources></model>`;
  const parsed = parse3mfModelXml(reordered3mf);
  assert.equal(parsed.triangles, 2);
  assert.equal(parsed.degenerateTriangles, 1);
  assert.equal(parsed.bounds.sizeZ, 5);

  // 2. 二进制 STL 含 NaN 顶点不应污染 bounds/流形
  const buf = Buffer.alloc(84 + 2 * 50);
  buf.writeUInt32LE(2, 80);
  // 第 1 个三角形含 NaN
  buf.writeFloatLE(Number.NaN, 84 + 12);
  // 第 2 个正常三角形
  const o2 = 84 + 50 + 12;
  buf.writeFloatLE(0, o2); buf.writeFloatLE(0, o2 + 4); buf.writeFloatLE(0, o2 + 8);
  buf.writeFloatLE(5, o2 + 12); buf.writeFloatLE(0, o2 + 16); buf.writeFloatLE(0, o2 + 20);
  buf.writeFloatLE(0, o2 + 24); buf.writeFloatLE(5, o2 + 28); buf.writeFloatLE(0, o2 + 32);
  const stlRes = parseStlBuffer(buf);
  assert.equal(stlRes.triangles, 1);
  assert.equal(stlRes.invalidVerticesSkipped, 1);
  assert.deepEqual(stlRes.bounds, { sizeX: 5, sizeY: 5, sizeZ: 0 });

  // 3. SVG 预览强制附带 sandbox CSP 与 nosniff，且 live 桥带报错限流
  const svgRes = makeMockRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/tmp/pic.svg", headers: {} },
    svgRes,
    { exists: () => true, stat: () => ({ isFile: () => true, size: 40 }), readFile: () => Buffer.from("<svg></svg>") },
  );
  assert.equal(svgRes.status, 200);
  assert.equal(svgRes.headers["X-Content-Type-Options"], "nosniff");
  assert.match(String(svgRes.headers["Content-Security-Policy"] || ""), /sandbox/);

  const htmlRes = makeMockRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/tmp/app.html&live=1", headers: {} },
    htmlRes,
    { exists: () => true, stat: () => ({ isFile: () => true, size: 20 }), readFile: () => Buffer.from("<head></head>") },
  );
  assert.match(htmlRes.body, /winCnt>=5/);
  assert.match(String(htmlRes.headers["Content-Security-Policy"] || ""), /sandbox/);
});

test("第7轮安全攻防：CSRF Origin:null/cross-site拦截、敏感路径与软链逃逸拦截、HTML沙箱隔离与413载荷限制", async () => {
  // 1. Origin: null（沙箱 iframe CSRF）与 Sec-Fetch-Site: cross-site 必须拒绝
  assert.equal(isAllowedOrigin({ headers: { origin: "null" } }), false);
  assert.equal(isAllowedOrigin({ headers: { "sec-fetch-site": "cross-site" } }), false);
  assert.equal(isAllowedOrigin({ headers: { origin: "https://evil.example" } }), false);
  assert.equal(isAllowedOrigin({ headers: { origin: "http://127.0.0.1:3000" } }), true);
  assert.equal(isAllowedOrigin({ headers: { origin: "dsh-app://app" } }), true);

  const nullOriginRes = makeMockRes();
  await handleOpenRequest(
    { method: "POST", url: "/plugins/finder-reveal/open?path=/tmp/demo.txt", headers: { origin: "null" } },
    nullOriginRes,
  );
  assert.equal(nullOriginRes.status, 403);

  const crossSiteView = makeMockRes();
  handleViewRequest(
    { method: "GET", url: "/plugins/finder-reveal/view?path=/tmp/a.html", headers: { "sec-fetch-site": "cross-site" } },
    crossSiteView,
  );
  assert.equal(crossSiteView.status, 403);
  assert.equal(crossSiteView.headers["X-Content-Type-Options"], "nosniff");

  // 2. NUL 字节与敏感目录/凭据路径拦截
  assert.equal(normalizeLocalPath("/tmp/a\0.html"), "");
  assert.equal(normalizeLocalPath("/tmp/a%00.html"), "");
  assert.equal(normalizeLocalPath("/Users/demo/../../etc/passwd"), "/etc/passwd");

  for (const sensitive of [
    join(homedir(), ".ssh", "id_rsa"),
    join(homedir(), ".dsh", ".credentials.yaml"),
    "/etc/shadow",
  ]) {
    const rOpen = makeMockRes();
    await handleOpenRequest(
      { method: "POST", url: `/plugins/finder-reveal/open?path=${encodeURIComponent(sensitive)}`, headers: {} },
      rOpen,
      { exists: () => true },
    );
    assert.equal(rOpen.status, 403);

    const rZip = makeMockRes();
    await handleZipRequest(
      { method: "POST", url: `/plugins/finder-reveal/zip?path=${encodeURIComponent(sensitive)}`, headers: {} },
      rZip,
      { exists: () => true },
    );
    assert.equal(rZip.status, 403);
  }

  // 3. 真实文件系统符号链接逃逸拦截：允许目录内放置 evil.html 软链指向 .env / .credentials.yaml
  const dir = mkdtempSync(join(tmpdir(), "dfr-sec-"));
  try {
    const secretFile = join(dir, ".credentials.yaml");
    writeFileSync(secretFile, "secret_token: super-secret\n", "utf8");
    const linkHtml = join(dir, "evil.html");
    symlinkSync(secretFile, linkHtml);

    const symlinkViewRes = makeMockRes();
    handleViewRequest(
      { method: "GET", url: `/plugins/finder-reveal/view?path=${encodeURIComponent(linkHtml)}`, headers: {} },
      symlinkViewRes,
    );
    assert.equal(symlinkViewRes.status, 403);

    const linkStl = join(dir, "evil.stl");
    symlinkSync(secretFile, linkStl);
    const symlinkMeshRes = makeMockRes();
    handleMeshInspectRequest(
      { method: "GET", url: `/plugins/finder-reveal/mesh-inspect?path=${encodeURIComponent(linkStl)}`, headers: {} },
      symlinkMeshRes,
    );
    assert.equal(symlinkMeshRes.status, 422);

    const okHtml = join(dir, "safe.html");
    writeFileSync(okHtml, "<h1>Safe</h1>", "utf8");
    const safeHtmlRes = makeMockRes();
    handleViewRequest(
      { method: "GET", url: `/plugins/finder-reveal/view?path=${encodeURIComponent(okHtml)}`, headers: {} },
      safeHtmlRes,
    );
    assert.equal(safeHtmlRes.status, 200);
    assert.equal(safeHtmlRes.headers["X-Content-Type-Options"], "nosniff");
    assert.match(String(safeHtmlRes.headers["Content-Security-Policy"] || ""), /^sandbox allow-scripts\b/);
    assert.doesNotMatch(String(safeHtmlRes.headers["Content-Security-Policy"] || ""), /allow-same-origin/);

    // 4. watch 路由敏感路径拒绝
    const watchRes = makeMockRes();
    handleWatchRequest(
      { method: "GET", url: `/plugins/finder-reveal/watch?path=${encodeURIComponent(secretFile)}`, headers: {} },
      watchRes,
    );
    assert.equal(watchRes.status, 403);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }

  // 5. client.js iframe sandbox 不含 allow-same-origin，且校验 ev.source
  const clientSrc = readFileSync(new URL("./client.js", import.meta.url), "utf8");
  assert.doesNotMatch(clientSrc, /sandbox",\s*"[^"]*allow-same-origin/);
  assert.match(clientSrc, /ev\?\.source\s*!==\s*iframeEl\.contentWindow/);

  // 6. 超大 POST 请求体必须返回 413 Payload Too Large
  const bigReq1 = Readable.from([JSON.stringify({ workspaceId: "w1", pad: "a".repeat(40 * 1024) })]);
  bigReq1.method = "POST";
  bigReq1.headers = { origin: "http://127.0.0.1:3000" };
  const bigRes1 = makeMockRes();
  await handleWorkspacePinsRequest(bigReq1, bigRes1, {});
  assert.equal(bigRes1.status, 413);

  const bigReq2 = Readable.from([JSON.stringify({ action: "toggle", pad: "b".repeat(20 * 1024) })]);
  bigReq2.method = "POST";
  bigReq2.headers = { origin: "http://127.0.0.1:3000" };
  const bigRes2 = makeMockRes();
  await handleAutoPinsRequest(bigReq2, bigRes2, {
    controller: {
      reconcileWithRegistry() {},
      getSnapshot: () => ({ enabled: true, count: 0, items: {} }),
    },
  });
  assert.equal(bigRes2.status, 413);

  // 7. 3MF 恶意路径参数拒绝
  assert.throws(() => inspectMeshFile("-evil.3mf"), /无效的 3D 模型路径/);
});
