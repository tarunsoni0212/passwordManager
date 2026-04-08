import client from './client';

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  email: string;
  userId: string;
}

export interface RegisterResponse {
  message: string;
  userId: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

/**
 * Register a new user.
 * Note: only the master password (which will be bcrypt-hashed server-side)
 * is sent — the encryption key is never transmitted.
 */
export async function register(
  email: string,
  password: string
): Promise<RegisterResponse> {
  const response = await client.post<RegisterResponse>('/auth/register', {
    email,
    password,
  });
  return response.data;
}

/**
 * Authenticate with email + master password.
 * Returns JWT access + refresh tokens.
 */
export async function login(
  email: string,
  password: string
): Promise<LoginResponse> {
  const response = await client.post<LoginResponse>('/auth/login', {
    email,
    password,
  });
  return response.data;
}

/**
 * Use a refresh token to obtain a new access/refresh token pair.
 */
export async function refreshTokens(
  refreshToken: string
): Promise<RefreshResponse> {
  const response = await client.post<RefreshResponse>('/auth/refresh', {
    refreshToken,
  });
  return response.data;
}
