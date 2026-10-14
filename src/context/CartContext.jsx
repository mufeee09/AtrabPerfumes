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
      const existingIndex = prevCart.findIndex((item) => item.id === itemKey);
      if (existingIndex > -1) {
        const updated = [...prevCart];
        updated[existingIndex].quantity += quantity;
        return updated;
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
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newId = `${item.productId}-${newVolume.label}`;
          return {
            ...item,
            id: newId,
            selectedVolume: newVolume,
          };
        }
        return item;
      })
    );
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
