// Razorpay Checkout Integration Helper
import { CLOUDINARY_DEFAULT_LOGO } from "./cloudinary";

/**
 * Retrieves the live customer website header logo from local site content
 * or falls back to the default Cloudinary logo.
 */
export function getCustomerHeaderLogo() {
  try {
    const saved = localStorage.getItem("atrab_site_content");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.header?.logo && parsed.header.logo !== "/logos/logo.png") {
        return parsed.header.logo;
      }
    }
  } catch (e) {
    console.warn("Could not retrieve customer header logo:", e);
  }
  return CLOUDINARY_DEFAULT_LOGO;
}

export const triggerRazorpayCheckout = ({
  items = [],
  totalAmount = 0,
  description = "Atrab Aromatics Haute Parfumerie Purchase",
  image,
  customer = null, // { uid, name, email, phone } of the signed-in customer
  onSuccess = () => {},
}) => {
  const keyId = import.meta.env.VITE_RAZORPAY_KEY_ID;

  if (typeof window === "undefined" || !window.Razorpay) {
    alert("Razorpay payment gateway is loading or unavailable. Please check your internet connection.");
    return;
  }

  const amountInPaise = Math.round(totalAmount * 100);

  // Dynamic customer website header logo
  const checkoutLogo = image || getCustomerHeaderLogo();

  const options = {
    key: keyId,
    amount: amountInPaise,
    currency: "INR",
    name: "Atrab Aromatics",
    description: description,
    image: checkoutLogo,
    handler: function (response) {
      alert(`Payment Successful!\nPayment ID: ${response.razorpay_payment_id}\nThank you for choosing Atrab Aromatics.`);
      onSuccess(response);
    },
    prefill: {
      name: customer?.name || "",
      email: customer?.email || "",
      contact: customer?.phone || "",
    },
    notes: {
      customerUid: customer?.uid || "",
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
