import { create } from "zustand";
import type { CartItem } from "../types";
import { getQuantityPrice } from "../types/getQuantityPrice";

function isChristmasProduct(item: CartItem): boolean {
  return (
    item.product.id === "KT.JUL01" ||
    item.product.id === "KT.JUL02"
  );
}


  function updateKTPrices(items: CartItem[]): CartItem[] {
  const totalKTQuantity = items
    .filter(isChristmasProduct)
    .reduce((sum, item) => sum + item.quantity, 0);

  return items.map((item) => {
    if (!isChristmasProduct(item)) {
      return {
        ...item,
        total_price: item.unit_price * item.quantity,
      };
    }

    const unitPrice = getQuantityPrice(
      item.product,
      totalKTQuantity,
    );

    return {
      ...item,
      unit_price: unitPrice,
      total_price: unitPrice * item.quantity,
    };
  });
}

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (item: CartItem) => void;
  updateQuantity: (item: CartItem, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  totalWeight: () => number;
  discountCode: string | null;
  setDiscountCode: (code: string | null) => void;
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  discountCode: null,
  setDiscountCode: (code) => set({ discountCode: code }),

  addItem: (newItem) => {
    set((state) => {
      const existing = state.items.find(
        (item) =>
          item.product.id === newItem.product.id &&
          item.variant_id === newItem.variant_id &&
          JSON.stringify(item.selected_options) ===
            JSON.stringify(newItem.selected_options) &&
          JSON.stringify(item.custom_texts) ===
            JSON.stringify(newItem.custom_texts) &&
          item.additional_requests === newItem.additional_requests &&
          item.selected_background_color?.id ===
            newItem.selected_background_color?.id &&
          item.selected_print_color?.id === newItem.selected_print_color?.id &&
          item.custom_photo === undefined &&
newItem.custom_photo === undefined &&
(!item.custom_photos || item.custom_photos.length === 0) &&
(!newItem.custom_photos || newItem.custom_photos.length === 0) &&
item.custom_sketch === undefined &&
newItem.custom_sketch === undefined,
      );

      if (existing) {
        const updatedItems = state.items.map((item) =>
          item === existing
            ? { ...item, quantity: item.quantity + newItem.quantity }
            : item,
        );

        return {
          items: updateKTPrices(updatedItems),
        };
      }

      return {
        items: updateKTPrices([
          ...state.items,
          {
            ...newItem,
            cart_item_id: crypto.randomUUID(),
          },
        ]),
      };
    });
  },

  removeItem: (itemToRemove) => {
    set((state) => ({
      items: updateKTPrices(
        state.items.filter((item) => item !== itemToRemove),
      ),
    }));
  },

  updateQuantity: (itemToUpdate, quantity) => {
    set((state) => ({
      items: updateKTPrices(
        state.items.map((item) =>
          item === itemToUpdate ? { ...item, quantity } : item,
        ),
      ),
    }));
  },

  clearCart: () =>
    set({
      items: [],
      discountCode: null,
    }),

  getTotalPrice: () => {
    return get().items.reduce(
      (sum, item) => sum + item.unit_price * item.quantity,
      0,
    );
  },

  getTotalItems: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0);
  },

  totalWeight: () => {
    return get().items.reduce((sum, item) => {
      const selectedVariant = item.product.variants?.find(
        (variant) => variant.id === item.variant_id,
      );

      const itemWeight = selectedVariant?.weight ?? item.product.weight;

      return sum + itemWeight * item.quantity;
    }, 0);
  },
}));
