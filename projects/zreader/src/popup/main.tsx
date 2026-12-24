import { render, type ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import {
  DEFAULT_THEME,
  DEFAULTS,
  findProfileHost,
  isExcluded,
  loadSettings,
  normalizeHost,
  sanitize,
  saveSettings,
  themeOf,
  type ScrollbarMode,
  type SelectionMode,
  type Settings,
  type TextCase,
  type ThemeSettings,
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
  const [editingHost, setEditingHost] = useState<string | null>(null);
  const [granted, setGranted] = useState(true);
  const [fonts, setFonts] = useState<FontOption[]>([]);
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [newSite, setNewSite] = useState('');
  const [newProfile, setNewProfile] = useState('');
  const ref = useRef<Settings | null>(null);
  const timer = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    Promise.all([
      loadSettings(),
      chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => (IS_TAB ? null : hostOf(tab?.url))),
    ]).then(([v, h]) => {
      ref.current = v;
      setS(v);
      setHost(h);
      if (h && !isExcluded(h, v.excluded)) {
        const match = findProfileHost(h, v.profiles);
        if (match) setEditingHost(match);
      }
    });
    chrome.permissions.contains({ origins: ['<all_urls>'] }).then(setGranted);
    listFonts().then(setFonts);
  }, []);

  const persist = (next: Settings, delay = 150) => {
    ref.current = next;
    setS(next);
    clearTimeout(timer.current);
    if (delay === 0) void saveSettings(next);
    else timer.current = window.setTimeout(() => void saveSettings(next), delay);
  };

  const updateGlobal = (patch: Partial<Settings>, delay = 150) => {
    if (!ref.current) return;
    persist({ ...ref.current, ...patch }, delay);
  };

  const activeProfileHost = s && editingHost && Object.prototype.hasOwnProperty.call(s.profiles, editingHost) ? editingHost : null;
  const theme: ThemeSettings | null = s ? (activeProfileHost ? s.profiles[activeProfileHost] : s) : null;

  const updateTheme = (patch: Partial<ThemeSettings>, delay = 150) => {
    if (!ref.current) return;
    const cur = ref.current;
    if (activeProfileHost && Object.prototype.hasOwnProperty.call(cur.profiles, activeProfileHost)) {
      const nextProfile: ThemeSettings = { ...cur.profiles[activeProfileHost], ...patch };
      persist({ ...cur, profiles: { ...cur.profiles, [activeProfileHost]: nextProfile } }, delay);
    } else {
      persist({ ...cur, ...patch }, delay);
    }
  };

  const fontOk = useMemo(() => (theme ? isFontAvailable(theme.fontFamily) : true), [theme?.fontFamily, fonts]);

  if (!s || !theme) return <main class="app" aria-busy="true" />;

  const excluded = host ? isExcluded(host, s.excluded) : false;
  const matchedProfileHost = host ? findProfileHost(host, s.profiles) : null;
  const profileHosts = Object.keys(s.profiles).sort();
  const refTheme: ThemeSettings = activeProfileHost ? s : DEFAULT_THEME;

  const flash = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(''), 2500);
  };

  const toggleSite = () => {
    if (!host) return;
    const list = excluded ? s.excluded.filter((e) => !(host === e || host.endsWith(`.${e}`))) : [...s.excluded, host];
    updateGlobal({ excluded: list }, 0);
  };

  const createOrEditProfile = (rawHost: string) => {
    const h = normalizeHost(rawHost);
    if (!h) {
      flash(t('siteInvalid'));
      return false;
    }
    if (!Object.prototype.hasOwnProperty.call(s.profiles, h)) {
      updateGlobal({ profiles: { ...s.profiles, [h]: themeOf(s) } }, 0);
      flash(t('profileCreated', h));
    }
    setEditingHost(h);
    return true;
  };

  const deleteProfile = (target: string) => {
    if (!Object.prototype.hasOwnProperty.call(s.profiles, target)) return;
    const nextProfiles = { ...s.profiles };
    delete nextProfiles[target];
    updateGlobal({ profiles: nextProfiles }, 0);
    if (editingHost === target) setEditingHost(null);
    flash(t('profileDeleted'));
  };

  const addSite = (e: Event) => {
    e.preventDefault();
    const h = normalizeHost(newSite);
    if (!h) return flash(t('siteInvalid'));
    if (!s.excluded.includes(h)) updateGlobal({ excluded: [...s.excluded, h] }, 0);
    setNewSite('');
  };

  const addProfileForm = (e: Event) => {
    e.preventDefault();
    if (createOrEditProfile(newProfile)) setNewProfile('');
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
      if (editingHost && !Object.prototype.hasOwnProperty.call(next.profiles, editingHost)) setEditingHost(null);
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
    if (activeProfileHost) {
      updateGlobal({ profiles: { ...s.profiles, [activeProfileHost]: themeOf(s) } }, 0);
      flash(t('profileResetDone'));
    } else {
      updateGlobal({ ...DEFAULTS, excluded: s.excluded, profiles: s.profiles, enabled: s.enabled }, 0);
      flash(t('resetDone'));
    }
  };

  const off = !s.enabled;
  const siteState = () => {
    if (off) return { cls: 'state is-off', text: t('stateOff') };
    if (excluded) return { cls: 'state is-off', text: t('stateExcluded') };
    if (matchedProfileHost === host) return { cls: 'state is-profile', text: t('stateProfile') };
    if (matchedProfileHost) return { cls: 'state is-profile', text: t('stateProfileParent', matchedProfileHost) };
    return { cls: 'state', text: t('stateOn') };
  };
  const st = host ? siteState() : null;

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
          onClick={() => updateGlobal({ enabled: !s.enabled }, 0)}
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
          {st && <p class={st.cls}>{st.text}</p>}
        </div>
        {host && (
          <button type="button" class="pill" onClick={toggleSite}>
            {excluded ? t('include') : t('exclude')}
          </button>
        )}
      </section>

      {activeProfileHost ? (
        <div class="scope scope-profile">
          <div class="scope-info">
            <p class="eyebrow">{t('editingProfile')}</p>
            <p class="scope-host mono" title={activeProfileHost}>
              {activeProfileHost}
            </p>
          </div>
          <div class="scope-actions">
            <button type="button" class="pill pill-sm" onClick={() => setEditingHost(null)}>
              {t('scopeGlobal')}
            </button>
            <button type="button" class="pill pill-sm pill-ghost" onClick={() => deleteProfile(activeProfileHost)}>
              {t('deleteProfile')}
            </button>
          </div>
        </div>
      ) : (
        host &&
        !excluded && (
          <div class="scope">
            <div class="seg" role="tablist" aria-label={t('currentSite')}>
              <button type="button" role="tab" aria-selected="true" class="seg-btn">
                {t('scopeGlobal')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected="false"
                class="seg-btn"
                onClick={() => createOrEditProfile(matchedProfileHost ?? host)}
              >
                {matchedProfileHost ? t('scopeSite') : t('createProfile')}
              </button>
            </div>
          </div>
        )
      )}

      <div class={off ? 'dim' : ''}>
        <Section title={t('colors')}>
          <Row label={t('changeColors')} id="ce">
            <Switch id="ce" checked={theme.colorsEnabled} onChange={(v) => updateTheme({ colorsEnabled: v }, 0)} />
          </Row>
          <div class={theme.colorsEnabled ? '' : 'dim'}>
            <Row label={t('background')} id="bg">
              <ColorInput id="bg" value={theme.background} def={refTheme.background} onChange={(v) => updateTheme({ background: v })} />
            </Row>
            <Row label={t('text')} id="fg">
              <ColorInput id="fg" value={theme.text} def={refTheme.text} onChange={(v) => updateTheme({ text: v })} />
            </Row>
            <Row label={t('selection')} id="sel">
              <Segmented<SelectionMode>
                id="sel"
                value={theme.selectionMode}
                options={[
                  { value: 'auto', label: t('auto') },
                  { value: 'custom', label: t('custom') },
                ]}
                onChange={(v) => updateTheme({ selectionMode: v }, 0)}
              />
            </Row>
            {theme.selectionMode === 'custom' && (
              <Row label={t('selectionColor')} id="selc">
                <ColorInput id="selc" value={theme.selection} def={refTheme.selection} onChange={(v) => updateTheme({ selection: v })} />
              </Row>
            )}
            <Row label={t('scrollbar')} id="sb">
              <Segmented<ScrollbarMode>
                id="sb"
                value={theme.scrollbarMode}
                options={[
                  { value: 'native', label: t('native') },
                  { value: 'auto', label: t('auto') },
                  { value: 'custom', label: t('custom') },
                ]}
                onChange={(v) => updateTheme({ scrollbarMode: v }, 0)}
              />
            </Row>
            {theme.scrollbarMode === 'custom' && (
              <Row label={t('scrollbarColor')} id="sbc">
                <ColorInput id="sbc" value={theme.scrollbar} def={refTheme.scrollbar} onChange={(v) => updateTheme({ scrollbar: v })} />
              </Row>
            )}
            <Row label={t('styleControls')} id="sc">
              <Switch id="sc" checked={theme.styleControls} onChange={(v) => updateTheme({ styleControls: v }, 0)} />
            </Row>
            <Row label={t('hideBackdrops')} id="hb">
              <Switch id="hb" checked={theme.hideBackdrops} onChange={(v) => updateTheme({ hideBackdrops: v }, 0)} />
            </Row>
          </div>
        </Section>

        <Section title={t('font')}>
          <Row label={t('changeFont')} id="fe">
            <Switch id="fe" checked={theme.fontEnabled} onChange={(v) => updateTheme({ fontEnabled: v }, 0)} />
          </Row>
          <Row
            label={t('fontName')}
            id="ff"
            hint={
              theme.fontEnabled &&
              theme.fontFamily && <span class={fontOk ? 'ok' : 'warn'}>{fontOk ? t('fontInstalled') : t('fontMissing')}</span>
            }
          >
            <input
              type="text"
              class="field"
              list="font-list"
              value={theme.fontFamily}
              disabled={!theme.fontEnabled}
              spellcheck={false}
              aria-labelledby="ff-label"
              style={{ fontFamily: `"${theme.fontFamily}", var(--font)` }}
              onInput={(e) => updateTheme({ fontFamily: e.currentTarget.value.replace(/["'\\;{}<>]/g, '').slice(0, 100) }, 500)}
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
                value={theme.textStroke}
                aria-labelledby="ts-label"
                onInput={(e) => updateTheme({ textStroke: Number(e.currentTarget.value) })}
              />
              <output class="mono">{theme.textStroke.toFixed(1)}</output>
            </div>
          </Row>
          <Row label={t('textCase')} id="tc">
            <Segmented<TextCase>
              id="tc"
              value={theme.textCase}
              options={[
                { value: 'none', label: 'Aa', title: t('caseNone'), raw: true },
                { value: 'lower', label: 'abc', title: t('caseLower'), raw: true },
                { value: 'upper', label: 'ABC', title: t('caseUpper'), raw: true },
              ]}
              onChange={(v) => updateTheme({ textCase: v }, 0)}
            />
          </Row>
        </Section>
      </div>

      <Section title={t('siteProfiles')} aside={<span class="count mono">{profileHosts.length}</span>}>
        <form class="add" onSubmit={addProfileForm}>
          <input
            type="text"
            class="field mono"
            placeholder="twitch.tv"
            value={newProfile}
            aria-label={t('addProfile')}
            spellcheck={false}
            onInput={(e) => setNewProfile(e.currentTarget.value)}
          />
          <button type="submit" class="pill">
            {t('add')}
          </button>
        </form>
        {profileHosts.length === 0 ? (
          <p class="empty">{t('noProfiles')}</p>
        ) : (
          <ul class="sites">
            {profileHosts.map((h) => {
              const p = s.profiles[h];
              const active = activeProfileHost === h;
              return (
                <li key={h} class={active ? 'is-active' : ''}>
                  <button
                    type="button"
                    class="site-pick mono"
                    title={t('editProfile', h)}
                    onClick={() => setEditingHost(active ? null : h)}
                  >
                    {h}
                  </button>
                  <div class="profile-item-actions">
                    <span
                      class="site-badge"
                      title={p.colorsEnabled ? p.background : t('off')}
                      style={{ backgroundColor: p.colorsEnabled ? p.background : 'transparent' }}
                    />
                    <button
                      type="button"
                      class="icon-btn"
                      aria-label={t('removeProfile', h)}
                      title={t('removeProfile', h)}
                      onClick={() => deleteProfile(h)}
                    >
                      <CloseIcon />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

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
                  onClick={() => updateGlobal({ excluded: s.excluded.filter((e) => e !== h) }, 0)}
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
