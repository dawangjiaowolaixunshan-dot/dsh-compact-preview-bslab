import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, extname, resolve } from "node:path";

const MAX_MESH_FILE_BYTES = 64 * 1024 * 1024;
const MAX_TRIANGLES = 500_000;
const MAX_PREVIEW_TRIANGLES = 5000;
const UNZIP_TIMEOUT_MS = 15_000;

function isFinitePoint(p) {
  return Array.isArray(p) && p.length === 3 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]);
}

function quantizeVertex(x, y, z) {
  return `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`;
}

function analyzeTriangles(triangles) {
  if (triangles.length > MAX_TRIANGLES) {
    throw new Error(`三角面数超过安全上限（${triangles.length} > ${MAX_TRIANGLES}），请先在建模软件中抽稀后再自检`);
  }
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  let degenerateTriangles = 0;
  let invalidVerticesSkipped = 0;
  const validTriangles = [];
  const edgeCounts = new Map();
  const addEdge = (a, b) => {
    if (a === b) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    edgeCounts.set(key, (edgeCounts.get(key) || 0) + 1);
  };

  for (let i = 0; i < triangles.length; i++) {
    const t = triangles[i];
    if (!isFinitePoint(t[0]) || !isFinitePoint(t[1]) || !isFinitePoint(t[2])) {
      invalidVerticesSkipped++;
      continue;
    }
    const k0 = quantizeVertex(t[0][0], t[0][1], t[0][2]);
    const k1 = quantizeVertex(t[1][0], t[1][1], t[1][2]);
    const k2 = quantizeVertex(t[2][0], t[2][1], t[2][2]);
    if (k0 === k1 || k1 === k2 || k2 === k0) {
      degenerateTriangles++;
      continue;
    }
    validTriangles.push(t);
    for (let k = 0; k < 3; k++) {
      const p = t[k];
      if (p[0] < minX) minX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[2] < minZ) minZ = p[2];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] > maxY) maxY = p[1];
      if (p[2] > maxZ) maxZ = p[2];
    }
    addEdge(k0, k1);
    addEdge(k1, k2);
    addEdge(k2, k0);
  }

  let openBoundaryEdges = 0;
  let nonManifoldEdges = 0;
  for (const count of edgeCounts.values()) {
    if (count === 1) openBoundaryEdges++;
    else if (count > 2) nonManifoldEdges++;
  }

  const hasGeom = validTriangles.length > 0 && Number.isFinite(minX);
  const sizeX = hasGeom ? Number((maxX - minX).toFixed(2)) : 0;
  const sizeY = hasGeom ? Number((maxY - minY).toFixed(2)) : 0;
  const sizeZ = hasGeom ? Number((maxZ - minZ).toFixed(2)) : 0;
  const center = hasGeom
    ? [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2]
    : [0, 0, 0];

  // Downsample uniformly for fast interactive Canvas 3D preview
  const step = validTriangles.length > MAX_PREVIEW_TRIANGLES
    ? Math.ceil(validTriangles.length / MAX_PREVIEW_TRIANGLES)
    : 1;
  const preview = [];
  for (let i = 0; i < validTriangles.length; i += step) {
    const t = validTriangles[i];
    preview.push([
      Number((t[0][0] - center[0]).toFixed(3)),
      Number((t[0][1] - center[1]).toFixed(3)),
      Number((t[0][2] - center[2]).toFixed(3)),
      Number((t[1][0] - center[0]).toFixed(3)),
      Number((t[1][1] - center[1]).toFixed(3)),
      Number((t[1][2] - center[2]).toFixed(3)),
      Number((t[2][0] - center[0]).toFixed(3)),
      Number((t[2][1] - center[1]).toFixed(3)),
      Number((t[2][2] - center[2]).toFixed(3)),
    ]);
  }

  return {
    triangles: validTriangles.length,
    degenerateTriangles,
    invalidVerticesSkipped,
    bounds: { sizeX, sizeY, sizeZ },
    fitsBambuH2C: sizeX <= 325 && sizeY <= 320 && sizeZ <= 325,
    openBoundaryEdges,
    nonManifoldEdges,
    watertight: validTriangles.length > 0 && openBoundaryEdges === 0 && nonManifoldEdges === 0,
    preview,
  };
}

