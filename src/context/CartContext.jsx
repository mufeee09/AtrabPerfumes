import React, { createContext, useContext, useState, useEffect } from "react";

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem("atrab_cart");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [toastMessage, setToastMessage] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem("atrab_cart", JSON.stringify(cart));
    } catch (e) {
      console.error("Could not persist cart:", e);
    }
  }, [cart]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const addToCart = (product, selectedVolume, quantity = 1) => {
    const vol = selectedVolume || product.volumeOptions[1] || product.volumeOptions[0];
    const itemKey = `${product.id}-${vol.label}`;

    setCart((prevCart) => {
      const exists = prevCart.some((item) => item.id === itemKey);
      if (exists) {
        // Return NEW item objects (never mutate state) — StrictMode runs this
        // updater twice in development, so mutation would add the quantity twice.
        return prevCart.map((item) =>
          item.id === itemKey ? { ...item, quantity: item.quantity + quantity } : item
        );
      } else {
        return [
          ...prevCart,
          {
            id: itemKey,
            productId: product.id,
            product,
            selectedVolume: vol,
            quantity,
          },
        ];
      }
    });

    showToast(`Added ${product.name} (${vol.label}) to your flacon bag ✨`);
  };

  const updateQuantity = (id, newQty) => {
    if (newQty <= 0) {
      removeFromCart(id);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: newQty } : item))
    );
  };

  const updateVolume = (id, newVolume) => {
    setCart((prev) => {
      const current = prev.find((item) => item.id === id);
      if (!current) return prev;
      const newId = `${current.productId}-${newVolume.label}`;
      if (newId === id) return prev;

      const target = prev.find((item) => item.id === newId);
      if (target) {
        // That size is already in the bag — merge the quantities into one row
        return prev
          .filter((item) => item.id !== id)
          .map((item) =>
            item.id === newId ? { ...item, quantity: item.quantity + current.quantity } : item
          );
      }
      return prev.map((item) =>
        item.id === id ? { ...item, id: newId, selectedVolume: newVolume } : item
      );
    });
  };

  const removeFromCart = (id) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const cartTotal = cart.reduce(
    (total, item) => total + item.selectedVolume.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        updateQuantity,
        updateVolume,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal,
        toastMessage,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
