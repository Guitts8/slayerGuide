import { EMPTY_PROFILE, parseProfile, type Profile } from '../engine/profile';
import { LANGS, type Lang } from '../engine/rules';

const PROFILE_KEY = 'slayerGuide.profile.v1';
const LANG_KEY = 'slayerGuide.lang';

// Storage can throw (private mode, blocked cookies) or hold data from an older
// version; either way the app falls back to defaults instead of breaking.
export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw === null ? EMPTY_PROFILE : parseProfile(JSON.parse(raw));
  } catch {
    return EMPTY_PROFILE;
  }
}

export function saveProfile(profile: Profile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Not saving is acceptable: the page still works for this visit.
  }
}

export function clearProfile(): void {
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

export function loadLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if ((LANGS as readonly (string | null)[]).includes(saved)) return saved as Lang;
  } catch {
    // Fall through to the browser language.
  }
  return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // The choice simply will not persist.
  }
}
