import { render, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  DEFAULTS,
  loadSettings,
  NAV_ITEMS,
  saveSettings,
  sanitize,
  STORAGE_KEY,
  WIDTH_MAX,
  WIDTH_MIN,
  type NavItem,
  type Settings,
} from '../shared/settings';
import './popup.css';

const t = (key: string, sub?: string | string[]) => chrome.i18n.getMessage(key, sub) || key;
const ORIGINS = ['https://x.com/*', 'https://twitter.com/*'];

const NAV_LABEL: Record<NavItem, string> = {
  home: 'navHome',
  explore: 'navExplore',
  notifications: 'navNotifications',
  follow: 'navFollow',
  chat: 'navChat',
  calls: 'navCalls',
  grok: 'navGrok',
  history: 'navHistory',
  studio: 'navStudio',
  articles: 'navArticles',
  premium: 'navPremium',
  profile: 'navProfile',
  more: 'navMore',
};

/** la pestana activa es x o twitter, o null si no lo es */
function isX(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname === 'x.com' || u.hostname === 'www.x.com' || u.hostname === 'twitter.com' || u.hostname === 'www.twitter.com');
  } catch {
    return false;
  }
}

// ---------- piezas de interfaz (mismas que zreader, linkedin-fullwidth, github-suite y cleaner-youtube) ----------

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

// ---------- aplicación ----------

function App() {
  const [s, setS] = useState<Settings | null>(null);
  const [onSite, setOnSite] = useState<boolean | null>(null);
  const [granted, setGranted] = useState(true);
  const [diag, setDiag] = useState('');
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useRef<Settings | null>(null);

  useEffect(() => {
    loadSettings().then((v) => {
      ref.current = v;
      setS(v);
    });
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      setOnSite(isX(tab?.url));
      if (!isX(tab?.url) || tab?.id === undefined) return;
      try {
        chrome.tabs.sendMessage(tab.id, { type: 'st-ping' }, (res?: { attr?: string | null; wanted?: string; root?: boolean; ready?: string; app?: string; version?: string; marks?: number }) => {
          void chrome.runtime.lastError;
          if (!res) {
            setDiag('no-script');
            return;
          }
          setDiag(`v=${res.version ?? '?'} app=${res.app ?? '?'} marks=${res.marks ?? 0} attr=${res.attr ?? 'null'} wanted=${res.wanted ?? ''} root=${res.root} ready=${res.ready}`);
        });
      } catch {
        setDiag('no-script');
      }
    });
    chrome.permissions.contains({ origins: ORIGINS }).then(setGranted).catch(() => setGranted(false));
    // si los ajustes cambian desde otra ventana del popup, se reflejan aquí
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

  const toggleNavItem = (key: NavItem) => {
    const cur = ref.current;
    if (!cur) return;
    update({ navItems: { ...cur.navItems, [key]: !cur.navItems[key] } });
  };

  const off = !s.enabled;
  const visibleNav = NAV_ITEMS.filter((key) => s.navItems[key]).length;
  const navHidden = visibleNav < NAV_ITEMS.length;
  const activeCount = [
    s.width > WIDTH_MIN,
    s.showNav,
    s.showFeed,
    navHidden,
    s.hideRightSidebar,
    s.hideExtraTabs,
    s.hideFloatingButtons,
    s.squareAvatars,
  ].filter(Boolean).length;
  const widthText = (v: number) => (v <= WIDTH_MIN ? t('widthDefault') : v >= WIDTH_MAX ? t('widthFull') : `${v}/${WIDTH_MAX}`);

  return (
    <main class="app">
      <header class="head">
        <div>
          <p class="eyebrow">{t('tagline')}</p>
          <h1 class="title">simple</h1>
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
          <p class="host">{onSite ? 'x.com' : t('pageUnavailable')}</p>
          {onSite && <p class={`state${off ? ' is-off' : ''}`}>{off ? t('stateOff') : t('stateOn')}</p>}
          {onSite && diag && (
            <p class="diag mono" title={diag}>
              {diag === 'no-script' ? t('diagNoScript') : t('diagAttr', diag)}
            </p>
          )}
        </div>
      </section>

      <div class={off ? 'dim' : ''}>
        <Group title={t('design')} aside={<span class="count mono">{`${[s.width > WIDTH_MIN, s.showNav, s.showFeed, s.squareAvatars].filter(Boolean).length}/4`}</span>}>
          <Row label={t('width')} id="width">
            <div class="range-wrap">
              <div class="range">
                <input
                  type="range"
                  id="width"
                  min={WIDTH_MIN}
                  max={WIDTH_MAX}
                  step="1"
                  value={s.width}
                  aria-labelledby="width-label"
                  aria-valuetext={widthText(s.width)}
                  onInput={(e) => update({ width: Number(e.currentTarget.value) })}
                />
                <output class="mono" for="width">
                  {s.width}/{WIDTH_MAX}
                </output>
              </div>
              <div class="range-ends mono" aria-hidden="true">
                <span>{t('widthDefault')}</span>
                <span>{t('widthFull')}</span>
              </div>
            </div>
          </Row>
          <Row label={t('showNav')} id="nav">
            <Switch id="nav" checked={s.showNav} onChange={(v) => update({ showNav: v })} />
          </Row>
          <Row label={t('showFeed')} id="feed">
            <Switch id="feed" checked={s.showFeed} onChange={(v) => update({ showFeed: v })} />
          </Row>
          <Row label={t('squareAvatars')} id="avatars">
            <Switch id="avatars" checked={s.squareAvatars} onChange={(v) => update({ squareAvatars: v })} />
          </Row>
        </Group>

        <Group title={t('home')} aside={<span class="count mono">{`${[navHidden, s.hideRightSidebar, s.hideExtraTabs, s.hideFloatingButtons].filter(Boolean).length}/4`}</span>}>
          <div class="subhead">
            <span class="label" id="nav-items-label">
              {t('sidebarItems')}
            </span>
            <span class="count mono">{`${visibleNav}/${NAV_ITEMS.length}`}</span>
          </div>
          <div class="nav-list" role="group" aria-labelledby="nav-items-label">
            {NAV_ITEMS.map((key) => (
              <button
                type="button"
                key={key}
                class="nav-item"
                role="switch"
                aria-checked={s.navItems[key]}
                title={t(NAV_LABEL[key])}
                onClick={() => toggleNavItem(key)}
              >
                <span class="nav-item-label">{t(NAV_LABEL[key])}</span>
                <span class="nav-dot" aria-hidden="true" />
              </button>
            ))}
          </div>
          <Row label={t('hideRightSidebar')} id="right">
            <Switch id="right" checked={s.hideRightSidebar} onChange={(v) => update({ hideRightSidebar: v })} />
          </Row>
          <Row label={t('hideExtraTabs')} id="tabs">
            <Switch id="tabs" checked={s.hideExtraTabs} onChange={(v) => update({ hideExtraTabs: v })} />
          </Row>
          <Row label={t('hideFloatingButtons')} id="float">
            <Switch id="float" checked={s.hideFloatingButtons} onChange={(v) => update({ hideFloatingButtons: v })} />
          </Row>
        </Group>
      </div>

      <footer class="foot">
        <button type="button" class={`pill pill-block${confirmReset ? ' pill-danger' : ''}`} onClick={reset}>
          {confirmReset ? t('resetConfirm') : t('reset')}
        </button>
        <p class="status" role="status" aria-live="polite">
          {status || (onSite ? `${activeCount}/8` : '')}
        </p>
      </footer>
    </main>
  );
}

render(<App />, document.getElementById('app')!);
