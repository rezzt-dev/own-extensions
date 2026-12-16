import { render, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  DEFAULTS,
  isExcluded,
  loadSettings,
  normalizeHost,
  sanitize,
  saveSettings,
  type ScrollbarMode,
  type SelectionMode,
  type Settings,
  type TextCase,
} from '../shared/settings';
import { isFontAvailable, listFonts, type FontOption } from './fonts';
import './popup.css';

declare const __TARGET__: 'chrome' | 'firefox';

const t = (key: string, sub?: string | string[]) => chrome.i18n.getMessage(key, sub) || key;
const IS_TAB = new URLSearchParams(location.search).has('tab');
const HEX_RE = /^#?([0-9a-f]{6})$/i;

function hostOf(url: string | undefined): string | null {
  if (!url || !/^(https?|file):/i.test(url)) return null;
  try {
    return normalizeHost(new URL(url).hostname) ?? null;
  } catch {
    return null;
  }
}

// ---------- piezas de interfaz ----------

function ResetIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5V5h2.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.5" />
    </svg>
  );
}

function Section({ title, aside, children }: { title: string; aside?: ComponentChildren; children: ComponentChildren }) {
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

function Row({ label, id, hint, children }: { label: string; id: string; hint?: ComponentChildren; children: ComponentChildren }) {
  return (
    <div class="row">
      <span class="label" id={`${id}-label`}>
        {label}
      </span>
      <div class="ctrl">{children}</div>
      {hint && <p class="hint">{hint}</p>}
    </div>
  );
}

function Switch({ id, checked, onChange, disabled }: { id: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      class="switch"
      aria-checked={checked}
      aria-labelledby={`${id}-label`}
      disabled={disabled}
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
  options: { value: T; label: string; title?: string; raw?: boolean }[];
  onChange: (v: T) => void;
}) {
  return (
    <div class="seg" role="radiogroup" aria-labelledby={`${id}-label`}>
      {options.map((o) => (
        <button
          type="button"
          role="radio"
          aria-checked={o.value === value}
          class={`seg-btn${o.raw ? ' seg-raw' : ''}`}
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

function ColorInput({ id, value, def, onChange }: { id: string; value: string; def?: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  const commit = (raw: string) => {
    const m = HEX_RE.exec(raw.trim());
    if (m) onChange(`#${m[1].toLowerCase()}`);
  };
  return (
    <div class="color">
      <input
        type="color"
        class="swatch"
        value={value}
        aria-labelledby={`${id}-label`}
        onInput={(e) => onChange(e.currentTarget.value)}
      />
      <input
        type="text"
        class="field mono hex"
        value={draft}
        maxLength={7}
        spellcheck={false}
        aria-labelledby={`${id}-label`}
        onInput={(e) => {
          setDraft(e.currentTarget.value);
          commit(e.currentTarget.value);
        }}
        onBlur={() => setDraft(value)}
      />
      {def !== undefined && (
        <button
          type="button"
          class="icon-btn"
          title={t('resetColor')}
          aria-label={t('resetColor')}
          disabled={value === def}
          onClick={() => onChange(def)}
        >
          <ResetIcon />
        </button>
      )}
    </div>
  );
}

// ---------- aplicacion ----------

function App() {
  const [s, setS] = useState<Settings | null>(null);
  const [host, setHost] = useState<string | null>(null);
  const [granted, setGranted] = useState(true);
  const [fonts, setFonts] = useState<FontOption[]>([]);
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [newSite, setNewSite] = useState('');
  const ref = useRef<Settings | null>(null);
  const timer = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSettings().then((v) => {
      ref.current = v;
      setS(v);
    });
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => setHost(IS_TAB ? null : hostOf(tab?.url)));
    chrome.permissions.contains({ origins: ['<all_urls>'] }).then(setGranted);
    listFonts().then(setFonts);
  }, []);

  const update = (patch: Partial<Settings>, delay = 150) => {
    if (!ref.current) return;
    const next = { ...ref.current, ...patch };
    ref.current = next;
    setS(next);
    clearTimeout(timer.current);
    if (delay === 0) void saveSettings(next);
    else timer.current = window.setTimeout(() => void saveSettings(next), delay);
  };

  const fontOk = useMemo(() => (s ? isFontAvailable(s.fontFamily) : true), [s?.fontFamily, fonts]);

  if (!s) return <main class="app" aria-busy="true" />;

  const excluded = host ? isExcluded(host, s.excluded) : false;
  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(''), 2500);
  };

  const toggleSite = () => {
    if (!host) return;
    const list = excluded ? s.excluded.filter((e) => !(host === e || host.endsWith(`.${e}`))) : [...s.excluded, host];
    update({ excluded: list }, 0);
  };

  const addSite = (e: Event) => {
    e.preventDefault();
    const h = normalizeHost(newSite);
    if (!h) return flash(t('siteInvalid'));
    if (!s.excluded.includes(h)) update({ excluded: [...s.excluded, h] }, 0);
    setNewSite('');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ app: 'zreader', version: 1, settings: s }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'zreader-settings.json';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    flash(t('exported'));
  };

  const startImport = () => {
    // en firefox el selector de archivos cierra el popup: se abre en una pestaña
    if (__TARGET__ === 'firefox' && !IS_TAB) {
      void chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?tab=1') });
      window.close();
      return;
    }
    fileRef.current?.click();
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const raw = data && typeof data === 'object' && 'settings' in data ? data.settings : data;
      if (!raw || typeof raw !== 'object') throw new Error('invalid');
      const next = sanitize(raw);
      ref.current = next;
      setS(next);
      await saveSettings(next);
      flash(t('imported'));
    } catch {
      flash(t('importError'));
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    setConfirmReset(false);
    update({ ...DEFAULTS, excluded: s.excluded, enabled: s.enabled }, 0);
    flash(t('resetDone'));
  };

  const off = !s.enabled;

  return (
    <main class={`app${IS_TAB ? ' is-tab' : ''}${s.textCase !== 'none' ? ` case-${s.textCase}` : ''}`}>
      <header class="head">
        <div>
          <p class="eyebrow">{t('tagline')}</p>
          <h1 class="title">zreader</h1>
        </div>
        <button
          type="button"
          class={`pill${s.enabled ? ' pill-primary' : ''}`}
          aria-pressed={s.enabled}
          onClick={() => update({ enabled: !s.enabled }, 0)}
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
            onClick={() => chrome.permissions.request({ origins: ['<all_urls>'] }).then(setGranted)}
          >
            {t('permissionGrant')}
          </button>
        </div>
      )}

      <section class="site">
        <div class="site-info">
          <p class="eyebrow">{t('currentSite')}</p>
          <p class="host mono" title={host ?? ''}>
            {host ?? t('siteUnavailable')}
          </p>
          {host && <p class={`state${excluded || off ? ' is-off' : ''}`}>{off ? t('stateOff') : excluded ? t('stateExcluded') : t('stateOn')}</p>}
        </div>
        {host && (
          <button type="button" class="pill" onClick={toggleSite}>
            {excluded ? t('include') : t('exclude')}
          </button>
        )}
      </section>

      <div class={off ? 'dim' : ''}>
        <Section title={t('colors')}>
          <Row label={t('changeColors')} id="ce">
            <Switch id="ce" checked={s.colorsEnabled} onChange={(v) => update({ colorsEnabled: v }, 0)} />
          </Row>
          <div class={s.colorsEnabled ? '' : 'dim'}>
            <Row label={t('background')} id="bg">
              <ColorInput id="bg" value={s.background} def={DEFAULTS.background} onChange={(v) => update({ background: v })} />
            </Row>
            <Row label={t('text')} id="fg">
              <ColorInput id="fg" value={s.text} def={DEFAULTS.text} onChange={(v) => update({ text: v })} />
            </Row>
            <Row label={t('selection')} id="sel">
              <Segmented<SelectionMode>
                id="sel"
                value={s.selectionMode}
                options={[
                  { value: 'auto', label: t('auto') },
                  { value: 'custom', label: t('custom') },
                ]}
                onChange={(v) => update({ selectionMode: v }, 0)}
              />
            </Row>
            {s.selectionMode === 'custom' && (
              <Row label={t('selectionColor')} id="selc">
                <ColorInput id="selc" value={s.selection} def={DEFAULTS.selection} onChange={(v) => update({ selection: v })} />
              </Row>
            )}
            <Row label={t('scrollbar')} id="sb">
              <Segmented<ScrollbarMode>
                id="sb"
                value={s.scrollbarMode}
                options={[
                  { value: 'native', label: t('native') },
                  { value: 'auto', label: t('auto') },
                  { value: 'custom', label: t('custom') },
                ]}
                onChange={(v) => update({ scrollbarMode: v }, 0)}
              />
            </Row>
            {s.scrollbarMode === 'custom' && (
              <Row label={t('scrollbarColor')} id="sbc">
                <ColorInput id="sbc" value={s.scrollbar} def={DEFAULTS.scrollbar} onChange={(v) => update({ scrollbar: v })} />
              </Row>
            )}
            <Row label={t('styleControls')} id="sc">
              <Switch id="sc" checked={s.styleControls} onChange={(v) => update({ styleControls: v }, 0)} />
            </Row>
            <Row label={t('hideBackdrops')} id="hb">
              <Switch id="hb" checked={s.hideBackdrops} onChange={(v) => update({ hideBackdrops: v }, 0)} />
            </Row>
          </div>
        </Section>

        <Section title={t('font')}>
          <Row label={t('changeFont')} id="fe">
            <Switch id="fe" checked={s.fontEnabled} onChange={(v) => update({ fontEnabled: v }, 0)} />
          </Row>
          <Row
            label={t('fontName')}
            id="ff"
            hint={
              s.fontEnabled &&
              s.fontFamily && <span class={fontOk ? 'ok' : 'warn'}>{fontOk ? t('fontInstalled') : t('fontMissing')}</span>
            }
          >
            <input
              type="text"
              class="field"
              list="font-list"
              value={s.fontFamily}
              disabled={!s.fontEnabled}
              spellcheck={false}
              aria-labelledby="ff-label"
              style={{ fontFamily: `"${s.fontFamily}", var(--font)` }}
              onInput={(e) => update({ fontFamily: e.currentTarget.value.replace(/["'\\;{}<>]/g, '').slice(0, 100) }, 500)}
            />
            <datalist id="font-list">
              {fonts.map((f) => (
                <option value={f.id}>{f.label}</option>
              ))}
            </datalist>
          </Row>
          <Row label={t('textStroke')} id="ts">
            <div class="range">
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={s.textStroke}
                aria-labelledby="ts-label"
                onInput={(e) => update({ textStroke: Number(e.currentTarget.value) })}
              />
              <output class="mono">{s.textStroke.toFixed(1)}</output>
            </div>
          </Row>
          <Row label={t('textCase')} id="tc">
            <Segmented<TextCase>
              id="tc"
              value={s.textCase}
              options={[
                { value: 'none', label: 'Aa', title: t('caseNone'), raw: true },
                { value: 'lower', label: 'abc', title: t('caseLower'), raw: true },
                { value: 'upper', label: 'ABC', title: t('caseUpper'), raw: true },
              ]}
              onChange={(v) => update({ textCase: v }, 0)}
            />
          </Row>
        </Section>
      </div>

      <Section title={t('excludedSites')} aside={<span class="count mono">{s.excluded.length}</span>}>
        <form class="add" onSubmit={addSite}>
          <input
            type="text"
            class="field mono"
            placeholder="example.com"
            value={newSite}
            aria-label={t('addSite')}
            spellcheck={false}
            onInput={(e) => setNewSite(e.currentTarget.value)}
          />
          <button type="submit" class="pill">
            {t('add')}
          </button>
        </form>
        {s.excluded.length === 0 ? (
          <p class="empty">{t('noExcluded')}</p>
        ) : (
          <ul class="sites">
            {s.excluded.map((h) => (
              <li key={h}>
                <span class="mono">{h}</span>
                <button
                  type="button"
                  class="icon-btn"
                  aria-label={t('removeSite', h)}
                  title={t('removeSite', h)}
                  onClick={() => update({ excluded: s.excluded.filter((e) => e !== h) }, 0)}
                >
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <footer class="foot">
        <div class="actions">
          <button type="button" class="pill" onClick={startImport}>
            {t('import')}
          </button>
          <button type="button" class="pill" onClick={exportJson}>
            {t('export')}
          </button>
          <button type="button" class={`pill${confirmReset ? ' pill-danger' : ''}`} onClick={reset}>
            {confirmReset ? t('resetConfirm') : t('reset')}
          </button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importFile(e.currentTarget.files?.[0])} />
        <p class="status" role="status" aria-live="polite">
          {status}
        </p>
      </footer>
    </main>
  );
}

render(<App />, document.getElementById('app')!);
