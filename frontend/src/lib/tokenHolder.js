// Access tokens are kept in memory only (never localStorage/sessionStorage) —
// the refresh token is the one that's persisted, as an httpOnly cookie the
// backend sets, which JS can't read or steal via XSS. On page reload we lose
// this in-memory token and silently re-fetch one via POST /auth/refresh.
let accessToken = null;

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token;
}
