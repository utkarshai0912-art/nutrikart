import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { trackEvent } from '../lib/analytics';
import { apiFetch } from '../lib/api';
import type { CartSummary } from '../types';

interface CartContextValue {
  cart: CartSummary | null;
  loading: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addItem: (variantId: string, quantity?: number) => Promise<void>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiFetch<CartSummary>('/api/cart');
      setCart(data);
    } catch {
      // ignore initial error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const addItem = async (variantId: string, quantity = 1) => {
    const data = await apiFetch<CartSummary>('/api/cart/items', {
      method: 'POST',
      bodyJson: { variantId, quantity },
    });
    setCart(data);
    setDrawerOpen(true);
    trackEvent('add_to_cart', window.location.pathname, { variantId, quantity });
  };

  const updateItem = async (itemId: string, quantity: number) => {
    const data = await apiFetch<CartSummary>(`/api/cart/items/${itemId}`, {
      method: 'PATCH',
      bodyJson: { quantity },
    });
    setCart(data);
  };

  const removeItem = async (itemId: string) => {
    const data = await apiFetch<CartSummary>(`/api/cart/items/${itemId}`, {
      method: 'DELETE',
    });
    setCart(data);
  };

  const applyCoupon = async (code: string) => {
    const data = await apiFetch<CartSummary>('/api/cart/coupon', {
      method: 'POST',
      bodyJson: { code },
    });
    setCart(data);
  };

  const removeCoupon = async () => {
    const data = await apiFetch<CartSummary>('/api/cart/coupon', {
      method: 'DELETE',
    });
    setCart(data);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        setDrawerOpen,
        refreshCart,
        addItem,
        updateItem,
        removeItem,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
