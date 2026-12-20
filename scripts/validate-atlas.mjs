import fs from 'node:fs';
import assert from 'node:assert/strict';

const EXPECTED = {
  'atlas.json': { parts: 2234, concepts: 3432 },
  'atlas-female.json': { parts: 888, concepts: 1073 },
};

const targets = process.argv.slice(2).length > 0 ? process.argv.slice(2) : Object.keys(EXPECTED);
const base = new URL('../public/models/', import.meta.url);

for (const filename of targets) {
  const atlas = JSON.parse(fs.readFileSync(new URL(filename, base), 'utf8'));
  const exp = EXPECTED[filename];
  if (exp) {
    assert.equal(atlas.parts.length, exp.parts, `${filename}: unexpected parts count`);
    assert.equal(atlas.concepts.length, exp.concepts, `${filename}: unexpected concepts count`);
  }
  const ids = new Set(atlas.parts.map(p => p.id));
  assert.equal(ids.size, atlas.parts.length, `${filename}: duplicate part IDs`);
  const files = atlas.chunks.map(c => {
    const b = fs.readFileSync(new URL(c.url.split('/').pop(), base));
    assert.equal(b.length, c.bytes, `${filename}: chunk byte mismatch for ${c.url}`);
    if (c.gzip) {
      const gz = fs.readFileSync(new URL(c.gzip.split('/').pop(), base));
      assert.equal(gz.length, c.gzipBytes, `${filename}: gzip byte mismatch for ${c.gzip}`);
    }
    return b;
  });
  let tris = 0;
  for (const p of atlas.parts) {
    assert.ok(p.name.trim() && p.name !== '-' && !p.name.includes('Bounds('));
    assert.ok(p.conceptId !== '-');
    assert.ok(p.system);
    const b = files[p.chunk];
    assert.ok(p.indices + p.indexCount * 4 <= b.length);
    const pos = new Float32Array(b.buffer, b.byteOffset + p.positions, p.vertexCount * 3);
    const indices = new Uint32Array(b.buffer, b.byteOffset + p.indices, p.indexCount);
    assert.ok(indices.length >= 3);
    for (const i of indices) assert.ok(i < p.vertexCount, `${p.id}: invalid vertex`);
    for (const value of pos) assert.ok(Number.isFinite(value));
    tris += p.indexCount / 3;
  }
  for (const c of atlas.concepts) {
    assert.ok(c.elements.length);
    for (const id of c.elements) assert.ok(ids.has(id), `${c.id}: missing ${id}`);
  }
  assert.equal(tris, atlas.triangles, `${filename}: triangle count mismatch`);
  console.log(`${filename}: verified ${ids.size} meshes, ${atlas.concepts.length} concepts, ${tris.toLocaleString()} triangles, and every binary/gzip buffer.`);
}
