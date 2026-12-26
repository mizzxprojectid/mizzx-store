import crypto from "crypto";
import admin from "firebase-admin";

export const PACKAGES = {
  pro_7d:   { id: "pro_7d",   name: "Key PRO • 7 Hari",        tier: "PRO",      durationDays: 7,  price: 8000  },
  pro_30d:  { id: "pro_30d",  name: "Key PRO • 1 Bulan",       tier: "PRO",      durationDays: 30, price: 20000 },
  pro_90d:  { id: "pro_90d",  name: "Key PRO • 3 Bulan",       tier: "PRO",      durationDays: 90, price: 40000 },
  pro_perm: { id: "pro_perm", name: "Key PRO • Permanent",     tier: "PRO",      durationDays: 0,  price: 50000 },
  std_7d:   { id: "std_7d",   name: "Key STANDARD • 7 Hari",   tier: "STANDARD", durationDays: 7,  price: 5000  },
  std_30d:  { id: "std_30d",  name: "Key STANDARD • 1 Bulan",  tier: "STANDARD", durationDays: 30, price: 10000 },
  std_90d:  { id: "std_90d",  name: "Key STANDARD • 3 Bulan",  tier: "STANDARD", durationDays: 90, price: 25000 },
  std_perm: { id: "std_perm", name: "Key STANDARD • Permanent",tier: "STANDARD", durationDays: 0,  price: 35000 },
};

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
