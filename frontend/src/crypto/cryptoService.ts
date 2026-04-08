/**
 * Client-side cryptography using the Web Crypto API.
 * The master password never leaves the browser — only a bcrypt-hashable
 * version is sent to the server for authentication.
 * The AES-256-GCM encryption key is derived in-browser via PBKDF2 and
 * kept only in memory (never persisted to localStorage or sent over the wire).
 */

const PBKDF2_ITERATIONS = 310_000;
const KEY_LENGTH_BITS = 256;

/**
 * Derive an AES-256-GCM CryptoKey from the master password using PBKDF2.
 * @param masterPassword  The user's master password (plaintext).
 * @param salt            A 16-byte Uint8Array salt (store/derive deterministically per user).
 */
export async function deriveKey(
  masterPassword: string,
  salt: Uint8Array<ArrayBuffer>
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(masterPassword),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: KEY_LENGTH_BITS },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Generate a cryptographically random 16-byte salt and return it as a base64 string.
 */
export async function generateSalt(): Promise<string> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  return bufferToBase64(salt);
}

/**
 * Convert a base64 string to a Uint8Array.
 */
export function base64ToBuffer(base64: string): Uint8Array<ArrayBuffer> {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes as Uint8Array<ArrayBuffer>;
}

/**
 * Convert a Uint8Array to a base64 string.
 */
export function bufferToBase64(buffer: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < buffer.byteLength; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  return window.btoa(binary);
}

/**
 * Encrypt a plain object to { encryptedData, iv } — both base64-encoded.
 * A fresh 12-byte IV is generated for every encryption.
 */
export async function encrypt(
  key: CryptoKey,
  plaintext: object
): Promise<{ encryptedData: string; iv: string }> {
  const enc = new TextEncoder();
  const encoded = enc.encode(JSON.stringify(plaintext));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return {
    encryptedData: bufferToBase64(new Uint8Array(ciphertext)),
    iv: bufferToBase64(iv),
  };
}

/**
 * Decrypt base64-encoded encryptedData + iv back to the original typed object.
 */
export async function decrypt<T>(
  key: CryptoKey,
  encryptedData: string,
  iv: string
): Promise<T> {
  const ciphertextBytes = base64ToBuffer(encryptedData);
  const ivBytes = base64ToBuffer(iv);

  const plaintext = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    ciphertextBytes
  );

  const dec = new TextDecoder();
  return JSON.parse(dec.decode(plaintext)) as T;
}

/**
 * Derive a deterministic salt from the user's email so the same key is
 * re-derived on every login without storing the salt server-side.
 * We hash the email with SHA-256 and take the first 16 bytes.
 */
export async function deriveSaltFromEmail(email: string): Promise<Uint8Array<ArrayBuffer>> {
  const enc = new TextEncoder();
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', enc.encode(email.toLowerCase().trim()));
  return new Uint8Array(hashBuffer).slice(0, 16) as Uint8Array<ArrayBuffer>;
}

/**
 * Generate a strong random password of the given length using printable ASCII
 * characters drawn from window.crypto.getRandomValues.
 */
export function generateStrongPassword(length = 20): string {
  const charset =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+[]{}|;:,.<>?';
  const randomValues = window.crypto.getRandomValues(new Uint8Array(length * 2));
  let result = '';
  for (let i = 0; i < randomValues.length && result.length < length; i++) {
    const index = randomValues[i] % charset.length;
    result += charset[index];
  }
  return result.slice(0, length);
}

/**
 * Score a password 0–4:
 *   0 = very weak, 1 = weak, 2 = fair, 3 = strong, 4 = very strong
 */
export function scorePassword(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 14) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;
  return Math.min(4, score);
}
