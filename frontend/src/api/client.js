// =====================================================================
// api/client.js  -  the ONE place that talks to the Express backend.
//
// Every other api/*.js file calls request(). It:
//   * adds the login token to every call
//   * turns error replies into a normal JS Error with a readable message
//   * tells App.jsx when the session is no longer valid (HTTP 401)
//
// The token lives only in memory (a variable), exactly like the old app
// where a page refresh meant "log in again".
// =====================================================================

// "/api" works in development because vite.config.js forwards it to
// http://localhost:5000. For a deployed site set VITE_API_URL instead.
const rawBase = (import.meta.env.VITE_API_URL || "/api").trim().replace(/\/+$/, "");
const BASE = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;

let token = null;
let onUnauthorized = () => {};

export const setToken = (t) => {
  token = t;
};
export const clearToken = () => {
  token = null;
};

// App.jsx registers a function here that sends the user back to Login
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

// An Error that also carries the HTTP status and any extra JSON fields
export class ApiError extends Error {
  constructor(message, status, data = {}) {
    super(message);
    this.status = status; // 0 = server could not be reached
    this.data = data; // e.g. { locked: true, wait: 5 }
  }
}

export async function request(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running (npm start in /backend)?", 0);
  }

  let data = {};
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON reply */
  }

  if (!res.ok) {
    // 401 while logged in = token expired or account disabled -> back to Login.
    // (A wrong password at the login screen has no token yet, so it is skipped.)
    if (res.status === 401 && token) {
      clearToken();
      onUnauthorized();
    }
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export const get = (path) => request("GET", path);
export const post = (path, body = {}) => request("POST", path, body);
export const put = (path, body) => request("PUT", path, body);
export const del = (path) => request("DELETE", path);
