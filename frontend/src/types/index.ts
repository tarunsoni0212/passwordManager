export interface VaultItem {
  id: string;
  title: string;
  encryptedData: string; // base64 AES-256-GCM ciphertext
  iv: string;            // base64 IV
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface DecryptedVaultItem extends VaultItem {
  username: string;
  password: string;
  url?: string;
  notes?: string;
}

export interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  email: string | null;
  userId: string | null;
  encryptionKey: CryptoKey | null; // derived in browser, never sent to server
}

export type Category = 'All' | 'Work' | 'Social' | 'Finance' | 'Personal';

export const CATEGORIES: Category[] = ['All', 'Work', 'Social', 'Finance', 'Personal'];

export const VAULT_CATEGORIES = ['Work', 'Social', 'Finance', 'Personal'] as const;
export type VaultCategory = typeof VAULT_CATEGORIES[number];
