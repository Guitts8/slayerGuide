import { useEffect, useMemo, useState } from 'react';
import { RULES, RULES_CHECKED_ON } from '../data';
import { EMPTY_PROFILE, type Profile } from '../engine/profile';
import { recommend } from '../engine/recommend';
import { LANGS, type Lang } from '../engine/rules';
import { STRINGS } from '../i18n/strings';
import { ProfileForm } from './ProfileForm';
import { Results } from './Results';
import { clearProfile, loadLang, loadProfile, saveLang, saveProfile } from './storage';

const REPO_URL = 'https://github.com/Guitts8/slayerGuide';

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

  const matches = useMemo(() => recommend(profile, RULES), [profile]);
  const ready = profile.level !== null && profile.stage !== null;

  function reset() {
    if (!window.confirm(s.resetConfirm)) return;
    clearProfile();
    setProfile(EMPTY_PROFILE);
    setFormKey((key) => key + 1);
  }

  return (
    <>
      <header className="top">
        <div>
          <h1>{s.appTitle}</h1>
          <p className="tagline">{s.tagline}</p>
        </div>
        <div className="lang" role="group" aria-label={s.language}>
          {LANGS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={lang === option}
              onClick={() => setLang(option)}
            >
              {option.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <main className="layout">
        <section className="form-column" aria-label={s.profileTitle}>
          <ProfileForm key={formKey} profile={profile} lang={lang} onChange={setProfile} />
          <div className="form-actions">
            <a className="button primary jump" href="#results">
              {s.showResults}
            </a>
            <button type="button" className="button" onClick={reset}>
              {s.reset}
            </button>
            <p className="help">{s.savedLocally}</p>
          </div>
        </section>
        <Results matches={matches} lang={lang} ready={ready} />
      </main>

      <footer className="bottom">
        <p>{s.footer.disclaimer}</p>
        <p>
          {s.footer.rulesFrom} {s.footer.checked(RULES_CHECKED_ON)}
        </p>
        <p>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
            {s.footer.code}
          </a>
        </p>
      </footer>
    </>
  );
}
