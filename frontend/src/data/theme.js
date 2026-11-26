// Dark / Light mode + Theme color. Browser e save thake.

export const THEME_COLORS = {
  cyan: { label: "Cyan", accent: "#06b6d4", accent2: "#2563eb", deep: "#0e7490", deep2: "#0b5a78", on: "#04202a" },
  blue: { label: "Blue", accent: "#3b82f6", accent2: "#1d4ed8", deep: "#1d4ed8", deep2: "#1e40af", on: "#ffffff" },
  green: { label: "Green", accent: "#10b981", accent2: "#047857", deep: "#047857", deep2: "#065f46", on: "#052e16" },
  purple: { label: "Purple", accent: "#8b5cf6", accent2: "#6d28d9", deep: "#6d28d9", deep2: "#5b21b6", on: "#ffffff" },
  pink: { label: "Pink", accent: "#ec4899", accent2: "#be185d", deep: "#be185d", deep2: "#9d174d", on: "#ffffff" },
  orange: { label: "Orange", accent: "#f97316", accent2: "#c2410c", deep: "#c2410c", deep2: "#9a3412", on: "#1c0a02" },
};

const KEY = "sp_theme";
const DEFAULT = { mode: "dark", color: "cyan" };

export const loadTheme = () => {
  try {
    const t = JSON.parse(localStorage.getItem(KEY));
    if (t && (t.mode === "dark" || t.mode === "light") && THEME_COLORS[t.color]) return t;
  } catch {
    /* ignore */
  }
  return DEFAULT;
};

export const applyTheme = (theme) => {
  const c = THEME_COLORS[theme.color] || THEME_COLORS.cyan;
  const root = document.documentElement;
  root.dataset.theme = theme.mode;
  root.style.setProperty("--accent", c.accent);
  root.style.setProperty("--accent-2", c.accent2);
  root.style.setProperty("--accent-deep", c.deep);
  root.style.setProperty("--accent-deep2", c.deep2);
  root.style.setProperty("--on-accent", c.on);
};

export const saveTheme = (theme) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(theme));
  } catch {
    /* ignore */
  }
  applyTheme(theme);
};