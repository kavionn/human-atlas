import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';

await MeshoptSimplifier.ready;

const dir = new URL('../public/models/', import.meta.url);
const manifest = JSON.parse(fs.readFileSync(new URL('atlas.json', dir), 'utf8'));
const sourceBuffers = manifest.chunks.map(c => fs.readFileSync(new URL(c.url.split('/').pop(), dir)));

// Remove stale Lite chunks before writing fresh ones.
for (const file of fs.readdirSync(dir)) {
  if (/^body-lite-\d+\.bin(\.gz)?$/.test(file)) {
    fs.unlinkSync(new URL(file, dir));
  }
}

const TARGET_RATIO = 0.2;
const MAX_RELATIVE_ERROR = 0.02;
const MIN_INDICES = 36;
const CHUNK_LIMIT_BYTES = 1_800_000;

const chunks = [];
let segments = [];
let bytes = 0;
let triangles = 0;
let totalVerts = 0;
let maxError = 0;

const flush = () => {
  if (!bytes) return;
  const filename = `body-lite-${chunks.length}.bin`;
  const url = `/models/${filename}`;
  const raw = Buffer.concat(segments);
  const gz = gzipSync(raw, { level: 9 });
  fs.writeFileSync(new URL(filename, dir), raw);
  fs.writeFileSync(new URL(`${filename}.gz`, dir), gz);
  chunks.push({ url, bytes: raw.length, gzip: `${url}.gz`, gzipBytes: gz.length });
  segments = [];
  bytes = 0;
};

const append = typedArray => {
  const padding = (4 - (bytes % 4)) % 4;
  if (padding) {
    segments.push(Buffer.alloc(padding));
    bytes += padding;
  }
  const offset = bytes;
  const buf = Buffer.from(typedArray.buffer, typedArray.byteOffset, typedArray.byteLength);
  segments.push(buf);
  bytes += buf.length;
  return offset;
};

const liteParts = manifest.parts.map(p => {
  const b = sourceBuffers[p.chunk];
  const srcPos = new Float32Array(b.buffer, b.byteOffset + p.positions, p.vertexCount * 3);
  const srcNormal = new Int16Array(b.buffer, b.byteOffset + p.normals, p.vertexCount * 3);
  const srcIndices = new Uint32Array(b.buffer, b.byteOffset + p.indices, p.indexCount);

  // Weld coincident positions so split normal seams do not block simplification.
  const weldedMap = new Map();
  const weldRemap = new Uint32Array(p.vertexCount);
  const wp = [];
  const wn = [];
  for (let i = 0; i < p.vertexCount; i++) {
    const x = srcPos[i * 3];
    const y = srcPos[i * 3 + 1];
    const z = srcPos[i * 3 + 2];
    const key = `${x},${y},${z}`;
    let idx = weldedMap.get(key);
    if (idx === undefined) {
      idx = wp.length / 3;
      weldedMap.set(key, idx);
      wp.push(x, y, z);
      wn.push(0, 0, 0);
    }
    weldRemap[i] = idx;
    wn[idx * 3] += srcNormal[i * 3];
    wn[idx * 3 + 1] += srcNormal[i * 3 + 1];
    wn[idx * 3 + 2] += srcNormal[i * 3 + 2];
  }
  const weldedCount = wp.length / 3;
  const pos = new Float32Array(wp);
  const normal = new Int16Array(weldedCount * 3);
  for (let i = 0; i < weldedCount; i++) {
    const nx = wn[i * 3];
    const ny = wn[i * 3 + 1];
    const nz = wn[i * 3 + 2];
    const len = Math.hypot(nx, ny, nz) || 1;
    normal[i * 3] = Math.round((nx / len) * 32767);
    normal[i * 3 + 1] = Math.round((ny / len) * 32767);
    normal[i * 3 + 2] = Math.round((nz / len) * 32767);
  }
  const indices = new Uint32Array(srcIndices.length);
  for (let i = 0; i < srcIndices.length; i++) {
    indices[i] = weldRemap[srcIndices[i]];
  }

  const target = Math.max(MIN_INDICES, Math.floor((p.indexCount * TARGET_RATIO) / 3) * 3);
  let [simplified, error] = MeshoptSimplifier.simplify(
    indices,
    pos,
    3,
    Math.min(indices.length, target),
    MAX_RELATIVE_ERROR,
  );
  if (simplified.length < 3) {
    simplified = indices;
    error = 0;
  }
  maxError = Math.max(maxError, error);

  const [remap, count] = MeshoptSimplifier.compactMesh(simplified);
  const positions = new Float32Array(count * 3);
  const normals = new Int16Array(count * 3);
  for (let old = 0; old < remap.length; old++) {
    const next = remap[old];
    if (next === 0xffffffff) continue;
    positions.set(pos.subarray(old * 3, old * 3 + 3), next * 3);
    normals.set(normal.subarray(old * 3, old * 3 + 3), next * 3);
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < count; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  if (bytes > CHUNK_LIMIT_BYTES) flush();
  const chunkIndex = chunks.length;
  const positionsOffset = append(positions);
  const normalsOffset = append(normals);
  const indicesOffset = append(simplified);
  triangles += simplified.length / 3;
  totalVerts += count;

  return {
    ...p,
    chunk: chunkIndex,
    positions: positionsOffset,
    normals: normalsOffset,
    indices: indicesOffset,
    vertexCount: count,
    indexCount: simplified.length,
    bounds: [
      [minX, minY, minZ],
      [maxX, maxY, maxZ],
    ],
  };
});

flush();

const liteManifest = {
  ...manifest,
  parts: liteParts,
  chunks,
  triangles,
  sourceTriangles: manifest.sourceTriangles ?? manifest.triangles,
  optimized: {
    method: 'meshoptimizer quadric simplification (lite)',
    maximumRelativeError: MAX_RELATIVE_ERROR,
    targetRatio: TARGET_RATIO,
    preservedMeshes: liteParts.length,
  },
};

fs.writeFileSync(new URL('atlas-lite.json', dir), JSON.stringify(liteManifest));

const rawMB = (chunks.reduce((n, c) => n + c.bytes, 0) / 1048576).toFixed(2);
const gzMB = (chunks.reduce((n, c) => n + c.gzipBytes, 0) / 1048576).toFixed(2);
console.log(
  JSON.stringify({
    parts: liteParts.length,
    triangles,
    vertices: totalVerts,
    chunks: chunks.length,
    rawMB: Number(rawMB),
    gzMB: Number(gzMB),
    maxError: Number(maxError.toFixed(5)),
  }),
);
