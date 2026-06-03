import type { Product } from "./ProductDatabase";

export interface CartItem {
  product: Product;
  quantity: number;
  color?: string;
  size?: string;
}

class CartStore {
  items = $state<CartItem[]>([]);
  isOpen = $state(false);

  constructor() {
    // Restore from localStorage if in browser context
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("modus-cart");
      if (saved) {
        try {
          this.items = JSON.parse(saved);
          console.log("[Cart Store] Restored items:", this.items.length);
        } catch (e) {
          console.warn("[Cart Store] Failed to restore cart from localStorage:", e);
        }
      }
    }
  }

  save() {
    if (typeof window !== "undefined") {
      localStorage.setItem("modus-cart", JSON.stringify(this.items));
    }
  }

  add(product: Product, quantity = 1, color?: string, size?: string) {
    const existing = this.items.find(
      (item) =>
        item.product.id === product.id &&
        item.color === color &&
        item.size === size
    );

    if (existing) {
      existing.quantity += quantity;
    } else {
      // Svelte 5 tracks array pushes reactively on arrays defined as $state
      this.items.push({ product, quantity, color, size });
    }
    this.save();
    this.isOpen = true; // Slide open the cart drawer overlay automatically!
  }

  remove(id: string, color?: string, size?: string) {
    this.items = this.items.filter(
      (item) =>
        !(item.product.id === id && item.color === color && item.size === size)
    );
    this.save();
  }

  updateQuantity(id: string, quantity: number, color?: string, size?: string) {
    const item = this.items.find(
      (i) =>
        i.product.id === id &&
        i.color === color &&
        i.size === size
    );
    if (item) {
      item.quantity = Math.max(1, quantity);
      this.save();
    }
  }

  clear() {
    this.items = [];
    this.save();
  }

  // Reactive Svelte 5 getters
  get totalItems() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  get subtotal() {
    return this.items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  }
}

export const cart = new CartStore();
