/**
 * Session state for the web client.
 *
 * TEMPORARY: the server has no authentication routes yet (see #44 and #83).
 * Until then this store only keeps a flag in sessionStorage, so the protected
 * routes and the logout flow can be built and tested. #83 replaces the inside
 * of login()/logout() with real API calls; the interface stays the same.
 */
const STORAGE_KEY = 'hooked.session';

type Listener = () => void;

export interface AuthState {
  isAuthenticated: () => boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  subscribe: (listener: Listener) => () => void;
}

export function createAuth(storage: Storage = sessionStorage): AuthState {
  const listeners = new Set<Listener>();
  const notify = () => listeners.forEach((listener) => listener());

  return {
    isAuthenticated: () => storage.getItem(STORAGE_KEY) !== null,

    async login(username) {
      storage.setItem(STORAGE_KEY, JSON.stringify({ username }));
      notify();
    },

    logout() {
      storage.removeItem(STORAGE_KEY);
      notify();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const auth = createAuth();
