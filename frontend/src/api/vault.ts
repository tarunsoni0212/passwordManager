import client from './client';
import { VaultItem } from '../types';

export interface CreateVaultItemPayload {
  title: string;
  encryptedData: string;
  iv: string;
  category: string;
}

export interface UpdateVaultItemPayload {
  title?: string;
  encryptedData?: string;
  iv?: string;
  category?: string;
}

/**
 * Fetch all vault items for the authenticated user.
 * Items are returned encrypted — decryption happens client-side.
 */
export async function fetchVaultItems(): Promise<VaultItem[]> {
  const response = await client.get<VaultItem[]>('/vault/');
  return response.data;
}

/**
 * Create a new vault item. The encryptedData and iv must already be
 * encrypted client-side before calling this function.
 */
export async function createVaultItem(
  item: CreateVaultItemPayload
): Promise<VaultItem> {
  const response = await client.post<VaultItem>('/vault/', item);
  return response.data;
}

/**
 * Update an existing vault item by ID.
 */
export async function updateVaultItem(
  id: string,
  item: UpdateVaultItemPayload
): Promise<VaultItem> {
  const response = await client.put<VaultItem>(`/vault/${id}`, item);
  return response.data;
}

/**
 * Delete a vault item by ID.
 */
export async function deleteVaultItem(id: string): Promise<void> {
  await client.delete(`/vault/${id}`);
}
