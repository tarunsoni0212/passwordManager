import { create } from 'zustand';

interface AuthStore {
  accessToken: string | null;
  refreshToken: string | null;
  email: string | null;
  userId: string | null;
  /**
   * The AES-256-GCM CryptoKey derived from the master password via PBKDF2.
   * This lives in memory ONLY — it is never persisted to localStorage or
   * sent over the network. If the page is refreshed the user must re-enter
   * their master password.
   */
  encryptionKey: CryptoKey | null;

  setAuth: (data: {
    accessToken: string;
    refreshToken: string;
    email: string;
    userId: string;
    encryptionKey: CryptoKey;
  }) => void;

  clearAuth: () => void;
}

/**
 * Persist non-sensitive auth data to localStorage so the user stays
 * "logged in" across page refreshes. The encryptionKey is intentionally
 * excluded — it must be re-derived from the master password each session.
 */
function loadFromStorage() {
  return {
    accessToken: localStorage.getItem('lockr_access_token') as string | null,
    refreshToken: localStorage.getItem('lockr_refresh_token') as string | null,
    email: localStorage.getItem('lockr_email') as string | null,
    userId: localStorage.getItem('lockr_user_id') as string | null,
  };
}

export const useAuthStore = create<AuthStore>((set) => ({
  ...loadFromStorage(),
  encryptionKey: null,

  setAuth: ({ accessToken, refreshToken, email, userId, encryptionKey }) => {
    // Persist tokens & identifiers (not the key).
    localStorage.setItem('lockr_access_token', accessToken);
    localStorage.setItem('lockr_refresh_token', refreshToken);
    localStorage.setItem('lockr_email', email);
    localStorage.setItem('lockr_user_id', userId);

    set({ accessToken, refreshToken, email, userId, encryptionKey });
  },

  clearAuth: () => {
    localStorage.removeItem('lockr_access_token');
    localStorage.removeItem('lockr_refresh_token');
    localStorage.removeItem('lockr_email');
    localStorage.removeItem('lockr_user_id');

    set({
      accessToken: null,
      refreshToken: null,
      email: null,
      userId: null,
      encryptionKey: null,
    });
  },
}));
