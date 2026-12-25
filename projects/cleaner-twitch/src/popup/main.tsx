import { render, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DEFAULTS, loadSettings, saveSettings, sanitize, STORAGE_KEY, type Settings } from '../shared/settings';
import './popup.css';

const t = (key: string, sub?: string | string[]) => chrome.i18n.getMessage(key, sub) || key;
const ORIGIN = 'https://www.twitch.tv/*';
// dominios de anuncios y analítica declarados en el manifiesto (los mismos que en `tools/build.mjs`)
const TRACKING = [
  'https://spade.twitch.tv/*',
  'https://countess.twitch.tv/*',
  'https://client-event-reporter.twitch.tv/*',
  'https://*.amazon-adsystem.com/*',
  'https://*.doubleclick.net/*',
  'https://*.googlesyndication.com/*',
];
const ORIGINS = [ORIGIN, ...TRACKING];
const RULESET_ID = 'cleaner-network';

/** activa o apaga la hoja de reglas que bloquea la telemetría y los anuncios */
function applyRuleset(on: boolean): void {
  void chrome.declarativeNetRequest.updateEnabledRulesets(
    on
      ? { enableRulesetIds: [RULESET_ID], disableRulesetIds: [] }
      : { enableRulesetIds: [], disableRulesetIds: [RULESET_ID] },
  );
}

/** la pestaña activa es Twitch, o null si no lo es */
function isTwitch(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'www.twitch.tv';
  } catch {
    return false;
  }
}

// ---------- piezas de interfaz (mismas que zreader, linkedin-fullwidth, github-suite y cleaner-youtube) ----------

function Group({ title, aside, children }: { title: string; aside?: ComponentChildren; children?: ComponentChildren }) {
  return (
    <section class="section">
      <div class="section-head">
        <h2 class="section-title">{title}</h2>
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
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useRef<Settings | null>(null);

  useEffect(() => {
    loadSettings().then((v) => {
      ref.current = v;
      setS(v);
      applyRuleset(v.enabled && v.blockNetwork);
    });
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => setOnSite(isTwitch(tab?.url)));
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
    applyRuleset(next.enabled && next.blockNetwork);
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
  const parts = [
    s.topBar,
    s.sidebar,
    s.cardMeta,
    s.homeOnly,
    s.promos,
    s.donations,
    s.goals,
    s.channelLayout,
    s.chatDividers,
    s.chatEvents,
    s.squareAvatars,
    s.roundedThumbs,
    s.darkTheme,
    s.optimize,
    s.blockNetwork,
  ];
  const activeCount = parts.filter(Boolean).length;
  const groupCount = (values: boolean[]) => `${values.filter(Boolean).length}/${values.length}`;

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
          <p class="host">{onSite ? 'twitch.tv' : t('pageUnavailable')}</p>
          {onSite && (
            <p class={`state${off || activeCount === 0 ? ' is-off' : ''}`}>
              {off ? t('stateOff') : activeCount ? t('stateOn', String(activeCount)) : t('stateNothing')}
            </p>
          )}
        </div>
      </section>

      <div class={off ? 'dim' : ''}>
        <Group title={t('interface')} aside={<span class="count mono">{groupCount([s.topBar, s.sidebar, s.cardMeta])}</span>}>
          <Row label={t('topBar')} id="top">
            <Switch id="top" checked={s.topBar} onChange={(v) => update({ topBar: v })} />
          </Row>
          <Row label={t('sidebar')} id="side">
            <Switch id="side" checked={s.sidebar} onChange={(v) => update({ sidebar: v })} />
          </Row>
          <Row label={t('cardMeta')} id="cardmeta">
            <Switch id="cardmeta" checked={s.cardMeta} onChange={(v) => update({ cardMeta: v })} />
          </Row>
        </Group>

        <Group title={t('home')} aside={<span class="count mono">{groupCount([s.homeOnly, s.promos])}</span>}>
          <Row label={t('homeOnly')} id="home">
            <Switch id="home" checked={s.homeOnly} onChange={(v) => update({ homeOnly: v })} />
          </Row>
          <Row label={t('promos')} id="promos">
            <Switch id="promos" checked={s.promos} onChange={(v) => update({ promos: v })} />
          </Row>
        </Group>

        <Group
          title={t('channelChat')}
          aside={<span class="count mono">{groupCount([s.donations, s.goals, s.channelLayout, s.chatDividers, s.chatEvents])}</span>}
        >
          <Row label={t('donations')} id="donations">
            <Switch id="donations" checked={s.donations} onChange={(v) => update({ donations: v })} />
          </Row>
          <Row label={t('goals')} id="goals">
            <Switch id="goals" checked={s.goals} onChange={(v) => update({ goals: v })} />
          </Row>
          <Row label={t('channelLayout')} id="layout">
            <Switch id="layout" checked={s.channelLayout} onChange={(v) => update({ channelLayout: v })} />
          </Row>
          <Row label={t('chatDividers')} id="chat-lines">
            <Switch id="chat-lines" checked={s.chatDividers} onChange={(v) => update({ chatDividers: v })} />
          </Row>
          <Row label={t('chatEvents')} id="chat-clean">
            <Switch id="chat-clean" checked={s.chatEvents} onChange={(v) => update({ chatEvents: v })} />
          </Row>
        </Group>

        <Group
          title={t('design')}
          aside={<span class="count mono">{groupCount([s.squareAvatars, s.roundedThumbs, s.darkTheme])}</span>}
        >
          <Row label={t('squareAvatars')} id="avatar">
            <Switch id="avatar" checked={s.squareAvatars} onChange={(v) => update({ squareAvatars: v })} />
          </Row>
          <Row label={t('roundedThumbs')} id="thumbs">
            <Switch id="thumbs" checked={s.roundedThumbs} onChange={(v) => update({ roundedThumbs: v })} />
          </Row>
          <Row label={t('darkTheme')} id="dark">
            <Switch id="dark" checked={s.darkTheme} onChange={(v) => update({ darkTheme: v })} />
          </Row>
        </Group>

        <Group title={t('network')} aside={<span class="count mono">{groupCount([s.optimize, s.blockNetwork])}</span>}>
          <Row label={t('optimize')} id="perf">
            <Switch id="perf" checked={s.optimize} onChange={(v) => update({ optimize: v })} />
          </Row>
          <Row label={t('blockNetwork')} id="net">
            <Switch id="net" checked={s.blockNetwork} onChange={(v) => update({ blockNetwork: v })} />
          </Row>
        </Group>
      </div>

      <footer class="foot">
        <button type="button" class={`pill pill-block${confirmReset ? ' pill-danger' : ''}`} onClick={reset}>
          {confirmReset ? t('resetConfirm') : t('reset')}
        </button>
        <p class="status" role="status" aria-live="polite">
          {status || (onSite ? `${activeCount}/${parts.length}` : '')}
        </p>
      </footer>
    </main>
  );
}

render(<App />, document.getElementById('app')!);
