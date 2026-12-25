import { render, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  COLUMNS,
  DEFAULTS,
  loadSettings,
  saveSettings,
  sanitize,
  STORAGE_KEY,
  type Columns,
  type Settings,
} from '../shared/settings';
import './popup.css';

const t = (key: string, sub?: string | string[]) => chrome.i18n.getMessage(key, sub) || key;
const ORIGIN = 'https://www.youtube.com/*';
// dominios de anuncios y analitica declarados en el manifiesto (mismos que en `tools/build.mjs`)
const TRACKING = [
  'https://*.doubleclick.net/*',
  'https://*.googlesyndication.com/*',
  'https://*.google-analytics.com/*',
  'https://*.googletagmanager.com/*',
  'https://play.google.com/*',
];
const ORIGINS = [ORIGIN, ...TRACKING];
const RULESET_ID = 'cleaner-network';

/** activa o apaga la hoja de reglas que bloquea la red sobrante */
function applyRuleset(on: boolean): void {
  void chrome.declarativeNetRequest.updateEnabledRulesets(
    on
      ? { enableRulesetIds: [RULESET_ID], disableRulesetIds: [] }
      : { enableRulesetIds: [], disableRulesetIds: [RULESET_ID] },
  );
}

/** la pestaña activa es youtube, o null si no lo es */
function isYouTube(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'www.youtube.com';
  } catch {
    return false;
  }
}

// ---------- piezas de interfaz (mismas que zreader, linkedin-fullwidth y github-suite) ----------

