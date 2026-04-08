import { create } from 'zustand';
import { DecryptedVaultItem } from '../types';

interface VaultStore {
  items: DecryptedVaultItem[];
  loading: boolean;

  setItems: (items: DecryptedVaultItem[]) => void;
  addItem: (item: DecryptedVaultItem) => void;
  updateItem: (id: string, item: DecryptedVaultItem) => void;
  removeItem: (id: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useVaultStore = create<VaultStore>((set) => ({
  items: [],
  loading: false,

  setItems: (items) => set({ items }),

  addItem: (item) =>
    set((state) => ({ items: [item, ...state.items] })),

  updateItem: (id, updatedItem) =>
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? updatedItem : item)),
    })),

  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    })),

  setLoading: (loading) => set({ loading }),
}));
