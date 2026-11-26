// =====================================================================
// utils/passwordPolicy.js  -  checks a new password against the rules
// saved in the settings table (min length, number, uppercase, symbol).
// The React app shows the same rules live; the server re-checks them so
// nobody can skip the rules by calling the API directly.
// =====================================================================
export function passwordProblems(pw, sec) {
  const problems = [];
  if (pw.length < sec.minLength) problems.push(`at least ${sec.minLength} characters`);
  if (sec.requireNumber && !/\d/.test(pw)) problems.push("one number (0-9)");
  if (sec.requireUpper && !/[A-Z]/.test(pw)) problems.push("one uppercase letter (A-Z)");
  if (sec.requireSymbol && !/[^A-Za-z0-9]/.test(pw)) problems.push("one symbol (@, #, !)");
  return problems; // empty array = password is fine
}
