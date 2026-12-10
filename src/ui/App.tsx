import { useEffect, useMemo, useState } from 'react';
import { GOLD_LAYERS, PATHS, RULES, RULES_CHECKED_ON } from '../data';
import { EMPTY_PROFILE, type Profile } from '../engine/profile';
import { nextPromotion } from '../engine/promotions';
import { buildPlan } from '../engine/plan';
import { recommend } from '../engine/recommend';
import { LANGS, type Lang, type Source } from '../engine/rules';
import { formatNumber } from '../i18n/explain';
import { STRINGS } from '../i18n/strings';
import { GoalSection, GoldSection, OrderSection, SourcesSection, TipSection } from './Plan';
import { ProfileForm } from './ProfileForm';
import { clearProfile, loadLang, loadProfile, saveLang, saveProfile } from './storage';

const REPO_URL = 'https://github.com/Guitts8/slayerGuide';

function allSources(): Source[] {
  const byUrl = new Map<string, Source>();
  const add = (sources: readonly Source[]) => sources.forEach((source) => byUrl.set(source.url, source));
  RULES.forEach((rule) => add(rule.sources));
  Object.values(PATHS).forEach((steps) => steps.forEach((step) => add(step.sources)));
  GOLD_LAYERS.forEach((layer) => add(layer.sources));
  return [...byUrl.values()].sort((a, b) => a.url.localeCompare(b.url));
}

const SOURCES = allSources();

export function App() {
  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [lang, setLang] = useState<Lang>(loadLang);
  // Remounting the form on reset clears local field state such as the ATK scale.
  const [formKey, setFormKey] = useState(0);
  const s = STRINGS[lang];

  useEffect(() => saveProfile(profile), [profile]);
  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    document.title = s.appTitle;
  }, [lang, s.appTitle]);

  const plan = useMemo(() => buildPlan(profile, recommend(profile, RULES)), [profile]);
  const ready = profile.level !== null && profile.stage !== null;
  const next = nextPromotion(profile.promotion);

  function reset() {
    if (!window.confirm(s.resetConfirm)) return;
    clearProfile();
    setProfile(EMPTY_PROFILE);
    setFormKey((key) => key + 1);
  }

  const metaValue = (value: number | null) => (value === null ? s.meta.notSet : formatNumber(value, lang));

  return (
    <>
      <header className="doc-header">
        <div className="brand-row">
          <span className="brand">
            <span className="sq" aria-hidden="true" />
            slayerGuide
          </span>
          <span className="label">{s.docType}</span>
          <div className="lang" role="group" aria-label={s.language}>
            {LANGS.map((option) => (
              <button key={option} type="button" aria-pressed={lang === option} onClick={() => setLang(option)}>
                {option.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <h1>{s.appTitle}</h1>
        <p className="tagline">{s.tagline}</p>
        <dl className="meta">
          <div>
            <dt>{s.meta.promotion}</dt>
            <dd>
              {profile.promotion}
              {next && ` → ${next.name}`}
            </dd>
          </div>
          <div>
            <dt>{s.meta.stage}</dt>
            <dd>{metaValue(profile.stage)}</dd>
          </div>
          <div>
            <dt>{s.meta.level}</dt>
            <dd>{metaValue(profile.level)}</dd>
          </div>
          <div>
            <dt>{s.meta.forYou}</dt>
            <dd>{plan.steps.length}</dd>
          </div>
        </dl>
      </header>

      <main className="layout">
        <aside className="form-column">
          <ProfileForm key={formKey} profile={profile} lang={lang} onChange={setProfile} />
          <div className="form-actions">
            <button type="button" className="button" onClick={reset}>
              {s.reset}
            </button>
            <p className="help">{s.savedLocally}</p>
          </div>
        </aside>

        <div className="plan" id="plan">
          <p className="plan-title label">{s.results}</p>
          {!ready && <p className="note">{s.resultsEmpty}</p>}
          {/* Section numbers stay fixed so a step can be cited ("see 3.2"). */}
          <OrderSection plan={plan} profile={profile} paths={PATHS} lang={lang} />
          <GoalSection profile={profile} plan={plan} lang={lang} />
          <GoldSection profile={profile} layers={GOLD_LAYERS} lang={lang} />
          <TipSection number={4} title={s.priorities.routine} matches={plan.routine} lang={lang} />
          <TipSection number={5} title={s.priorities.info} matches={plan.info} lang={lang} />
          <TipSection number={6} title={s.generalTitle} matches={plan.general} lang={lang} folded />
          <SourcesSection number={7} sources={SOURCES} lang={lang} />
        </div>
      </main>

      <a className="jump-bar" href="#plan">
        <span className="mono">{String(plan.steps.length).padStart(2, '0')}</span>
        <span className="label">{s.meta.forYou}</span>
        <span className="jump-text">{s.showResults} ↓</span>
      </a>

      <footer className="doc-footer">
        <p>{s.footer.disclaimer}</p>
        <p>
          {s.footer.checked(RULES_CHECKED_ON)}{' '}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            {s.footer.code}
          </a>
        </p>
      </footer>
    </>
  );
}
