export const THEMES = [
  {
    id: 'sage',
    name: 'Sage',
    subtitle: 'Classic Forest & Gold',
    swatches: ['#294c40', '#dfbc72', '#f7f5ef'],
    darkSwatches: ['#4ade80', '#fbbf24', '#101714']
  },
  {
    id: 'ocean',
    name: 'Ocean',
    subtitle: 'Cobalt & Coastal Slate',
    swatches: ['#1b4d89', '#38bdf8', '#f0f4f8'],
    darkSwatches: ['#38bdf8', '#3b82f6', '#0b111e']
  },
  {
    id: 'sunset',
    name: 'Sunset',
    subtitle: 'Terracotta & Warm Amber',
    swatches: ['#b4431e', '#f59e0b', '#fcf5ee'],
    darkSwatches: ['#fb923c', '#fde047', '#180e0a']
  },
  {
    id: 'amethyst',
    name: 'Amethyst',
    subtitle: 'Royal Purple & Lavender',
    swatches: ['#6d28d9', '#c084fc', '#f7f4fb'],
    darkSwatches: ['#c084fc', '#e9d5ff', '#110b1a']
  },
  {
    id: 'emerald',
    name: 'Emerald',
    subtitle: 'Botanical & Vivid Mint',
    swatches: ['#047857', '#34d399', '#f0f8f4'],
    darkSwatches: ['#34d399', '#6ee7b7', '#091610']
  },
  {
    id: 'noir',
    name: 'Noir',
    subtitle: 'Monochrome & Obsidian',
    swatches: ['#18181b', '#71717a', '#f4f4f6'],
    darkSwatches: ['#f4f4f5', '#a1a1aa', '#09090b']
  }
];

const THEME_STORAGE_KEY = 'wordscore_theme';
const MODE_STORAGE_KEY = 'wordscore_mode';

export function getSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && THEMES.some(t => t.id === saved)) return saved;
  } catch {}
  return 'ocean';
}

export function getSavedMode() {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {}
  return 'light';
}

export function resolveEffectiveMode(mode) {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function applyTheme(themeId, mode) {
  const effectiveMode = resolveEffectiveMode(mode);
  const root = document.documentElement;
  
  root.setAttribute('data-theme', themeId);
  root.setAttribute('data-mode', effectiveMode);
  
  // Save preferences
  try {
    localStorage.setItem(THEME_STORAGE_KEY, themeId);
    localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {}

  // Update theme meta color tag
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    const activeThemeObj = THEMES.find(t => t.id === themeId) || THEMES[0];
    const bgColor = effectiveMode === 'dark' ? activeThemeObj.darkSwatches[2] : activeThemeObj.swatches[2];
    metaTheme.setAttribute('content', bgColor);
  }
}

export function initTheme() {
  const theme = getSavedTheme();
  const mode = getSavedMode();
  applyTheme(theme, mode);
  
  if (typeof window !== 'undefined' && window.matchMedia) {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (getSavedMode() === 'system') {
        applyTheme(getSavedTheme(), 'system');
      }
    };
    if (media.addEventListener) {
      media.addEventListener('change', listener);
    } else if (media.addListener) {
      media.addListener(listener);
    }
  }
  
  return { theme, mode };
}
