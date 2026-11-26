// =====================================================================
// api/authApi.js  -  login, logout, forgot password, profile, password.
//
// These keep the same "{ ok, ... }" reply style the old localStorage
// version had, so Login.jsx and Settings.jsx barely changed:
//     { ok: true, account }            success
//     { ok: false, locked, wait }      account locked for `wait` minutes
//     { ok: false, error }             anything else (error = message)
// =====================================================================
import { post, put, setToken, clearToken, ApiError } from "./client.js";

// Turn a thrown ApiError into the { ok: false, error } style
const fail = (err) => {
  if (err instanceof ApiError) return { ok: false, error: err.message, offline: err.status === 0 };
  throw err;
};

export async function login(email, password) {
  try {
    const { token, account } = await post("/auth/login", { email, password });
    setToken(token); // remember the token for all following calls
    return { ok: true, account };
  } catch (err) {
    if (err instanceof ApiError && err.data.locked) return { ok: false, locked: true, wait: err.data.wait };
    return fail(err);
  }
}

export async function logout() {
  try {
    await post("/auth/logout"); // writes the "Logout" audit line
  } catch {
    /* even if this fails we still log the user out locally */
  }
  clearToken();
}

export async function resetPasswordByEmail(email, newPassword) {
  try {
    await post("/auth/forgot-password", { email, newPassword });
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function saveProfile(patch) {
  try {
    const { account } = await put("/account/profile", patch);
    return { ok: true, account };
  } catch (err) {
    return fail(err);
  }
}

export async function changePassword(current, next) {
  try {
    await put("/account/password", { current, next });
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}
