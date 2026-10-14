// Razorpay Checkout Integration Helper

export const triggerRazorpayCheckout = ({
  items = [],
  totalAmount = 0,
  description = "Atrab Aromatics Haute Parfumerie Purchase",
  onSuccess = () => {},
}) => {
  const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_XAnh6Ke2yX4ELs";

  if (typeof window === "undefined" || !window.Razorpay) {
    alert("Razorpay payment gateway is loading or unavailable. Please check your internet connection.");
    return;
  }

  const amountInPaise = Math.round(totalAmount * 100);

  const options = {
    key: keyId,
    amount: amountInPaise,
    currency: "INR",
    name: "Atrab Aromatics",
    description: description,
    image: "/logos/logo.png",
    handler: function (response) {
      alert(`Payment Successful!\nPayment ID: ${response.razorpay_payment_id}\nThank you for choosing Atrab Aromatics.`);
      onSuccess(response);
    },
    prefill: {
      name: "",
      email: "",
      contact: "",
    },
    notes: {
      itemsSummary: items.map((i) => `${i.name} (${i.selectedVolume?.label || i.selectedVolume} x${i.quantity})`).join(", "),
    },
    theme: {
      color: "#c6a052", // atrab-gold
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
