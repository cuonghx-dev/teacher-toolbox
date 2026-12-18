// Transport: google.script.run inside Apps Script, otherwise POST /api on the Node server.

/* global google */
const gas = typeof google !== 'undefined' && google.script && google.script.run;

export class ApiError extends Error {
  constructor(message, state) {
    super(message);
    this.state = state || null;
  }
}

function rawCall(action, payload) {
  if (gas) {
    return new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler((json) => {
          try {
            resolve(JSON.parse(json));
          } catch (e) {
            reject(e);
          }
        })
        .withFailureHandler((err) => reject(err))
        .api(action, payload);
    });
  }
  return fetch('api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': '1' },
    body: JSON.stringify({ action, payload }),
  }).then((r) => {
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  });
}

export async function call(action, payload = {}) {
  let env;
  try {
    env = await rawCall(action, payload);
  } catch {
    throw new ApiError('Mất kết nối. Vui lòng kiểm tra mạng và thử lại.');
  }
  if (!env.ok) throw new ApiError(env.error, env.state);
  return env.data;
}

const memoryStore = {};
export const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return memoryStore[k] ?? null;
    }
  },
  set(k, v) {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      memoryStore[k] = v;
    }
  },
};

export function getClientId() {
  const k = 'hop-qua-client-id';
  let id = store.get(k);
  if (!id) {
    id = 'c' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    store.set(k, id);
  }
  return id;
}

// Read ?page=admin from the real top-level URL (Apps Script runs the app in a sandboxed iframe).
export function getStartPage() {
  return new Promise((resolve) => {
    if (gas && google.script.url) {
      google.script.url.getLocation((loc) => resolve(loc?.parameter?.page || ''));
    } else {
      const q = new URLSearchParams(location.search);
      resolve(q.get('page') || (location.hash === '#admin' ? 'admin' : ''));
    }
  });
}
