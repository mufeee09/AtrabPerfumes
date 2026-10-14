// Standard RFC 6238 TOTP (Time-based One-Time Password) Cryptographic Engine
// Compatible with Google Authenticator, Microsoft Authenticator, 1Password, etc.

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

// Generate a random Base32 secret key (16 characters = 80 bits, standard)
export function generateBase32Secret(length = 16) {
  const bytes = new Uint8Array(length);
  window.crypto.getRandomValues(bytes);
  let secret = "";
  for (let i = 0; i < length; i++) {
    secret += BASE32_ALPHABET[bytes[i] % 32];
  }
  return secret;
}

// Decode Base32 string to Uint8Array
function base32ToUint8Array(base32) {
  const clean = base32.toUpperCase().replace(/=+$/, "").replace(/[\s-]/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];

  for (let i = 0; i < clean.length; i++) {
    const val = BASE32_ALPHABET.indexOf(clean[i]);
    if (val === -1) continue;
    value = (value << 5) | val;
    bits += 5;

    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
}

// Compute standard RFC 6238 6-digit TOTP code for a specific 30s counter step
async function computeTOTPAtStep(secret, step) {
  const keyBytes = base32ToUint8Array(secret);
  if (keyBytes.length === 0) return "";

  // 8-byte big-endian counter buffer
  const counterBuffer = new ArrayBuffer(8);
  const counterView = new DataView(counterBuffer);
  counterView.setUint32(0, Math.floor(step / 0x100000000), false);
  counterView.setUint32(4, step >>> 0, false);

  // Import HMAC-SHA1 key
  const cryptoKey = await window.crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );

  // Sign counter with HMAC-SHA1
  const signature = await window.crypto.subtle.sign("HMAC", cryptoKey, counterBuffer);
  const hash = new Uint8Array(signature);

  // Dynamic truncation (RFC 4226)
  const offset = hash[hash.length - 1] & 0x0f;
  const binary =
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, "0");
}

// Verify a user-provided 6-digit code against the secret key (checks current, -1, and +1 steps)
export async function verifyTOTPCode(secret, userCode, windowSteps = 1) {
  if (!secret || !userCode) return false;
  const cleanedCode = userCode.trim().replace(/\s+/g, "");
  if (cleanedCode.length !== 6) return false;

  const currentStep = Math.floor(Date.now() / 1000 / 30);

  for (let i = -windowSteps; i <= windowSteps; i++) {
    const expected = await computeTOTPAtStep(secret, currentStep + i);
    if (expected === cleanedCode) {
      return true;
    }
  }

  return false;
}

// Format otpauth:// URI for Google Authenticator / Microsoft Authenticator
export function generateTOTPUri(secret, account = "admin@atrabaromatics.com", issuer = "Atrab Aromatics") {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedAccount = encodeURIComponent(account);
  return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

// Generate URL for QR code rendering (using secure HTTPS qr server)
export function getQRCodeUrl(otpauthUri, size = 220) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=10&data=${encodeURIComponent(otpauthUri)}`;
}
