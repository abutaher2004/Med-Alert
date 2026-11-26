// =====================================================================
// data/auth.js  -  small PURE helpers for the login / settings screens.
//
// BEFORE: this file also stored users, passwords, login history and the
//         audit log in localStorage.
// NOW:    all of that lives in PostgreSQL behind the Express API (see src/api/).
//         What is left here are helpers that need no server at all.
// =====================================================================

// Used until the real values arrive from the database (settings table)
export const DEFAULT_SECURITY = {
  sessionTimeout: 30, // minutes, 0 = off
  minLength: 8,
  requireNumber: true,
  requireUpper: false,
  requireSymbol: false,
  maxAttempts: 5, // wrong logins before the account is blocked
  lockMinutes: 5, // how long the block lasts
};

export const isEmail = (v) => /^\S+@\S+\.\S+$/.test(String(v).trim());

// The user object the app uses (the API sends `account`, this reshapes it)
export const toUser = (acc) => ({
  username: acc.username,
  name: acc.fullName?.trim() || acc.username,
  role: acc.role,
  // extra fields so Settings > Profile can fill its form without another call
  fullName: acc.fullName || "",
  email: acc.email || "",
  phone: acc.phone || "",
});

/* ================= Password rules + strength ================= */
export const policyRules = (pw, sec = DEFAULT_SECURITY) => {
  const rules = [{ ok: pw.length >= sec.minLength, label: `At least ${sec.minLength} characters` }];
  if (sec.requireNumber) rules.push({ ok: /\d/.test(pw), label: "One number (0-9)" });
  if (sec.requireUpper) rules.push({ ok: /[A-Z]/.test(pw), label: "One uppercase letter (A-Z)" });
  if (sec.requireSymbol) rules.push({ ok: /[^A-Za-z0-9]/.test(pw), label: "One symbol (@, #, !)" });
  return rules;
};

// 0..4
export const passwordStrength = (pw) => {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 4);
};
