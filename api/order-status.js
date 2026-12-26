import { getDb } from "./_lib/config.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const orderId = String(req.query.id || "").trim();
  if (!orderId) {
    return res.status(400).json({ error: "Parameter id wajib diisi." });
  }

  try {
    const db = getDb();
    const snap = await db.collection("orders").doc(orderId).get();
    if (!snap.exists) {
      return res.status(404).json({ error: "Order tidak ditemukan." });
    }

    const data = snap.data();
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
