import { render, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  DEFAULTS,
  loadSettings,
  saveSettings,
  sectionOf,
  SECTIONS,
  STORAGE_KEY,
  sanitize,
  type Section,
  type Settings,
  type Width,
} from '../shared/settings';
import './popup.css';

const t = (key: string, sub?: string | string[]) => chrome.i18n.getMessage(key, sub) || key;
const ORIGIN = 'https://www.linkedin.com/*';

/** seccion de la pestaña activa, o null si no es www.linkedin.com */
function sectionOfUrl(url: string | undefined): Section | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'www.linkedin.com' ? sectionOf(u.pathname) : null;
  } catch {
    return null;
  }
}

// ---------- piezas de interfaz (mismas que zreader) ----------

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

function Row({ label, id, wide, children }: { label: string; id: string; wide?: boolean; children: ComponentChildren }) {
  return (
    <div class={`row${wide ? ' row-wide' : ''}`}>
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
  options: { value: T; label: string; title?: string }[];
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
  const [page, setPage] = useState<Section | null>(null);
  const [granted, setGranted] = useState(true);
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const ref = useRef<Settings | null>(null);

  useEffect(() => {
    loadSettings().then((v) => {
      ref.current = v;
      setS(v);
    });
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => setPage(sectionOfUrl(tab?.url)));
    chrome.permissions.contains({ origins: [ORIGIN] }).then(setGranted);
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
    void saveSettings(next);
  };

  const setSection = (sec: Section, on: boolean) => update({ sections: { ...s.sections, [sec]: on } });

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
    update({ ...DEFAULTS, sections: { ...DEFAULTS.sections }, enabled: s.enabled });
    flash(t('resetDone'));
  };

  const off = !s.enabled;
  const pageOn = page ? s.sections[page] : false;
  const activeCount = SECTIONS.filter((sec) => s.sections[sec]).length;

  return (
    <main class="app">
      <header class="head">
        <div>
          <p class="eyebrow">{t('tagline')}</p>
          <h1 class="title">fullwidth</h1>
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
            onClick={() => chrome.permissions.request({ origins: [ORIGIN] }).then(setGranted)}
          >
            {t('permissionGrant')}
          </button>
        </div>
      )}

      <section class="site">
        <div class="site-info">
          <p class="eyebrow">{t('currentPage')}</p>
          <p class="host">{page ? t(`sec_${page}`) : t('pageUnavailable')}</p>
          {page && (
            <p class={`state${off || !pageOn ? ' is-off' : ''}`}>
              {off ? t('stateOff') : pageOn ? t('stateOn') : t('stateSectionOff')}
            </p>
          )}
        </div>
        {page && (
          <button type="button" class="pill" onClick={() => setSection(page, !pageOn)}>
            {pageOn ? t('exclude') : t('include')}
          </button>
        )}
      </section>

      <div class={off ? 'dim' : ''}>
        <Group
          title={t('maxWidth')}
          id="w"
          aside={
            <Segmented<Width>
              id="w"
              value={s.width}
              options={[
                { value: 'full', label: '100%', title: t('widthFull') },
                { value: '1920', label: '1920', title: t('widthPx', '1920') },
                { value: '1600', label: '1600', title: t('widthPx', '1600') },
                { value: '1440', label: '1440', title: t('widthPx', '1440') },
              ]}
              onChange={(v) => update({ width: v })}
            />
          }
        />

        <Group title={t('sections')} aside={<span class="count mono">{`${activeCount}/${SECTIONS.length}`}</span>}>
          <div class="cols">
            {SECTIONS.map((sec) => (
              <Row key={sec} label={t(`sec_${sec}`)} id={`sec-${sec}`} wide>
                <Switch id={`sec-${sec}`} checked={s.sections[sec]} onChange={(v) => setSection(sec, v)} />
              </Row>
            ))}
          </div>
        </Group>

        <Group title={t('extras')}>
          <Row label={t('navBar')} id="nav" wide>
            <Switch id="nav" checked={s.nav} onChange={(v) => update({ nav: v })} />
          </Row>
          <Row label={t('chatWindows')} id="chat" wide>
            <Switch id="chat" checked={s.chat} onChange={(v) => update({ chat: v })} />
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