export function parseStlBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 15) {
    throw new Error("STL 文件内容为空或损坏");
  }
  // Check binary STL exact byte length: 80-byte header + 4-byte count + count * 50
  if (buf.length >= 84) {
    const triCount = buf.readUInt32LE(80);
    const expected = 84 + triCount * 50;
    if (triCount > 0 && expected === buf.length) {
      if (triCount > MAX_TRIANGLES) {
        throw new Error(`二进制 STL 三角面数超过安全上限（${triCount} > ${MAX_TRIANGLES}）`);
      }
      const triangles = new Array(triCount);
      let off = 84;
      for (let i = 0; i < triCount; i++) {
        // skip 12-byte normal
        off += 12;
        const v0 = [buf.readFloatLE(off), buf.readFloatLE(off + 4), buf.readFloatLE(off + 8)];
        off += 12;
        const v1 = [buf.readFloatLE(off), buf.readFloatLE(off + 4), buf.readFloatLE(off + 8)];
        off += 12;
        const v2 = [buf.readFloatLE(off), buf.readFloatLE(off + 4), buf.readFloatLE(off + 8)];
        off += 14; // 12 bytes + 2-byte attribute count
        triangles[i] = [v0, v1, v2];
      }
      return { format: "stl-binary", ...analyzeTriangles(triangles) };
    }
  }
  // Fallback: ASCII STL
  const text = buf.toString("utf8");
  const vertexRe = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/g;
  const verts = [];
  let m;
  while ((m = vertexRe.exec(text)) !== null) {
    verts.push([Number(m[1]), Number(m[2]), Number(m[3])]);
    if (verts.length > MAX_TRIANGLES * 3) {
      throw new Error(`ASCII STL 三角面数超过安全上限（> ${MAX_TRIANGLES}）`);
    }
  }
  const triangles = [];
  for (let i = 0; i + 2 < verts.length; i += 3) {
    triangles.push([verts[i], verts[i + 1], verts[i + 2]]);
  }
  if (triangles.length === 0) throw new Error("无法解析 STL 三角网格数据");
  return { format: "stl-ascii", ...analyzeTriangles(triangles) };
}

function parseXmlTagAttrs(attrText) {
  const out = {};
  const attrRe = /\b([a-zA-Z0-9_:-]+)\s*=\s*["']([^"']*)["']/g;
  let m;
  while ((m = attrRe.exec(attrText)) !== null) {
    out[m[1]] = m[2];
  }
  return out;
}

export function parse3mfModelXml(xml) {
  // 按 <mesh> 分块解析并支持任意顺序的属性（x/y/z、v1/v2/v3），兼容多部件 3MF
  const meshBlocks = [];
  const meshRe = /<mesh\b[^>]*>([\s\S]*?)<\/mesh>/gi;
  let mm;
  while ((mm = meshRe.exec(xml)) !== null) {
    meshBlocks.push(mm[1]);
  }
  const blocks = meshBlocks.length > 0 ? meshBlocks : [xml];
  const triangles = [];

  for (const block of blocks) {
    const vertices = [];
    const vRe = /<vertex\b([^>]*?)\/?>/gi;
    let m;
    while ((m = vRe.exec(block)) !== null) {
      const attrs = parseXmlTagAttrs(m[1]);
      if (attrs.x !== undefined && attrs.y !== undefined && attrs.z !== undefined) {
        vertices.push([Number(attrs.x), Number(attrs.y), Number(attrs.z)]);
      }
    }
    const tRe = /<triangle\b([^>]*?)\/?>/gi;
    while ((m = tRe.exec(block)) !== null) {
      const attrs = parseXmlTagAttrs(m[1]);
      const a = vertices[Number(attrs.v1)];
      const b = vertices[Number(attrs.v2)];
      const c = vertices[Number(attrs.v3)];
      if (a && b && c) {
        triangles.push([a, b, c]);
        if (triangles.length > MAX_TRIANGLES) {
          throw new Error(`3MF 三角面数超过安全上限（> ${MAX_TRIANGLES}）`);
        }
      }
    }
  }
  if (triangles.length === 0) throw new Error("3MF 模型中未检测到有效三角网格");
  return { format: "3mf", ...analyzeTriangles(triangles) };
}

export function detectLocal3dEngines() {
  const engines = ["builtin-canvas3d"];
  for (const [name, paths] of [
    ["blender", ["/Applications/Blender.app/Contents/MacOS/Blender", "/opt/homebrew/bin/blender"]],
    ["openscad", ["/Applications/OpenSCAD.app/Contents/MacOS/OpenSCAD", "/opt/homebrew/bin/openscad", "/usr/local/bin/openscad"]],
  ]) {
    if (paths.some((p) => existsSync(p))) engines.push(name);
  }
  return engines;
}

