import crypto from "crypto";
import admin from "firebase-admin";

// Samakan dengan PRICE_CONFIG di public/index.html
// Ubah PROMO_MODE ke true hanya saat promo sedang aktif.
const PROMO_MODE = false;

const RAW_PACKAGES = {
  pro_30d:  { id: "pro_30d",  name: "Key PRO • 1 Bulan",        tier: "PRO",      durationDays: 30, price: 25000, promoPrice: 20000 },
  pro_90d:  { id: "pro_90d",  name: "Key PRO • 3 Bulan",        tier: "PRO",      durationDays: 90, price: 50000, promoPrice: 40000 },
  pro_perm: { id: "pro_perm", name: "Key PRO • Permanent",      tier: "PRO",      durationDays: 0,  price: 80000, promoPrice: 65000 },
  std_30d:  { id: "std_30d",  name: "Key STANDARD • 1 Bulan",   tier: "STANDARD", durationDays: 30, price: 15000, promoPrice: 10000 },
  std_90d:  { id: "std_90d",  name: "Key STANDARD • 3 Bulan",   tier: "STANDARD", durationDays: 90, price: 25000, promoPrice: 20000 },
  std_perm: { id: "std_perm", name: "Key STANDARD • Permanent", tier: "STANDARD", durationDays: 0,  price: 35000, promoPrice: 25000 },
};

export const PACKAGES = Object.fromEntries(
  Object.entries(RAW_PACKAGES).map(([key, pkg]) => [
    key,
    {
      id: pkg.id,
      name: pkg.name,
      tier: pkg.tier,
      durationDays: pkg.durationDays,
      price: PROMO_MODE && pkg.promoPrice > 0 ? pkg.promoPrice : pkg.price,
    },
  ])
);

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateLicenseKey() {
  const bytes = crypto.randomBytes(8);
  let raw = "";
  for (let i = 0; i < 8; i++) {
    raw += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `MZX-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

export function getMidtransBaseUrl() {
  return process.env.MIDTRANS_IS_PRODUCTION === "true"
    ? "https://app.midtrans.com"
    : "https://app.sandbox.midtrans.com";
}

export function getDb() {
  if (!admin.apps.length) {
    const projectId = process.env.FIREBASE_PROJECT_ID || "mizzx-prime";
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const rawKey = process.env.FIREBASE_PRIVATE_KEY;
    if (!clientEmail || !rawKey) {
      throw new Error("FIREBASE_CLIENT_EMAIL atau FIREBASE_PRIVATE_KEY belum diatur di Environment Variables.");
    }
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey: rawKey.replace(/\\n/g, "\n"),
      }),
    });
  }
  return admin.firestore();
}

export { admin };
