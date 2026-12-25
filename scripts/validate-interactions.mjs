import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createExplosionLayout } from '../app/explosion-layout.ts';
import { PointerTap } from '../app/pointer-tap.ts';
import { atlasTools } from '../app/agent-tools.ts';
import { ATLAS_CONFIG, SYSTEMS } from '../app/anatomy.ts';
import { detectRecommendedQuality, getRendererProfile } from '../app/performance.ts';
import {
  SYSTEM_COPY,
  UI_COPY,
  getExplanation,
  getStructureSubtitle,
  searchConcepts,
  translateStructureName,
} from '../app/i18n.ts';

const atlasFiles = [
  { file: 'atlas.json', enQuery: 'femur', idQuery: 'jantung', expectedEnMatch: 'heart' },
  { file: 'atlas-lite.json', enQuery: 'femur', idQuery: 'jantung', expectedEnMatch: 'heart' },
];

const validSystems = new Set(SYSTEMS.map(s => s.id));
assert.equal(validSystems.has('pregnancy'), false, 'pregnancy system should be removed');

for (const { file, enQuery, idQuery, expectedEnMatch } of atlasFiles) {
  const atlas = JSON.parse(await readFile(new URL(`../public/models/${file}`, import.meta.url), 'utf8'));
  for (const p of atlas.parts) {
    assert.ok(validSystems.has(p.system), `${file}: unknown system ${p.system}`);
  }

  const groups = [
    atlas.parts,
    ...[...new Set(atlas.parts.map(p => p.system))].map(system => atlas.parts.filter(p => p.system === system)),
  ];
  for (const group of groups) {
    for (const aspect of [0.46, 1, 1.7]) {
      const layout = createExplosionLayout(group, aspect);
      const cells = [...layout.cells.values()];
      assert.equal(cells.length, group.length);
      for (let i = 0; i < cells.length; i++) {
        const a = cells[i];
        assert.ok(Math.abs(a.x) + a.width / 2 <= layout.width / 2 + 1e-8);
        assert.ok(Math.abs(a.y) + a.height / 2 <= layout.height / 2 + 1e-8);
        for (let j = i + 1; j < cells.length; j++) {
          const b = cells[j];
          assert.ok(
            Math.abs(a.x - b.x) >= (a.width + b.width) / 2 - 1e-8 ||
              Math.abs(a.y - b.y) >= (a.height + b.height) / 2 - 1e-8,
            `${file}: Exploded pieces overlap`,
          );
        }
      }
    }
  }

  let selected = null;
  const [find, inspect] = atlasTools(atlas, c => {
    selected = c;
  });
  const results = find.execute({ query: enQuery });
  assert.ok(results.length > 0, `${file}: expected results for ${enQuery}`);
  inspect.execute({ id: results[0].id });
  const previous = selected;
  assert.throws(() => inspect.execute({ id: 'nonexistent-structure' }));
  assert.equal(selected, previous);
  assert.throws(() => find.execute({ query: ' ' }));

  const idResults = searchConcepts(atlas.concepts, idQuery, 'id');
  assert.ok(
    idResults.some(c => c.name.toLowerCase().includes(expectedEnMatch)),
    `${file}: Indonesian search "${idQuery}" should match "${expectedEnMatch}"`,
  );

  console.log(`${file}: packing at desktop/mobile aspect ratios, system coverage, and bilingual search contracts passed.`);
}

