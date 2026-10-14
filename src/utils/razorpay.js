// Razorpay Checkout Integration Helper

export const triggerRazorpayCheckout = (product, selectedVolume = "50ml") => {
  const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_XAnh6Ke2yX4ELs";
  const price = product.pricing?.[selectedVolume] || product.price;

  if (typeof window === "undefined" || !window.Razorpay) {
    alert("Razorpay payment gateway is loading or unavailable. Please check your internet connection.");
    return;
  }

  const options = {
    key: keyId,
    amount: Math.round(price * 100), // In paise
    currency: "INR",
    name: "Atrab Aromatics",
    description: `Purchase of ${product.title} (${selectedVolume})`,
    image: "/logos/logo.png",
    handler: function (response) {
      alert(`Payment Successful!\nPayment ID: ${response.razorpay_payment_id}\nThank you for choosing Atrab Aromatics.`);
    },
    prefill: {
      name: "",
      email: "",
      contact: "",
    },
    notes: {
      productId: product.id,
      productTitle: product.title,
      volume: selectedVolume,
    },
    theme: {
      color: "#D4AF37", // atrab-gold
    },
  };

  try {
    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", function (response) {
      alert(`Payment Failed: ${response.error.description}`);
    });
    rzp.open();
  } catch (err) {
    console.error("Razorpay initiation error:", err);
    alert("Could not initialize payment. Please try again.");
  }
};
