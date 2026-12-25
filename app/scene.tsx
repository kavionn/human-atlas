import { useEffect, useRef } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createExplosionLayout } from './explosion-layout';
import { decodeModelResponse } from './model-download';
import { PointerTap } from './pointer-tap';
import { SYSTEMS, type Atlas, type Locale, type SceneState } from './anatomy';
import { getRendererProfile, type QualityMode } from './performance';
import { UI_COPY, translateStructureName } from './i18n';

interface Props {
  atlas: Atlas;
  locale: Locale;
  quality: QualityMode;
  state: SceneState;
  onSelect: (id: string) => void;
  onInteract?: () => boolean | void;
  onProgress: (n: number) => void;
  onError: (s: string) => void;
}

export default function AnatomyScene({ atlas, locale, quality, state, onSelect, onInteract, onProgress, onError }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(state);
  const select = useRef(onSelect);
  const interact = useRef(onInteract);
  const localeRef = useRef(locale);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  latest.current = state;
  select.current = onSelect;
  interact.current = onInteract;
  localeRef.current = locale;

  useEffect(() => {
    if (canvasRef.current) {
      canvasRef.current.setAttribute('aria-label', UI_COPY[locale].sceneAriaLabel);
    }
  }, [locale]);

  useEffect(() => {
    const el = host.current!;
    let disposed = false;
    let frame = 0;
    let dirty = true;
    let ready = false;
    let lastView = '';
    let lastReset = -1;
    let lastIsolate = '';
    let layoutKey = '';
    let amount = 0;
    let lastState: SceneState | null = null;
    const abort = new AbortController();

    const initialProfile = getRendererProfile(
      quality,
      el.clientWidth || innerWidth,
      el.clientHeight || innerHeight,
      devicePixelRatio,
    );

    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        antialias: initialProfile.antialias,
        alpha: false,
        powerPreference: initialProfile.powerPreference,
      });
    } catch {
      onError(UI_COPY[localeRef.current].webglError);
      return;
    }

    renderer.setPixelRatio(initialProfile.pixelRatio);
    renderer.setClearColor('#f2f3f3');
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialProfile.usePbrEnvironment ? 1.12 : 1.06;
    el.appendChild(renderer.domElement);
    canvasRef.current = renderer.domElement;
    renderer.domElement.setAttribute('aria-label', UI_COPY[localeRef.current].sceneAriaLabel);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(34, 1, 0.005, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    camera.position.set(1.4, 1.05, 3.6);
    controls.target.set(0, 0.85, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.085;
    controls.minDistance = 0.07;
    controls.maxDistance = 40;
    controls.maxPolarAngle = Math.PI * 0.96;
    controls.addEventListener('change', () => {
      dirty = true;
    });

    let env: T.WebGLRenderTarget | null = null;
    if (initialProfile.usePbrEnvironment) {
      const pmrem = new T.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      env = pmrem.fromScene(room, 0.04);
      scene.environment = env.texture;
      room.dispose();
      pmrem.dispose();

      scene.add(new T.HemisphereLight(0xffffff, 0xa7acb2, 1.05));
      const key = new T.DirectionalLight(0xfffaf4, 2.3);
      key.position.set(-2, 4, 3);
      scene.add(key);
      const rim = new T.DirectionalLight(0xe9f0ff, 1.8);
      rim.position.set(2, 2, -3);
      scene.add(rim);
    } else {
      // Lite mode skips PMREM environment lighting to reduce mobile GPU shader cost.
      scene.add(new T.HemisphereLight(0xffffff, 0xb7bec6, 1.42));
      const key = new T.DirectionalLight(0xfffaf4, 1.9);
      key.position.set(-2, 4, 3);
      scene.add(key);
      const rim = new T.DirectionalLight(0xe9f0ff, 1.35);
      rim.position.set(2, 2, -3);
      scene.add(rim);
      const fill = new T.DirectionalLight(0xf6f8fa, 0.5);
      fill.position.set(1, -1.5, 2.5);
      scene.add(fill);
    }

    const segs = initialProfile.stageSegments;
    const ground = new T.Mesh(
      new T.CircleGeometry(30, segs),
      initialProfile.usePbrEnvironment
        ? new T.MeshStandardMaterial({ color: 0xd5d9dc, roughness: 1 })
        : new T.MeshLambertMaterial({ color: 0xd5d9dc }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.019;
    scene.add(ground);

    const platform = new T.Mesh(
      new T.CylinderGeometry(0.68, 0.7, 0.028, segs),
      initialProfile.usePbrEnvironment
        ? new T.MeshStandardMaterial({ color: 0xeeeeec, metalness: 0.12, roughness: 0.67 })
        : new T.MeshPhongMaterial({ color: 0xeeeeec, shininess: 14, specular: 0x22262a }),
    );
    platform.position.y = -0.016;
    scene.add(platform);

    const ring = new T.Mesh(
      new T.RingGeometry(0.63, 0.632, segs),
      new T.MeshBasicMaterial({ color: 0x8c969f, transparent: true, opacity: 0.4, side: T.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.001;
    scene.add(ring);

    const innerRing = new T.Mesh(
      new T.RingGeometry(0.55, 0.551, segs),
      new T.MeshBasicMaterial({ color: 0xa4aeb8, transparent: true, opacity: 0.16, side: T.DoubleSide }),
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.001;
    scene.add(innerRing);

    const width = T.MathUtils.ceilPowerOfTwo(Math.max(1, atlas.parts.length));
    const data = new Float32Array(width * 4);
    const partTexture = new T.DataTexture(data, width, 1, T.RGBAFormat, T.FloatType);
    partTexture.needsUpdate = true;

    const selectedData = new Uint8Array(width * 4);
    const selectionTexture = new T.DataTexture(selectedData, width, 1);
    selectionTexture.needsUpdate = true;

    const materials: T.Material[] = [];
    const geometries: T.BufferGeometry[] = [];
    const pickers: (T.Mesh | undefined)[] = [];
    const systemMeshes = new Map<string, T.Mesh[]>();

    const systemIndexMap = new Map(SYSTEMS.map((s, idx) => [s.id, idx]));
    const partSysIdx = new Uint8Array(atlas.parts.length);
    const sysSin = new Float32Array(SYSTEMS.length);
    const sysCos = new Float32Array(SYSTEMS.length);
    for (let i = 0; i < SYSTEMS.length; i++) {
      const angle = (i / SYSTEMS.length) * Math.PI * 2;
      sysSin[i] = Math.sin(angle) * 0.48;
      sysCos[i] = Math.cos(angle) * 0.48;
    }
    const activeSystemFlags = new Uint8Array(SYSTEMS.length);

    const centers = atlas.parts.map((p, i) => {
      partSysIdx[i] = systemIndexMap.get(p.system) ?? 0;
      return new T.Vector3().fromArray(p.bounds[0]).add(new T.Vector3().fromArray(p.bounds[1])).multiplyScalar(0.5);
    });
    const offsets: T.Vector3[] = [];
    const bounds = atlas.parts.map(
      p => new T.Box3(new T.Vector3().fromArray(p.bounds[0]), new T.Vector3().fromArray(p.bounds[1])),
    );
    let packingWidth = 1;
    let packingHeight = 1;

    const markerPositions = new Float32Array(atlas.parts.length * 3);
    const markerGeometry = new T.BufferGeometry();
    markerGeometry.setAttribute('position', new T.BufferAttribute(markerPositions, 3));
    const markerMaterial = new T.PointsMaterial({
      color: 0x64748b,
      size: 5,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.72,
      depthTest: false,
    });
    markerMaterial.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif (distance(gl_PointCoord, vec2(0.5)) > 0.5) discard;',
      );
    };
    const markers = new T.Points(markerGeometry, markerMaterial);
    markers.frustumCulled = false;
    markers.renderOrder = 10;
    markers.visible = false;
    scene.add(markers);

    const hover = document.createElement('div');
    hover.className = 'part-hover';
    hover.setAttribute('role', 'tooltip');
    hover.hidden = true;
    el.appendChild(hover);

    type Target = { index: number; x: number; y: number; left: number; right: number; top: number; bottom: number };
    let targets: Target[] = [];
    const projected = new T.Vector3();

    const findTarget = (x: number, y: number, radius: number) => {
      let best = -1;
      let score = Infinity;
      for (const t of targets) {
        const dx = Math.max(t.left - x, 0, x - t.right);
        const dy = Math.max(t.top - y, 0, y - t.bottom);
        const distance = Math.hypot(dx, dy);
        if (distance > radius) continue;
        const candidate = distance + Math.hypot(t.x - x, t.y - y) * 0.025;
        if (candidate < score) {
          score = candidate;
          best = t.index;
        }
      }
      return best;
    };

    const materialFor = (system: string) => {
      const color = SYSTEMS.find(s => s.id === system)?.color ?? '#aebbb8';
      const isSurface = system === 'integumentary';
      const m = initialProfile.usePbrEnvironment
        ? new T.MeshStandardMaterial({
            color,
            metalness: 0.08,
            roughness: 0.53,
            side: T.DoubleSide,
            transparent: isSurface,
            opacity: isSurface ? 0.1 : 1,
            depthWrite: !isSurface,
          })
        : new T.MeshPhongMaterial({
            color,
            shininess: 18,
            specular: 0x20262c,
            side: T.DoubleSide,
            transparent: isSurface,
            opacity: isSurface ? 0.1 : 1,
            depthWrite: !isSurface,
          });

      m.onBeforeCompile = shader => {
        shader.uniforms.partState = { value: partTexture };
        shader.uniforms.selectionState = { value: selectionTexture };
        shader.uniforms.stateWidth = { value: width };
        shader.vertexShader =
          'attribute float partIndex; uniform sampler2D partState; uniform sampler2D selectionState; uniform float stateWidth; varying float partSelected;\n' +
          shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvec2 stateUv = vec2((partIndex + 0.5) / stateWidth, 0.5); vec4 state = texture2D(partState, stateUv); transformed += state.xyz; float partVisible = state.w; partSelected = texture2D(selectionState, stateUv).r;',
        );
        // Cull hidden parts in clip space before rasterization to preserve hardware Early-Z.
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nif (partVisible < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }',
        );
        shader.fragmentShader = 'varying float partSelected;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.85, 0.78), partSelected * 0.75);',
        );
      };
      materials.push(m);
      return m;
    };

    const mats = new Map(SYSTEMS.map(s => [s.id, materialFor(s.id)]));
    let loaded = 0;

    const loadChunk = async (ci: number) => {
      const chunk = atlas.chunks[ci];
      const compressed = !!chunk.gzip && typeof DecompressionStream !== 'undefined';
      const response = await fetch(compressed ? chunk.gzip! : chunk.url, { signal: abort.signal });
      const buffer = await decodeModelResponse(response, chunk.bytes, compressed);
      if (disposed) return;

      const groups = new Map<string, T.BufferGeometry[]>();
      atlas.parts.forEach((p, i) => {
        if (p.chunk !== ci) return;
        const posAttr = new T.BufferAttribute(new Float32Array(buffer, p.positions, p.vertexCount * 3), 3);
        const normAttr = new T.BufferAttribute(new Int16Array(buffer, p.normals, p.vertexCount * 3), 3, true);
        const idxAttr = new T.BufferAttribute(new Uint32Array(buffer, p.indices, p.indexCount), 1);

        // Raycast pickers only need positions and indices, saving normal and partIndex RAM.
        const pickGeo = new T.BufferGeometry();
        pickGeo.setAttribute('position', posAttr);
        pickGeo.setIndex(idxAttr);
        pickGeo.boundingBox = bounds[i].clone();
        pickGeo.computeBoundingSphere();
        const pick = new T.Mesh(pickGeo);
        pick.matrixAutoUpdate = false;
        pickers[i] = pick;
        geometries.push(pickGeo);

        const mergeGeo = new T.BufferGeometry();
        mergeGeo.setAttribute('position', posAttr);
        mergeGeo.setAttribute('normal', normAttr);
        mergeGeo.setAttribute('partIndex', new T.BufferAttribute(new Float32Array(p.vertexCount).fill(i), 1));
        mergeGeo.setIndex(idxAttr);

        const list = groups.get(p.system) ?? [];
        list.push(mergeGeo);
        groups.set(p.system, list);
      });

      groups.forEach((gs, system) => {
        const geometry = mergeGeometries(gs, false);
        for (const temp of gs) temp.dispose();
        if (!geometry) throw new Error('Could not assemble anatomy geometry.');
        geometries.push(geometry);
        const mesh = new T.Mesh(geometry, mats.get(system as never) ?? materialFor(system));
        mesh.frustumCulled = false;
        const list = systemMeshes.get(system) ?? [];
        list.push(mesh);
        systemMeshes.set(system, list);
        scene.add(mesh);
      });

      lastState = null;
      loaded++;
      onProgress(Math.round((loaded / atlas.chunks.length) * 100));
      dirty = true;

      // Yield a frame so mobile browsers can paint progress smoothly between chunks.
      if (!disposed) {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      }
    };

    (async () => {
      try {
        let cursor = 0;
        await Promise.all(
          Array.from({ length: initialProfile.chunkConcurrency }, async () => {
            while (cursor < atlas.chunks.length) {
              const i = cursor++;
              await loadChunk(i);
            }
          }),
        );
        if (!disposed) {
          ready = true;
          dirty = true;
        }
      } catch (e) {
        if (!disposed && !(e instanceof DOMException && e.name === 'AbortError')) {
          onError(UI_COPY[localeRef.current].fileLoadError);
        }
      }
    })();

    const fit = (view: string, extent = 0) => {
      const mobile = el.clientWidth < 768;
      const landscape = el.clientWidth > el.clientHeight && el.clientHeight <= 600;
      const reservedHeight = landscape ? 168 : mobile ? 205 : 270;
      const normalDistance = mobile || landscape
        ? Math.max(
            landscape ? 3.85 : 3.9,
            (1.88 * el.clientHeight) / Math.max(170, el.clientHeight - reservedHeight) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2))),
          )
        : 4;
      const reservedWidth = mobile ? 24 : landscape ? 48 : 340;
      const availableAspect = Math.max(0.35, (el.clientWidth - reservedWidth) / Math.max(160, el.clientHeight - reservedHeight));
      const atlasDistance =
        (Math.max(packingHeight, packingWidth / availableAspect) / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))) *
        (el.clientHeight / Math.max(160, el.clientHeight - reservedHeight)) *
        1.08;
      const distance = T.MathUtils.lerp(normalDistance, Math.max(0.2, atlasDistance), extent);
      if (extent > 0.8) view = 'front';
      const direction =
        view === 'front'
          ? new T.Vector3(0, 0.02, 1)
          : view === 'back'
            ? new T.Vector3(0, 0.02, -1)
            : view === 'side'
              ? new T.Vector3(1, 0.02, 0)
              : new T.Vector3(0.35, 0.06, 1).normalize();
      controls.target.set(
        extent > 0.1 && el.clientWidth > 767 && !landscape ? -packingWidth * 0.12 : 0,
        extent > 0.1 ? 0.85 : landscape ? 0.62 : mobile ? 0.84 : 0.68,
        0,
      );
      camera.position.copy(controls.target).addScaledVector(direction, distance);
      controls.update();
      dirty = true;
    };

    const resize = () => {
      layoutKey = '';
      lastState = null;
      const profile = getRendererProfile(quality, el.clientWidth, el.clientHeight, devicePixelRatio);
      renderer.setPixelRatio(profile.pixelRatio);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
      fit(latest.current.view, amount);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const raycaster = new T.Raycaster();
    const pointer = new T.Vector2();
    const tap = new PointerTap();
    const worldBox = new T.Box3();
    const hitPoint = new T.Vector3();
    const translateVec = new T.Vector3();

    const down = (e: PointerEvent) => {
      hover.hidden = true;
      // Consume taps that dismiss an open drawer or search panel so they do not select behind it.
      if (interact.current?.()) return;
      tap.down(e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch' ? 12 : 5);
    };

    const move = (e: PointerEvent) => {
      tap.move(e.pointerId, e.clientX, e.clientY);
      if (e.buttons || amount < 0.5 || e.pointerType === 'touch') {
        hover.hidden = true;
        return;
      }
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const index = findTarget(x, y, 12);
      hover.hidden = index < 0;
      renderer.domElement.style.cursor = index < 0 ? 'grab' : 'pointer';
      if (index >= 0) {
        hover.textContent = translateStructureName(atlas.parts[index].name, localeRef.current);
        hover.style.left = `${Math.max(8, Math.min(x + 14, el.clientWidth - 260))}px`;
        hover.style.top = `${Math.max(8, Math.min(y + 18, el.clientHeight - 55))}px`;
      }
    };

    const cancel = (e: PointerEvent) => tap.cancel(e.pointerId);

    const up = (e: PointerEvent) => {
      const validTap = tap.up(e.pointerId, e.clientX, e.clientY);
      if (!validTap || !ready) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      let nearest = Infinity;
      let found = -1;
      const hasSolid = atlas.parts.some((p, i) => p.system !== 'integumentary' && data[i * 4 + 3] > 0.5);
      for (let i = 0; i < pickers.length; i++) {
        const mesh = pickers[i];
        const off = i * 4;
        if (!mesh || data[off + 3] < 0.5 || (hasSolid && atlas.parts[i].system === 'integumentary')) continue;
        translateVec.set(data[off], data[off + 1], data[off + 2]);
        worldBox.copy(bounds[i]).translate(translateVec);
        if (!raycaster.ray.intersectBox(worldBox, hitPoint)) continue;
        mesh.position.copy(translateVec);
        mesh.updateMatrix();
        mesh.updateMatrixWorld(true);
        const hits = raycaster.intersectObject(mesh, false);
        if (hits[0] && hits[0].distance < nearest) {
          nearest = hits[0].distance;
          found = i;
        }
      }
      if (found < 0 && amount > 0.45) {
        found = findTarget(e.clientX - rect.left, e.clientY - rect.top, e.pointerType === 'touch' ? 24 : 16);
      }
      if (found >= 0) {
        hover.hidden = true;
        select.current(atlas.parts[found].id);
      }
    };

    renderer.domElement.addEventListener('pointerdown', down);
    renderer.domElement.addEventListener('pointermove', move);
    renderer.domElement.addEventListener('pointerup', up);
    renderer.domElement.addEventListener('pointercancel', cancel);

    const clock = new T.Clock();
    let lastExtent = -1;

    const animate = () => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = latest.current;
      const changed = lastState?.visible !== s.visible || lastState?.selected !== s.selected || lastState?.isolate !== s.isolate;
      const moving = Math.abs(amount - s.explode) > 0.0001;
      if (moving) {
        amount = T.MathUtils.damp(amount, s.explode, 8, dt);
        dirty = true;
      }

      if (changed || moving || lastExtent < 0) {
        const visible = new Set(s.visible);
        const selection = new Set(s.selected);
        const visibleParts = atlas.parts.filter(p => (s.isolate ? selection.has(p.id) : visible.has(p.system) || selection.has(p.id)));
        const nextLayoutKey = visibleParts.map(p => p.id).join(',') + ':' + camera.aspect.toFixed(3);
        if (nextLayoutKey !== layoutKey) {
          const layout = createExplosionLayout(visibleParts, camera.aspect);
          packingWidth = layout.width;
          packingHeight = layout.height;
          for (let i = 0; i < atlas.parts.length; i++) {
            const cell = layout.cells.get(atlas.parts[i].id);
            offsets[i] = cell ? new T.Vector3(cell.x, cell.y + 0.85, 0) : centers[i].clone();
          }
          layoutKey = nextLayoutKey;
          if (amount > 0.05 && !s.isolate) fit(s.view, Math.max(0, (amount - 0.3) / 0.7));
        }

        activeSystemFlags.fill(0);
        const lowPhase = amount <= 0.45;
        const phaseT = lowPhase ? amount / 0.45 : (amount - 0.45) / 0.55;

        for (let i = 0; i < atlas.parts.length; i++) {
          const p = atlas.parts[i];
          const c = centers[i];
          const destination = offsets[i];
          const sysIdx = partSysIdx[i];
          const sx = sysSin[sysIdx];
          const sz = sysCos[sysIdx];

          let dx: number;
          let dy: number;
          let dz: number;
          if (lowPhase) {
            dx = sx * phaseT;
            dy = (c.y - 0.85) * phaseT * 0.28;
            dz = sz * phaseT;
          } else {
            dx = sx + (destination.x - c.x - sx) * phaseT;
            const midY = (c.y - 0.85) * 0.28;
            dy = midY + (destination.y - c.y - midY) * phaseT;
            dz = sz + (-c.z - sz) * phaseT;
          }

          const selected = selection.has(p.id);
          const isVisible = s.isolate ? selected : visible.has(p.system) || selected;
          if (isVisible) activeSystemFlags[sysIdx] = 1;

          const off = i * 4;
          data[off] = dx;
          data[off + 1] = dy;
          data[off + 2] = dz;
          data[off + 3] = isVisible ? 1 : 0;
          selectedData[off] = selected ? 255 : 0;

          const moff = i * 3;
          if (isVisible) {
            markerPositions[moff] = c.x + dx;
            markerPositions[moff + 1] = c.y + dy;
            markerPositions[moff + 2] = c.z + dz;
          } else {
            markerPositions[moff] = 10000;
            markerPositions[moff + 1] = 10000;
            markerPositions[moff + 2] = 10000;
          }
        }

        // Skip entire system draw calls on the CPU when no part in that system is visible.
        for (let si = 0; si < SYSTEMS.length; si++) {
          const meshes = systemMeshes.get(SYSTEMS[si].id);
          if (!meshes) continue;
          const show = activeSystemFlags[si] === 1;
          for (let mi = 0; mi < meshes.length; mi++) {
            meshes[mi].visible = show;
          }
        }

        partTexture.needsUpdate = true;
        selectionTexture.needsUpdate = true;
        markerGeometry.attributes.position.needsUpdate = true;
        lastState = s;
        lastExtent = amount;
        dirty = true;
      }

      if (s.view !== lastView || s.reset !== lastReset) {
        fit(s.view, amount);
        lastView = s.view;
        lastReset = s.reset;
      }
      if (moving && !s.isolate) fit(amount > 0.5 ? 'front' : s.view, Math.max(0, (amount - 0.3) / 0.7));

      const isolateKey = s.isolate ? s.selected.join(',') + ':' + s.reset + ':' + s.inspectorOpen + ':' + camera.aspect : '';
      if (isolateKey !== lastIsolate || (s.isolate && moving)) {
        if (s.isolate) {
          const box = new T.Box3();
          atlas.parts.forEach((p, i) => {
            if (s.selected.includes(p.id)) {
              translateVec.set(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
              box.union(worldBox.copy(bounds[i]).translate(translateVec));
            }
          });
          if (!box.isEmpty()) {
            const center = box.getCenter(new T.Vector3());
            const size = box.getSize(new T.Vector3());
            const w = el.clientWidth;
            const h = el.clientHeight;
            const mobile = w < 768;
            const landscape = w > h && h <= 600;
            let left = 20;
            let right = w - 20;
            let top = mobile ? 104 : 110;
            let bottom = mobile ? h - 104 : h - 170;
            if (s.inspectorOpen) {
              if (landscape) {
                right = w - 320;
                top = 64;
                bottom = h - 24;
              } else if (mobile) {
                const sheet = document.querySelector('.detail-sheet')?.getBoundingClientRect();
                const header = document.querySelector('.identity')?.getBoundingClientRect();
                top = (header?.bottom ?? 72) + 12;
                bottom = (sheet?.top ?? h * 0.56) - 12;
              } else {
                right = w - 370;
                left = w > 1100 ? 285 : 25;
              }
            }
            const availableWidth = Math.max(150, right - left);
            const availableHeight = Math.max(40, bottom - top);
            camera.setViewOffset(w, h, w / 2 - (left + right) / 2, h / 2 - (top + bottom) / 2, w, h);
            const distance = Math.max(
              0.07,
              (Math.max((size.y * h) / availableHeight, ((size.x * w) / availableWidth) / camera.aspect, size.z) /
                (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))) *
                1.35,
            );
            controls.maxDistance = Math.max(40, distance * 2);
            controls.target.copy(center);
            camera.position.copy(center).add(new T.Vector3(0.2, 0.1, 1).normalize().multiplyScalar(distance));
            controls.update();
            dirty = true;
          }
        } else if (lastIsolate) {
          camera.clearViewOffset();
          fit(s.view, amount);
        }
        lastIsolate = isolateKey;
      }

      controls.enableRotate = amount < 0.8;
      controls.mouseButtons.LEFT = amount < 0.8 ? T.MOUSE.ROTATE : T.MOUSE.PAN;
      controls.touches.ONE = amount < 0.8 ? T.TOUCH.ROTATE : T.TOUCH.PAN;
      ground.visible = platform.visible = ring.visible = innerRing.visible = amount < 0.5 && !s.isolate;
      markers.visible = amount > 0.75;
      controls.autoRotate = s.rotate && !s.isolate && amount < 0.4;
      controls.autoRotateSpeed = 0.65;
      controls.update();
      if (controls.autoRotate) dirty = true;

      if (dirty) {
        renderer.render(scene, camera);
        targets = [];
        // Skip 8-corner bounding projections while the explode slider is still animating.
        if (amount > 0.45 && !moving) {
          const hasSolid = atlas.parts.some((p, i) => p.system !== 'integumentary' && data[i * 4 + 3] > 0.5);
          const halfW = el.clientWidth / 2;
          const halfH = el.clientHeight / 2;
          for (let i = 0; i < atlas.parts.length; i++) {
            const p = atlas.parts[i];
            const off = i * 4;
            if (data[off + 3] < 0.5 || (hasSolid && p.system === 'integumentary')) continue;
            const ox = data[off];
            const oy = data[off + 1];
            const oz = data[off + 2];
            let left = Infinity;
            let right = -Infinity;
            let top = Infinity;
            let bottom = -Infinity;
            for (let corner = 0; corner < 8; corner++) {
              projected
                .set(
                  p.bounds[corner & 1 ? 1 : 0][0] + ox,
                  p.bounds[corner & 2 ? 1 : 0][1] + oy,
                  p.bounds[corner & 4 ? 1 : 0][2] + oz,
                )
                .project(camera);
              const x = (projected.x + 1) * halfW;
              const y = (1 - projected.y) * halfH;
              if (x < left) left = x;
              if (x > right) right = x;
              if (y < top) top = y;
              if (y > bottom) bottom = y;
            }
            projected.set(centers[i].x + ox, centers[i].y + oy, centers[i].z + oz).project(camera);
            if (projected.z < -1 || projected.z > 1) continue;
            targets.push({
              index: i,
              x: (projected.x + 1) * halfW,
              y: (1 - projected.y) * halfH,
              left,
              right,
              top,
              bottom,
            });
          }
        }
        dirty = false;
      }
    };
    animate();

    const contextLost = (e: Event) => {
      e.preventDefault();
      onError(UI_COPY[localeRef.current].contextLostError);
    };
    renderer.domElement.addEventListener('webglcontextlost', contextLost);

    return () => {
      disposed = true;
      canvasRef.current = null;
      abort.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      geometries.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      scene.traverse(o => {
        if (o instanceof T.Mesh && !geometries.includes(o.geometry)) {
          o.geometry.dispose();
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          ms.forEach(m => m.dispose());
        }
      });
      env?.dispose();
      partTexture.dispose();
      selectionTexture.dispose();
      markerGeometry.dispose();
      markerMaterial.dispose();
      hover.remove();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [atlas, quality]);

  return <div className="scene" ref={host} />;
}
