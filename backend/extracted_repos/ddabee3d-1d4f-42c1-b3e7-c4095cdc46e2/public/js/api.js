/**
 * api.js
 * Thin wrapper around fetch() that attaches the session token and
 * centralises error handling for the whole frontend.
 */
const API = (() => {
  const BASE = '/api';

  function getToken() {
    return sessionStorage.getItem('authToken');
  }
  function setToken(token) {
    sessionStorage.setItem('authToken', token);
  }
  function clearToken() {
    sessionStorage.removeItem('authToken');
  }

  async function request(method, path, body, isMultipart = false) {
    const headers = {};
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const opts = { method, headers };

    if (body !== undefined && body !== null) {
      if (isMultipart) {
        opts.body = body; // FormData - browser sets content-type
      } else {
        headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(body);
      }
    }

    const res = await fetch(BASE + path, opts);
    let data = null;
    try { data = await res.json(); } catch (_) { /* no body */ }

    if (!res.ok) {
      const message = (data && data.error) || `Request failed (${res.status})`;
      throw new Error(message);
    }
    return data;
  }

  return {
    getToken, setToken, clearToken,
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    postForm: (path, formData) => request('POST', path, formData, true)
  };
})();