function isUnsafeMeshPath(targetPath) {
  if (typeof targetPath !== "string" || !targetPath || targetPath.includes("\0")) return true;
  const norm = resolve(targetPath).replace(/\\/g, "/");
  const lower = norm.toLowerCase();
  const home = homedir().replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase();
  for (const prefix of [
    `${home}/.ssh`,
    `${home}/.aws`,
    `${home}/.gnupg`,
    `${home}/.kube`,
    `${home}/.dsh/agy-accounts`,
    `${home}/.dsh/auth`,
    `${home}/library/keychains`,
  ]) {
    if (lower === prefix || lower.startsWith(`${prefix}/`)) return true;
  }
  if (/\/(?:\.ssh|\.aws|\.gnupg|\.kube)(?:\/|$)/i.test(norm)) return true;
  if (/^\/(?:private\/)?etc\/(?:shadow|master\.passwd|sudoers|passwd)(?:\/|$)/i.test(norm)) return true;
  const base = basename(norm).toLowerCase();
  if (base === ".credentials.yaml" || base === ".credentials.yml") return true;
  return false;
}

function isSafe3mfEntryName(entry) {
  return (
    typeof entry === "string" &&
    entry.length > 0 &&
    !entry.startsWith("-") &&
    !entry.startsWith("/") &&
    !entry.includes("..") &&
    !/[\0*?[\]]/.test(entry) &&
    /\.model$/i.test(entry)
  );
}

export function inspectMeshFile(filePath) {
  if (typeof filePath !== "string" || !filePath || filePath.includes("\0") || filePath.startsWith("-")) {
    throw new Error("无效的 3D 模型路径");
  }
  if (isUnsafeMeshPath(filePath)) throw new Error("拒绝检查敏感路径");
  if (!existsSync(filePath)) throw new Error("文件不存在");
  let realPath = filePath;
  try {
    realPath = realpathSync(filePath);
  } catch {
    throw new Error("无法解析 3D 模型真实路径");
  }
  if (isUnsafeMeshPath(realPath)) throw new Error("拒绝通过符号链接检查敏感路径");
  const st = statSync(realPath);
  if (!st.isFile() || st.size > MAX_MESH_FILE_BYTES) {
    throw new Error("3D 模型文件过大（上限 64MB）或不是普通文件");
  }
  const ext = extname(realPath).toLowerCase();
  if (ext === ".stl") {
    return { ...parseStlBuffer(readFileSync(realPath)), engines: detectLocal3dEngines() };
  }
  if (ext === ".3mf") {
    // 兼容标准 3D/3dmodel.model 以及 Bambu Studio 多部件分拆在 3D/Objects/*.model 下的模型文件
    let entryList = [];
    try {
      const listing = execFileSync("unzip", ["-Z1", "--", realPath], {
        maxBuffer: 2 * 1024 * 1024,
        timeout: UNZIP_TIMEOUT_MS,
        encoding: "utf8",
      });
      entryList = listing
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => isSafe3mfEntryName(s));
    } catch {
      entryList = ["3D/3dmodel.model"];
    }
    const targetEntries = entryList.length > 0 ? entryList.slice(0, 24) : ["3D/3dmodel.model"];
    const xmlParts = [];
    const totalDeadline = Date.now() + 20_000;
    let totalXmlBytes = 0;
    for (const entry of targetEntries) {
      if (!isSafe3mfEntryName(entry)) continue;
      const remainingMs = totalDeadline - Date.now();
      if (remainingMs <= 200) {
        throw new Error("3MF 多部件解压总耗时超过 20 秒安全上限，已中止以防阻塞主线程");
      }
      try {
        const part = execFileSync("unzip", ["-p", "--", realPath, entry], {
          maxBuffer: 48 * 1024 * 1024,
          timeout: Math.min(UNZIP_TIMEOUT_MS, remainingMs),
          encoding: "utf8",
        });
        if (part) {
          totalXmlBytes += Buffer.byteLength(part, "utf8");
          if (totalXmlBytes > MAX_MESH_FILE_BYTES) {
            throw new Error("3MF 解压后网格数据超过安全上限（64MB）");
          }
          if (part.includes("<triangle")) xmlParts.push(part);
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes("安全上限")) throw err;
      }
    }
    if (xmlParts.length === 0) {
      throw new Error("3MF 压缩包内未找到可读的 .model 网格文件");
    }
    return { ...parse3mfModelXml(xmlParts.join("\n")), engines: detectLocal3dEngines() };
  }
  throw new Error(`暂不支持的 3D 网格格式：${ext}`);
}
