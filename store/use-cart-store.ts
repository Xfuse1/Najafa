import { create } from "zustand";

export type PaymentStatus = "idle" | "processing" | "succeeded" | "failed";

export interface CartState {
  amount: number;
  currency: string;
  status: PaymentStatus;
  setAmount: (amount: number) => void;
  setCurrency: (currency: string) => void;
  setStatus: (status: PaymentStatus) => void;
}

export const useCartStore = create<CartState>((set) => ({
  amount: 4999,
  currency: "usd",
  status: "idle",
  setAmount: (amount: number) => set({ amount }),
  setCurrency: (currency: string) =>
    set({ currency: currency.toLowerCase() }),
  setStatus: (status: PaymentStatus) => set({ status }),
}));