function Group({ title, id, aside, children }: { title: string; id?: string; aside?: ComponentChildren; children?: ComponentChildren }) {
  return (
    <section class="section">
      <div class="section-head">
        <h2 class="section-title" id={id && `${id}-label`}>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Row({ label, id, children }: { label: string; id: string; children: ComponentChildren }) {
  return (
    <div class="row">
      <span class="label" id={`${id}-label`}>
        {label}
      </span>
      <div class="ctrl">{children}</div>
    </div>
  );
}

function Switch({ id, checked, onChange }: { id: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      class="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      onClick={() => onChange(!checked)}
    >
      <span class="knob" />
    </button>
  );
}

function Segmented<T extends string>({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: T;
  options: { value: T; label: string; title: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div class="seg" role="radiogroup" aria-labelledby={`${id}-label`}>
      {options.map((o) => (
        <button
          type="button"
          role="radio"
          aria-checked={o.value === value}
          class="seg-btn"
          title={o.title}
          aria-label={o.title}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------- aplicacion ----------

function App() {
  const [s, setS] = useState<Settings | null>(null);
  const [onSite, setOnSite] = useState<boolean | null>(null);
  const [granted, setGranted] = useState(true);
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useRef<Settings | null>(null);

  useEffect(() => {
    loadSettings().then((v) => {
      ref.current = v;
      setS(v);
      applyRuleset(v.enabled && v.blockTracking);
    });
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => setOnSite(isYouTube(tab?.url)));
    chrome.permissions.contains({ origins: ORIGINS }).then(setGranted);
    // si los ajustes cambian desde otra ventana del popup, se reflejan aqui
    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== 'local' || !changes[STORAGE_KEY]) return;
      const next = sanitize(changes[STORAGE_KEY].newValue);
      ref.current = next;
      setS(next);
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  if (!s) return <main class="app" aria-busy="true" />;

  const update = (patch: Partial<Settings>) => {
    if (!ref.current) return;
    const next = { ...ref.current, ...patch };
    ref.current = next;
    setS(next);
    applyRuleset(next.enabled && next.blockTracking);
    void saveSettings(next);
  };

  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(''), 2500);
  };

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    update({ ...DEFAULTS, enabled: s.enabled });
    flash(t('resetDone'));
  };

  const off = !s.enabled;
  const activeCount = [
    s.sidebar,
    s.voiceSearch,
    s.createButton,
    s.notifications,
    s.recommendedFilters,
    s.videoButtons,
    s.flatBackground,
    s.squareAvatars,
    s.channelVideos,
    s.shorts,
    s.blockTracking,
  ].filter(Boolean).length + 1;

  return (
    <main class="app">
      <header class="head">
        <div>
          <p class="eyebrow">{t('tagline')}</p>
          <h1 class="title">cleaner</h1>
        </div>
        <button
          type="button"
          class={`pill${s.enabled ? ' pill-primary' : ''}`}
          aria-pressed={s.enabled}
          onClick={() => update({ enabled: !s.enabled })}
        >
          {s.enabled ? t('on') : t('off')}
        </button>
      </header>

      {!granted && (
        <div class="notice" role="alert">
          <p>{t('permissionMissing')}</p>
          <button
            type="button"
            class="pill pill-primary"
            onClick={() => chrome.permissions.request({ origins: ORIGINS }).then(setGranted)}
          >
            {t('permissionGrant')}
          </button>
        </div>
      )}

      <section class="site">
        <div class="site-info">
          <p class="eyebrow">{t('currentPage')}</p>
          <p class="host">{onSite ? 'youtube.com' : t('pageUnavailable')}</p>
          {onSite && (
            <p class={`state${off || activeCount === 0 ? ' is-off' : ''}`}>
              {off ? t('stateOff') : activeCount ? t('stateOn', String(activeCount)) : t('stateNothing')}
            </p>
          )}
        </div>
      </section>

      <div class={off ? 'dim' : ''}>
        <Group title={t('interface')} aside={<span class="count mono">{`${activeCount}/12`}</span>}>
          <Row label={t('columns')} id="cols">
            <Segmented<Columns>
              id="cols"
              value={s.columns}
              options={COLUMNS.map((c) => ({ value: c, label: c, title: t('columnsN', c) }))}
              onChange={(v) => update({ columns: v })}
            />
          </Row>
          <Row label={t('sidebar')} id="sidebar">
            <Switch id="sidebar" checked={s.sidebar} onChange={(v) => update({ sidebar: v })} />
          </Row>
          <Row label={t('voiceSearch')} id="voice">
            <Switch id="voice" checked={s.voiceSearch} onChange={(v) => update({ voiceSearch: v })} />
          </Row>
          <Row label={t('createButton')} id="create">
            <Switch id="create" checked={s.createButton} onChange={(v) => update({ createButton: v })} />
          </Row>
          <Row label={t('notifications')} id="notif">
            <Switch id="notif" checked={s.notifications} onChange={(v) => update({ notifications: v })} />
          </Row>
          <Row label={t('recommendedFilters')} id="filters">
            <Switch id="filters" checked={s.recommendedFilters} onChange={(v) => update({ recommendedFilters: v })} />
          </Row>
          <Row label={t('shorts')} id="shorts">
            <Switch id="shorts" checked={s.shorts} onChange={(v) => update({ shorts: v })} />
          </Row>
          <Row label={t('squareAvatars')} id="avatar">
            <Switch id="avatar" checked={s.squareAvatars} onChange={(v) => update({ squareAvatars: v })} />
          </Row>
          <Row label={t('channelVideos')} id="chvideos">
            <Switch id="chvideos" checked={s.channelVideos} onChange={(v) => update({ channelVideos: v })} />
          </Row>
        </Group>

        <Group title={t('videoPage')}>
          <Row label={t('videoButtons')} id="actions">
            <Switch id="actions" checked={s.videoButtons} onChange={(v) => update({ videoButtons: v })} />
          </Row>
          <Row label={t('flatBackground')} id="flat">
            <Switch id="flat" checked={s.flatBackground} onChange={(v) => update({ flatBackground: v })} />
          </Row>
        </Group>

        <Group title={t('network')}>
          <Row label={t('blockTracking')} id="net">
            <Switch id="net" checked={s.blockTracking} onChange={(v) => update({ blockTracking: v })} />
          </Row>
        </Group>
      </div>

      <footer class="foot">
        <button type="button" class={`pill pill-block${confirmReset ? ' pill-danger' : ''}`} onClick={reset}>
          {confirmReset ? t('resetConfirm') : t('reset')}
        </button>
        <p class="status" role="status" aria-live="polite">
          {status}
        </p>
      </footer>
    </main>
  );
}

render(<App />, document.getElementById('app')!);
