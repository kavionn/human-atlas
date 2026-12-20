import { flushSync } from 'react-dom';
import { registerAtlasTools } from './agent-tools';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowUpRight, ChevronRight, Focus, Globe, Info, Layers3, Pause, RotateCcw, RotateCw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Combobox, ComboboxInput, ComboboxContent, ComboboxList, ComboboxItem, ComboboxEmpty } from '@/components/ui/combobox';
import AnatomyScene from './scene';
import {
  ATLAS_MODELS,
  DEFAULT_VISIBLE,
  SYSTEMS,
  type Atlas,
  type AtlasId,
  type Concept,
  type Locale,
  type SceneState,
  type SystemId,
  type View,
} from './anatomy';
import {
  SYSTEM_COPY,
  UI_COPY,
  formatNumber,
  getExplanation,
  getInitialLocale,
  getInitialModel,
  getStructureSubtitle,
  saveLocale,
  saveModel,
  searchConcepts,
  translateStructureName,
} from './i18n';

const initial: SceneState = {
  explode: 0,
  visible: DEFAULT_VISIBLE,
  selected: [],
  isolate: false,
  view: 'three-quarter',
  rotate: false,
  reset: 0,
};

const ORGAN_PRESET: SystemId[] = ['cardiac', 'respiratory', 'digestive', 'urinary', 'endocrine', 'reproductive'];

