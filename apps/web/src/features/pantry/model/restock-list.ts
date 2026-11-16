import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface RestockItem {
  ingredientId: string;
  name: string;
  unit: string;
  quantity: number;
}

interface RestockListState {
  items: RestockItem[];
  addItem: (item: Omit<RestockItem, "quantity"> & { quantity?: number }) => void;
  removeItem: (ingredientId: string) => void;
  clear: () => void;
}

export const useRestockList = create<RestockListState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const quantity = item.quantity ?? 1;
          const existing = state.items.find(
            (candidate) => candidate.ingredientId === item.ingredientId,
          );
          if (existing) {
            return {
              items: state.items.map((candidate) =>
                candidate.ingredientId === item.ingredientId
                  ? { ...candidate, quantity: candidate.quantity + quantity }
                  : candidate,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity }] };
        }),
      removeItem: (ingredientId) =>
        set((state) => ({
          items: state.items.filter((item) => item.ingredientId !== ingredientId),
        })),
      clear: () => set({ items: [] }),
    }),
    { name: "cookcook-restock-list" },
  ),
);
