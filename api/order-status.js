import crypto from "crypto";
import { getDb } from "./_lib/config.js";

function tokenMatches(expected, provided) {
  if (typeof expected !== "string" || !expected) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(provided || ""), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const orderId = String(req.query.id || "").trim();
  const token = String(req.query.token || "").trim();
  if (!orderId || !token) {
    return res.status(400).json({ error: "Parameter id dan token wajib diisi." });
  }

  try {
    const db = getDb();
    const snap = await db.collection("orders").doc(orderId).get();
    if (!snap.exists) {
      return res.status(404).json({ error: "Order tidak ditemukan." });
    }

    const data = snap.data();
    // Token hanya diketahui pembeli (dikembalikan sekali saat create-order),
    // jadi orderId yang ditebak tidak cukup untuk mengambil licenseKey.
    if (!tokenMatches(data.statusToken, token)) {
      return res.status(404).json({ error: "Order tidak ditemukan." });
    }

    return res.status(200).json({
      orderId: data.orderId,
      packageName: data.packageName,
      amount: data.amount,
      status: data.status,
      licenseKey: data.status === "PAID" ? data.licenseKey : "",
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
