import type { AuthService, Tokens } from './service';

type Listener = () => void;

/**
 * The signed-in state of the web client (docs/api.md, "Authentication"):
 *
 * - the access token lives in memory only, never in storage, so a script
 *   injected in the page cannot read it from there;
 * - the refresh token is an httpOnly cookie the browser sends to
 *   /auth/refresh, so after a reload `restore()` gets a new access token;
 * - concurrent refreshes share one request, because the server rotates the
 *   refresh token on every use and treats reuse as theft.
 */
export interface Session {
  readonly service: AuthService;
  isAuthenticated(): boolean;
  getAccessToken(): string | null;
  login(email: string, password: string): Promise<void>;
  /** Finishes a "Sign in with…" flow with the one-time code. */
  completeProviderSignIn(code: string): Promise<void>;
  /** Tries the refresh cookie once per page load. True if signed in. */
  restore(): Promise<boolean>;
  /** Gets a new access token. False if the refresh token is gone. */
  refresh(): Promise<boolean>;
  logout(): Promise<void>;
  subscribe(listener: Listener): () => void;
}

export function createSession(service: AuthService): Session {
  let accessToken: string | null = null;
  let triedRestore = false;
  let refreshing: Promise<boolean> | null = null;
  const listeners = new Set<Listener>();

  const set = (tokens: Tokens | null) => {
    accessToken = tokens?.accessToken ?? null;
    listeners.forEach((listener) => listener());
  };

  const refresh = () => {
    refreshing ??= service
      .refresh()
      .then((tokens) => {
        set(tokens);
        return true;
      })
      .catch(() => {
        set(null);
        return false;
      })
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  };

  return {
    service,
    isAuthenticated: () => accessToken !== null,
    getAccessToken: () => accessToken,

    async login(email, password) {
      set(await service.login(email, password));
      triedRestore = true;
    },

    async completeProviderSignIn(code) {
      set(await service.exchangeCode(code));
      triedRestore = true;
    },

    restore() {
      if (accessToken) return Promise.resolve(true);
      if (!triedRestore) {
        triedRestore = true;
        return refresh();
      }
      // A refresh may still be running for another caller: wait for it.
      return refreshing ?? Promise.resolve(false);
    },

    refresh,

    async logout() {
      set(null);
      triedRestore = true;
      await service.logout().catch(() => {});
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
