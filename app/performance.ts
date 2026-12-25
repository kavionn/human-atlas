export type QualityMode = 'lite' | 'full';

export interface DeviceHints {
  viewportWidth?: number;
  coarsePointer?: boolean;
  hardwareConcurrency?: number;
  deviceMemory?: number;
  saveData?: boolean;
  effectiveType?: string;
}

export interface RendererProfile {
  antialias: boolean;
  maxPixelRatio: number;
  pixelRatio: number;
  usePbrEnvironment: boolean;
  chunkConcurrency: number;
  powerPreference: WebGLPowerPreference;
  stageSegments: number;
}

const STORAGE_QUALITY_KEY = 'human-atlas-quality';

export function detectRecommendedQuality(hints: DeviceHints): QualityMode {
  if (hints.saveData) return 'lite';
  if (hints.effectiveType === 'slow-2g' || hints.effectiveType === '2g' || hints.effectiveType === '3g') {
    return 'lite';
  }
  if (hints.coarsePointer) return 'lite';
  if (hints.viewportWidth !== undefined && hints.viewportWidth < 768) return 'lite';
  if (hints.hardwareConcurrency !== undefined && hints.hardwareConcurrency > 0 && hints.hardwareConcurrency <= 4) {
    return 'lite';
  }
  if (hints.deviceMemory !== undefined && hints.deviceMemory > 0 && hints.deviceMemory <= 4) {
    return 'lite';
  }
  return 'full';
}

export function getInitialQuality(): QualityMode {
  if (typeof window === 'undefined') return 'full';

  const param = new URLSearchParams(window.location.search).get('quality');
  if (param === 'lite' || param === 'full') return param;

  try {
    const saved = window.localStorage.getItem(STORAGE_QUALITY_KEY);
    if (saved === 'lite' || saved === 'full') return saved;
  } catch {
    // Ignore storage restriction in private browsing.
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };

  return detectRecommendedQuality({
    viewportWidth: window.innerWidth,
    coarsePointer: typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)').matches : false,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
  });
}

export function saveQuality(quality: QualityMode) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_QUALITY_KEY, quality);
  } catch {
    // Ignore storage restriction.
  }
}

export function getRendererProfile(quality: QualityMode, width: number, height: number, dpr: number): RendererProfile {
  const compact = width < 768 || height < 600;
  if (quality === 'lite') {
    const maxPixelRatio = compact ? 1 : 1.25;
    return {
      antialias: false,
      maxPixelRatio,
      pixelRatio: Math.min(Math.max(1, dpr), maxPixelRatio),
      usePbrEnvironment: false,
      chunkConcurrency: 2,
      powerPreference: 'default',
      stageSegments: 48,
    };
  }

  const maxPixelRatio = compact ? 1.5 : 2;
  return {
    antialias: true,
    maxPixelRatio,
    pixelRatio: Math.min(Math.max(1, dpr), maxPixelRatio),
    usePbrEnvironment: true,
    chunkConcurrency: 3,
    powerPreference: 'high-performance',
    stageSegments: 96,
  };
}