// Verify low-spec / mobile automatic quality detection and renderer profiles.
assert.equal(detectRecommendedQuality({ viewportWidth: 390, hardwareConcurrency: 8, deviceMemory: 8 }), 'lite');
assert.equal(detectRecommendedQuality({ viewportWidth: 1280, coarsePointer: true, hardwareConcurrency: 8, deviceMemory: 8 }), 'lite');
assert.equal(detectRecommendedQuality({ viewportWidth: 1366, hardwareConcurrency: 4, deviceMemory: 8 }), 'lite');
assert.equal(detectRecommendedQuality({ viewportWidth: 1366, hardwareConcurrency: 8, deviceMemory: 4 }), 'lite');
assert.equal(detectRecommendedQuality({ viewportWidth: 1440, hardwareConcurrency: 8, deviceMemory: 16, saveData: true }), 'lite');
assert.equal(detectRecommendedQuality({ viewportWidth: 1440, hardwareConcurrency: 8, deviceMemory: 16, effectiveType: '3g' }), 'lite');
assert.equal(detectRecommendedQuality({ viewportWidth: 1440, coarsePointer: false, hardwareConcurrency: 8, deviceMemory: 16, effectiveType: '4g' }), 'full');

const mobileLite = getRendererProfile('lite', 390, 844, 3);
assert.equal(mobileLite.antialias, false);
assert.equal(mobileLite.pixelRatio, 1);
assert.equal(mobileLite.usePbrEnvironment, false);
assert.equal(mobileLite.chunkConcurrency, 2);

const desktopLite = getRendererProfile('lite', 1366, 768, 2);
assert.equal(desktopLite.antialias, false);
assert.equal(desktopLite.pixelRatio, 1.25);
assert.equal(desktopLite.usePbrEnvironment, false);

const desktopFull = getRendererProfile('full', 1440, 900, 2);
assert.equal(desktopFull.antialias, true);
assert.equal(desktopFull.pixelRatio, 2);
assert.equal(desktopFull.usePbrEnvironment, true);
assert.equal(desktopFull.chunkConcurrency, 3);

// Verify Indonesian glossary, subtitle fallback, explanations, and copy hygiene.
assert.equal(translateStructureName('heart', 'id'), 'Jantung');
assert.equal(translateStructureName('heart', 'en'), 'heart');
assert.equal(translateStructureName('right kidney', 'id'), 'Ginjal Kanan');
assert.equal(getStructureSubtitle('heart', 'id'), 'heart');
assert.equal(getStructureSubtitle('heart', 'en'), null);
assert.equal(getExplanation('heart', 'cardiac', 'id').isSpecific, true);
assert.equal(getExplanation('heart', 'cardiac', 'en').isSpecific, true);
assert.equal(getExplanation('unmapped structure', 'skeletal', 'id').isSpecific, false);
assert.ok(ATLAS_CONFIG.urls.full.endsWith('atlas.json'));
assert.ok(ATLAS_CONFIG.urls.lite.endsWith('atlas-lite.json'));

for (const loc of ['id', 'en']) {
  for (const sys of SYSTEMS) {
    assert.ok(SYSTEM_COPY[loc][sys.id]?.name, `Missing system name for ${loc}.${sys.id}`);
    assert.ok(SYSTEM_COPY[loc][sys.id]?.description, `Missing system description for ${loc}.${sys.id}`);
    assert.ok(!SYSTEM_COPY[loc][sys.id].description.includes('—'), `Em dash found in system description ${loc}.${sys.id}`);
  }
  for (const [key, val] of Object.entries(UI_COPY[loc])) {
    if (typeof val === 'string') {
      assert.ok(!val.includes('—'), `Em dash found in UI_COPY.${loc}.${key}`);
    }
  }
}

const tap = new PointerTap();
tap.down(1, 10, 10, 5);
assert.equal(tap.up(1, 12, 11), true);
tap.down(1, 10, 10, 5);
tap.move(1, 40, 10);
assert.equal(tap.up(1, 10, 10), false);
tap.down(1, 10, 10, 12);
tap.down(2, 20, 20, 12);
assert.equal(tap.up(2, 20, 20), false);
assert.equal(tap.up(1, 10, 10), false);
tap.down(1, 10, 10, 5);
tap.cancel(1);
assert.equal(tap.up(1, 10, 10), false);
tap.down(1, 10, 10, 5);
assert.equal(tap.up(1, 10, 10), true);
assert.equal(createExplosionLayout([]).cells.size, 0);
console.log('Performance detection, localization, bilingual search, tap, drag, multitouch, cancellation, and empty-view checks passed.');