export default function Home() {
  const detailTitle = useRef<HTMLHeadingElement>(null);
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [modelId, setModelId] = useState<AtlasId>(getInitialModel);
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [state, setState] = useState(initial);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<'layers' | 'search' | null>(null);
  const [details, setDetails] = useState(false);
  const [about, setAbout] = useState(false);
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<Concept | null>(null);

  const copy = UI_COPY[locale];
  const systemText = SYSTEM_COPY[locale];
  const modelConfig = ATLAS_MODELS[modelId];
  const modelLabel = modelId === 'male' ? copy.modelMale : copy.modelFemale;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = copy.documentTitle;
    saveLocale(locale);
  }, [locale, copy.documentTitle]);

  useEffect(() => {
    saveModel(modelId);
  }, [modelId]);

  useEffect(() => {
    const abort = new AbortController();
    setProgress(0);
    setError('');
    setAtlas(null);
    setChosen(null);
    setDetails(false);
    setQuery('');
    setState({ ...initial, visible: DEFAULT_VISIBLE });

    fetch(modelConfig.url, { signal: abort.signal })
      .then(r => {
        if (!r.ok) throw new Error(UI_COPY[locale].catalogueLoadError);
        return r.json();
      })
      .then(data => setAtlas(data as Atlas))
      .catch(e => {
        if (e.name !== 'AbortError') setError(e instanceof Error ? e.message : UI_COPY[locale].catalogueLoadError);
      });

    return () => abort.abort();
  }, [modelConfig.url]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setPanel('search');
        setDetails(false);
      } else if (e.key === 'Escape' && panel) {
        setPanel(null);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [panel]);

  const parts = useMemo(() => new Map(atlas?.parts.map(p => [p.id, p])), [atlas]);
  const counts = useMemo(
    () => Object.fromEntries(SYSTEMS.map(s => [s.id, atlas?.parts.filter(p => p.system === s.id).length ?? 0])),
    [atlas],
  );
  const activeSystems = SYSTEMS.filter(s => counts[s.id] > 0);
  const organSystemsInAtlas = ORGAN_PRESET.filter(id => counts[id] > 0);

  const selectedParts = state.selected.map(id => parts.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
  const selected = selectedParts[0];
  const system = SYSTEMS.find(s => s.id === selected?.system);
  const visibleCount =
    atlas?.parts.filter(p => (state.isolate ? state.selected.includes(p.id) : state.visible.includes(p.system) || state.selected.includes(p.id))).length ?? 0;

  const results = useMemo(() => {
    if (!atlas) return [];
    const term = query.trim();
    if (!term) {
      return modelConfig.featuredConcepts
        .map(name => atlas.concepts.find(c => c.name.toLowerCase() === name))
        .filter((x): x is Concept => !!x);
    }
    return searchConcepts(atlas.concepts, term, locale);
  }, [atlas, query, locale, modelConfig.featuredConcepts]);

  const choose = (c: Concept) => {
    setChosen(c);
    setState(s => ({ ...s, selected: c.elements, isolate: false, rotate: false }));
    setDetails(true);
    setPanel(null);
  };

  useEffect(() => {
    if (!atlas) return;
    return registerAtlasTools(atlas, c => flushSync(() => choose(c)));
  }, [atlas]);

  const choosePart = (id: string) => {
    const p = parts.get(id);
    if (!p) return;
    setChosen({ id: p.conceptId, name: p.name, elements: [id] });
    setState(s => ({ ...s, selected: [id], isolate: false, rotate: false }));
    setDetails(true);
    setPanel(null);
  };

  const toggle = (id: SystemId) => {
    setDetails(false);
    setState(s => ({
      ...s,
      selected: [],
      isolate: false,
      visible: s.visible.includes(id) ? s.visible.filter(x => x !== id) : [...s.visible, id],
    }));
  };

  const reset = () => {
    setState(s => ({ ...initial, visible: DEFAULT_VISIBLE, reset: s.reset + 1 }));
    setChosen(null);
    setDetails(false);
    setPanel(null);
  };

  const openPanel = (next: 'layers' | 'search') => {
    setDetails(false);
    setPanel(p => (p === next ? null : next));
  };

  const switchModel = (next: AtlasId) => {
    if (next === modelId) return;
    setPanel(null);
    setAbout(false);
    setModelId(next);
  };

  const detailTitleText = chosen ? translateStructureName(chosen.name, locale) : '';
  const detailSubtitleText = chosen ? getStructureSubtitle(chosen.name, locale) : null;
  const detailExplanation = chosen && selected ? getExplanation(chosen.name, selected.system, locale) : null;

  const captionText = state.isolate
    ? (detailTitleText || copy.captionSelectedFallback).toUpperCase()
    : state.explode > 0.95
      ? copy.captionInventory
      : state.explode > 0.05
        ? copy.captionSeparated
        : modelId === 'male'
          ? copy.captionAdultMale
          : copy.captionAdultFemale;

  const pieceCountLabel = formatNumber(atlas?.parts.length ?? modelConfig.defaultPartsCount, locale);
  const nextLocale: Locale = locale === 'id' ? 'en' : 'id';

  return (
    <main className="studio">
      {atlas && (
        <AnatomyScene
          atlas={atlas}
          locale={locale}
          state={{ ...state, inspectorOpen: details && selectedParts.length > 0 }}
          onSelect={choosePart}
          onProgress={n => {
            setProgress(n);
            if (n === 100) setError('');
          }}
          onError={setError}
        />
      )}
      <div className="vignette" />

      <header className="identity">
        <div className="eyebrow">
          <span className="status-dot" aria-hidden="true" /> {copy.eyebrow}
        </div>
        <h1>
          {copy.appTitle}
          <Badge variant="outline" className="edition">
            3D
          </Badge>
        </h1>
        <div className="identity-meta">{copy.modeledPiecesMeta(pieceCountLabel, modelConfig.sourceName)}</div>

        <div className="identity-controls">
          <div className="model-switcher" role="group" aria-label={copy.modelGroupLabel}>
            <button
              type="button"
              className={modelId === 'male' ? 'active' : ''}
              aria-pressed={modelId === 'male'}
              onClick={() => switchModel('male')}
            >
              {copy.modelMale}
            </button>
            <button
              type="button"
              className={modelId === 'female' ? 'active' : ''}
              aria-pressed={modelId === 'female'}
              onClick={() => switchModel('female')}
            >
              {copy.modelFemale}
            </button>
          </div>

          <button
            type="button"
            className="lang-mobile-toggle"
            onClick={() => setLocale(nextLocale)}
            aria-label={copy.languageSwitchAria(nextLocale)}
          >
            <Globe size={15} aria-hidden="true" />
            <span>{locale.toUpperCase()}</span>
          </button>
        </div>
      </header>

      <nav className="top-actions" aria-label={copy.searchAria}>
        <div className="lang-switcher" role="group" aria-label={copy.languageGroupLabel}>
          <button type="button" className={locale === 'id' ? 'active' : ''} aria-pressed={locale === 'id'} onClick={() => setLocale('id')}>
            ID
          </button>
          <button type="button" className={locale === 'en' ? 'active' : ''} aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>
            EN
          </button>
        </div>

        <Button
          type="button"
          variant="ghost"
          className={panel === 'search' ? 'active' : ''}
          onClick={() => openPanel('search')}
          aria-label={copy.searchAria}
        >
          <Search size={18} aria-hidden="true" />
          <span>{copy.searchButton}</span>
          <kbd>/</kbd>
        </Button>

        <Button
          type="button"
          variant="ghost"
          className="icon-button"
          aria-label={copy.aboutAria}
          onClick={() => {
            setDetails(false);
            setPanel(null);
            setAbout(true);
          }}
        >
          <Info size={18} aria-hidden="true" />
        </Button>
      </nav>

      <section className={`layers-panel glass ${panel === 'layers' ? 'mobile-open' : ''}`} aria-label={copy.systemsHeading}>
        <div className="panel-heading">
          <span>{copy.systemsHeading}</span>
          <Button type="button" variant="ghost" className="mobile-only icon-button" onClick={() => setPanel(null)} aria-label={copy.closeSystemsAria}>
            <X size={18} aria-hidden="true" />
          </Button>
          <Badge variant="secondary" className="desktop-only small-number">
            {activeSystems.length}
          </Badge>
        </div>
        <div className="layer-presets">
          <Button
            type="button"
            variant="ghost"
            aria-pressed={activeSystems.length > 0 && activeSystems.every(x => state.visible.includes(x.id))}
            onClick={() => setState(s => ({ ...s, selected: [], isolate: false, visible: activeSystems.map(x => x.id) }))}
          >
            {copy.presetAll}
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={state.visible.length === 1 && state.visible[0] === 'skeletal'}
            onClick={() => setState(s => ({ ...s, selected: [], isolate: false, visible: ['skeletal'] }))}
          >
            {copy.presetSkeleton}
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={
              organSystemsInAtlas.length > 0 &&
              state.visible.length === organSystemsInAtlas.length &&
              organSystemsInAtlas.every(id => state.visible.includes(id))
            }
            onClick={() => setState(s => ({ ...s, selected: [], isolate: false, visible: organSystemsInAtlas }))}
          >
            {copy.presetOrgans}
          </Button>
        </div>
        <div className="system-list">
          {activeSystems.map(s => {
            const label = systemText[s.id].name;
            return (
              <div className={`system-row ${state.visible.includes(s.id) ? 'enabled' : ''}`} key={s.id}>
                <Button
                  type="button"
                  variant="ghost"
                  className="system-name"
                  title={copy.showOnlySystemTitle(label)}
                  onClick={() => setState(v => ({ ...v, visible: [s.id], isolate: false, selected: [] }))}
                >
                  <span className="system-dot" style={{ background: s.color }} aria-hidden="true" />
                  {label}
                  <span className="system-count">{counts[s.id]}</span>
                </Button>
                <Switch
                  checked={state.visible.includes(s.id)}
                  onCheckedChange={() => toggle(s.id)}
                  aria-label={copy.toggleSystemAria(label)}
                />
              </div>
            );
          })}
        </div>
        <div className="panel-foot">
          <span>{copy.piecesVisible(formatNumber(visibleCount, locale))}</span>
          <Button type="button" variant="ghost" onClick={() => setState(s => ({ ...s, visible: [], selected: [], isolate: false }))}>
            {copy.hideAll}
          </Button>
        </div>
      </section>

      {panel === 'search' && (
        <section className="search-panel glass" aria-label={copy.searchHeading}>
          <div className="panel-heading">
            <span>{copy.searchHeading}</span>
            <Button type="button" variant="ghost" className="icon-button" onClick={() => setPanel(null)} aria-label={copy.closeSearchAria}>
              <X size={18} aria-hidden="true" />
            </Button>
          </div>
          <Combobox<Concept>
            items={results}
            value={null}
            onValueChange={value => {
              if (value) choose(value);
            }}
            inputValue={query}
            onInputValueChange={setQuery}
            itemToStringLabel={c => translateStructureName(c.name, locale)}
            filter={null}
            open
            onOpenChange={open => {
              if (!open) setPanel(null);
            }}
          >
            <ComboboxInput autoFocus placeholder={copy.searchPlaceholder} aria-label={copy.searchInputAria} showTrigger={false} />
            <ComboboxContent className="anatomy-search-results">
              <ComboboxEmpty>{copy.searchEmpty}</ComboboxEmpty>
              <ComboboxList>
                {(c: Concept) => {
                  const localized = translateStructureName(c.name, locale);
                  const sub = getStructureSubtitle(c.name, locale);
                  return (
                    <ComboboxItem key={c.id} value={c}>
                      <span className="search-result-text">
                        <span className="search-result-name">{localized}</span>
                        {sub && <span className="search-result-sub">{sub}</span>}
                      </span>
                      <span className="small-number">{copy.pieceCount(c.elements.length)}</span>
                    </ComboboxItem>
                  );
                }}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          <p className="search-note">{query ? copy.searchNoteMatches : copy.searchNoteDefault}</p>
        </section>
      )}

      <nav className="view-controls glass" aria-label={copy.cameraControlsAria}>
        {(['three-quarter', 'front', 'side', 'back'] as View[]).map(v => {
          const meta = copy.viewLabels[v];
          return (
            <Button
              type="button"
              variant="ghost"
              key={v}
              className={state.view === v ? 'active' : ''}
              aria-pressed={state.view === v}
              disabled={state.explode > 0.8 && v !== 'front'}
              onClick={() => setState(s => ({ ...s, view: v, reset: s.reset + 1, rotate: false }))}
              title={meta.title}
              aria-label={meta.title}
            >
              <span>{meta.short}</span>
            </Button>
          );
        })}
        <i aria-hidden="true" />
        <Button
          type="button"
          variant="ghost"
          disabled={state.explode >= 0.4}
          aria-label={state.rotate ? copy.rotatePauseAria : copy.rotateStartAria}
          title={copy.autoRotateTitle}
          className={state.rotate ? 'active' : ''}
          onClick={() => setState(s => ({ ...s, rotate: !s.rotate }))}
        >
          {state.rotate ? <Pause size={17} aria-hidden="true" /> : <RotateCw size={18} aria-hidden="true" />}
        </Button>
        <Button type="button" variant="ghost" aria-label={copy.resetViewAria} title={copy.resetLabel} onClick={reset}>
          <RotateCcw size={17} aria-hidden="true" />
        </Button>
      </nav>

      <div className="scene-caption">
        <span className="caption-line" aria-hidden="true" />
        <span>{captionText}</span>
        <span className="caption-line" aria-hidden="true" />
      </div>

      <div className="bottom-dock glass">
        <Button type="button" variant="ghost" className="mobile-only dock-layers" onClick={() => openPanel('layers')} aria-label={copy.openLayersAria}>
          <Layers3 size={20} aria-hidden="true" />
          <span>{copy.systemsHeading}</span>
        </Button>
        <div className="explode-control">
          <div className="explode-label">
            <label id="explode-label">{copy.explodeLabel}</label>
            <output>
              {Math.round(state.explode * 100)}
              <span>%</span>
            </output>
          </div>
          <Slider
            aria-labelledby="explode-label"
            min={0}
            max={100}
            step={1}
            value={[state.explode * 100]}
            onValueChange={v =>
              setState(s => ({
                ...s,
                explode: (Array.isArray(v) ? v[0] : v) / 100,
                view: (Array.isArray(v) ? v[0] : v) > 80 ? 'front' : s.view,
                rotate: false,
              }))
            }
          />
          <div className="slider-endpoints">
            <span>{copy.assembledLabel}</span>
            <span>{copy.everyPieceLabel}</span>
          </div>
        </div>
        <Button type="button" variant="ghost" className="dock-reset" onClick={reset} aria-label={copy.resetDockAria}>
          <RotateCcw size={18} aria-hidden="true" />
          <span>{copy.resetLabel}</span>
        </Button>
      </div>

      <footer className="studio-footer">
        <span>
          {state.explode > 0.8 ? copy.dragToPan : copy.dragToOrbit} <b>·</b> {copy.pinchToZoom} <b>·</b> {copy.tapToInspect}
        </span>
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setDetails(false);
            setPanel(null);
            setAbout(true);
          }}
        >
          {copy.sourceAndCredits} <ArrowUpRight size={12} aria-hidden="true" />
        </Button>
      </footer>

      {progress < 100 && !error && (
        <div className="loading glass" role="status">
          <Activity size={18} aria-hidden="true" />
          <div>
            <strong>{copy.loadingTitle(modelLabel)}</strong>
            <span>{copy.loadingProgress(progress, pieceCountLabel)}</span>
            <div className="loading-track">
              <i style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="loading glass error" role="alert">
          <p>{error}</p>
          <Button type="button" variant="ghost" onClick={() => location.reload()}>
            {copy.reloadViewer}
          </Button>
        </div>
      )}

      <Sheet open={details && selectedParts.length > 0} modal={false} disablePointerDismissal onOpenChange={setDetails}>
        <SheetContent initialFocus={detailTitle} className={`detail-sheet glass ${state.isolate ? 'is-isolated' : ''}`} showCloseButton={true}>
          <div className="detail-header">
            <div className="detail-accent" style={{ background: system?.color }} />
            <div className="eyebrow">{system ? systemText[system.id].name : copy.detailEyebrowFallback}</div>
            <SheetTitle ref={detailTitle} tabIndex={-1} className="structure-title">
              {detailTitleText}
            </SheetTitle>
            {detailSubtitleText && <p className="structure-origin-name">{detailSubtitleText}</p>}
          </div>
          <div className="detail-scroll" key={`${chosen?.id}-${state.isolate}-${locale}`}>
            <SheetDescription className="structure-description">{detailExplanation?.text ?? ''}</SheetDescription>
            {detailExplanation && !detailExplanation.isSpecific && <span className="context-note">{copy.contextNoteOverview}</span>}
            <div className="structure-meta">
              <span>
                {copy.atlasReferenceLabel}
                <strong>{chosen?.id}</strong>
              </span>
              <span>
                {copy.selectedPiecesLabel}
                <strong>{formatNumber(state.selected.length, locale)}</strong>
              </span>
            </div>
            {selectedParts.length > 1 && (
              <div className="member-list">
                <h3>{copy.includedStructuresHeading}</h3>
                {selectedParts.slice(0, 50).map(p => (
                  <Button type="button" variant="ghost" key={p.id} onClick={() => choosePart(p.id)}>
                    <span>{translateStructureName(p.name, locale)}</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </Button>
                ))}
                {selectedParts.length > 50 && <p>{copy.morePiecesNote(formatNumber(selectedParts.length - 50, locale))}</p>}
              </div>
            )}
            <a className="source-link" href={modelConfig.sourceUrl} target="_blank" rel="noreferrer">
              {copy.viewAnatomicalSource} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
          <div className="detail-actions">
            <Button
              type="button"
              className={`primary-action ${state.isolate ? 'active' : ''}`}
              onClick={() => setState(s => ({ ...s, isolate: !s.isolate, explode: 0 }))}
            >
              <Focus size={18} aria-hidden="true" />
              {state.isolate ? copy.showSurrounding : copy.isolateStructure}
              <ChevronRight size={16} aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="secondary-action"
              onClick={() => {
                setState(s => ({ ...s, selected: [], isolate: false }));
                setDetails(false);
              }}
            >
              {copy.clearSelection}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={about} onOpenChange={setAbout}>
        <SheetContent className="about-sheet glass">
          <div className="eyebrow">{copy.aboutEyebrow}</div>
          <SheetTitle className="structure-title">{copy.aboutTitle}</SheetTitle>
          <SheetDescription>{copy.aboutSubtitle}</SheetDescription>
          <div className="about-copy">
            <p>
              <strong>{copy.aboutMaleHeading}</strong>
              <br />
              {copy.aboutMaleBody}
            </p>
            <p>
              <strong>{copy.aboutFemaleHeading}</strong>
              <br />
              {copy.aboutFemaleBody}
            </p>
            <p>{copy.aboutCaveat}</p>
            <p>{copy.aboutDisclaimer}</p>
            <h3>{copy.aboutSourcesHeading}</h3>
            <p>{copy.aboutMaleCredit}</p>
            <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html" target="_blank" rel="noreferrer">
              {copy.aboutDatasetLicense} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" target="_blank" rel="noreferrer">
              {copy.aboutOriginalGeometry} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a href="https://academic.oup.com/nar/article/37/suppl_1/D782/1000752" target="_blank" rel="noreferrer">
              {copy.aboutSourcePublication} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <p className="about-divider">{copy.aboutFemaleCredit}</p>
            <a href="https://lod.humanatlas.io/ref-organ/united-female/v1.5" target="_blank" rel="noreferrer">
              {copy.aboutFemaleDatasetLink} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a href="https://doi.org/10.48539/HBM352.BTSQ.586" target="_blank" rel="noreferrer">
              {copy.aboutFemaleDoiLink} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
            <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
              {copy.aboutCcByLink} <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </div>
        </SheetContent>
      </Sheet>
    </main>
  );
}
