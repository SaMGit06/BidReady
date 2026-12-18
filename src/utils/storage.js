const PROFILE_KEY = 'bidready_business_profile_v1';
const TENDERS_KEY = 'bidready_tenders_v1';
const THEME_KEY = 'bidready_theme';

export const DEFAULT_BUSINESS_PROFILE = {
  businessName: '',
  businessType: 'Private Limited Company (MSME)',
  gstRegistered: 'Yes',
  gstNumber: '',
  udyamRegistered: 'Yes',
  udyamNumber: '',
  yearsExperience: '',
  annualTurnoverLakhs: '',
  previousExperience: '',
  certificates: [],
  technicalCapabilities: '',
  updatedAt: null,
};

export function loadBusinessProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_BUSINESS_PROFILE;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_BUSINESS_PROFILE, ...parsed };
  } catch {
    return DEFAULT_BUSINESS_PROFILE;
  }
}

export function saveBusinessProfile(profile) {
  const next = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
  return next;
}

export function loadTenders() {
  try {
    const raw = localStorage.getItem(TENDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Purge any legacy demonstration sample items if present in localStorage
    const liveOnly = parsed.filter(
      (t) => t && !t.isSample && t.analysisMode !== 'demo_sample' && t.analysisMode !== 'demo'
    );
    if (liveOnly.length !== parsed.length) {
      localStorage.setItem(TENDERS_KEY, JSON.stringify(liveOnly));
    }
    return liveOnly;
  } catch {
    return [];
  }
}

export function saveTenders(tenders) {
  localStorage.setItem(TENDERS_KEY, JSON.stringify(tenders));
}

export function clearTendersStorage() {
  localStorage.setItem(TENDERS_KEY, JSON.stringify([]));
  return [];
}

export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function persistTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
