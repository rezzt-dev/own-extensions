import { render, type ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  DEFAULTS,
  isCodePage,
  loadSettings,
  repoOf,
  saveSettings,
  STORAGE_KEY,
  sanitize,
  TOKEN_KEY,
  TOKEN_RE,
  type Settings,
  type Width,
} from '../shared/settings';
import './popup.css';

const t = (key: string, sub?: string | string[]) => chrome.i18n.getMessage(key, sub) || key;
const ORIGIN = 'https://github.com/*';

interface Page {
  /** owner/repo, o null en el resto de github.com */
  repo: string | null;
  code: boolean;
}

/** pagina de la pestaña activa, o null si no es github.com */
function pageOf(url: string | undefined): Page | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.hostname !== 'github.com') return null;
    return { repo: repoOf(u.pathname), code: isCodePage(u.pathname) };
  } catch {
    return null;
  }
}

// ---------- piezas de interfaz (mismas que zreader y linkedin-fullwidth) ----------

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
    <div class="row row-wide">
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
  const [page, setPage] = useState<Page | null>(null);
  const [granted, setGranted] = useState(true);
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const [draft, setDraft] = useState('');
  const ref = useRef<Settings | null>(null);

  useEffect(() => {
    loadSettings().then((v) => {
      ref.current = v;
      setS(v);
    });
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => setPage(pageOf(tab?.url)));
    chrome.permissions.contains({ origins: [ORIGIN] }).then(setGranted);
    // el popup solo sabe si hay token; nunca lo muestra
    chrome.storage.local.get(TOKEN_KEY).then((d) => setHasToken(typeof d[TOKEN_KEY] === 'string'));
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

  const saveToken = (e: Event) => {
    e.preventDefault();
    const value = draft.trim();
    if (!TOKEN_RE.test(value)) return flash(t('tokenInvalid'));
    void chrome.storage.local.set({ [TOKEN_KEY]: value }).then(() => {
      setHasToken(true);
      setDraft('');
      flash(t('tokenSaved'));
    });
  };

  const removeToken = () =>
    void chrome.storage.local.remove(TOKEN_KEY).then(() => {
      setHasToken(false);
      flash(t('tokenRemoved'));
    });

  const off = !s.enabled;
  // que se aplica en la pestaña activa: el ancho en todo github; los iconos, solo donde hay ficheros
  const parts = [
    s.wide && t('partWide'),
    page?.code && (s.files || s.folders) && t('partIcons'),
    page?.code && (s.sizes || s.tools) && t('partFiles'),
  ].filter(Boolean);

  return (
    <main class="app">
      <header class="head">
        <div>
          <p class="eyebrow">{t('tagline')}</p>
          <h1 class="title">suite</h1>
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
          <p class="host">{page ? (page.repo ?? 'github.com') : t('pageUnavailable')}</p>
          {page && (
            <p class={`state${off || !parts.length ? ' is-off' : ''}`}>
              {off ? t('stateOff') : parts.length ? parts.join(' · ') : t('stateNothing')}
            </p>
          )}
        </div>
      </section>

      <div class={off ? 'dim' : ''}>
        <Group title={t('layout')}>
          <Row label={t('wide')} id="wide">
            <Switch id="wide" checked={s.wide} onChange={(v) => update({ wide: v })} />
          </Row>
          <div class={s.wide ? '' : 'dim'}>
            <Row label={t('maxWidth')} id="w">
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
            </Row>
          </div>
          <Row label={t('hideMenu')} id="menu">
            <Switch id="menu" checked={s.hideMenu} onChange={(v) => update({ hideMenu: v })} />
          </Row>
        </Group>

        <Group title={t('icons')} aside={<span class="count mono">material</span>}>
          <Row label={t('fileIcons')} id="files">
            <Switch id="files" checked={s.files} onChange={(v) => update({ files: v })} />
          </Row>
          <Row label={t('folderIcons')} id="folders">
            <Switch id="folders" checked={s.folders} onChange={(v) => update({ folders: v })} />
          </Row>
          <p class="hint">{t('iconsHint')}</p>
        </Group>

        <Group title={t('fileTools')} aside={<span class="count mono">api</span>}>
          <Row label={t('fileSizes')} id="sizes">
            <Switch id="sizes" checked={s.sizes} onChange={(v) => update({ sizes: v })} />
          </Row>
          <Row label={t('fileButtons')} id="tools">
            <Switch id="tools" checked={s.tools} onChange={(v) => update({ tools: v })} />
          </Row>
          <form class="add" onSubmit={saveToken}>
            <input
              type="password"
              class="field mono"
              placeholder={hasToken ? t('tokenStored') : 'github_pat_…'}
              value={draft}
              autocomplete="off"
              spellcheck={false}
              aria-label={t('token')}
              onInput={(e) => setDraft(e.currentTarget.value)}
            />
            {hasToken && !draft ? (
              <button type="button" class="pill" onClick={removeToken}>
                {t('tokenRemove')}
              </button>
            ) : (
              <button type="submit" class="pill">
                {t('tokenSave')}
              </button>
            )}
          </form>
          <p class="hint">{t('tokenHint')}</p>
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
