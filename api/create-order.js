import crypto from "crypto";
import { PACKAGES, getDb, getMidtransBaseUrl, admin } from "./_lib/config.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { pkgId, device = "", buyerName = "" } = req.body || {};
    const pkg = PACKAGES[pkgId];
    if (!pkg) {
      return res.status(400).json({ error: "Paket tidak valid." });
    }

    const serverKey = (process.env.MIDTRANS_SERVER_KEY || "").trim();
    if (!serverKey) {
      return res.status(500).json({ error: "MIDTRANS_SERVER_KEY belum diatur di server." });
    }

    const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
    const orderId = `ORD-${Date.now().toString(36).toUpperCase()}-${rand}`;
    const statusToken = crypto.randomBytes(16).toString("hex");
    const safeDevice = String(device).trim().slice(0, 80);
    const safeName = String(buyerName).trim().slice(0, 50) || "Customer Mizzx";

    const auth = Buffer.from(`${serverKey}:`).toString("base64");
    const snapResp = await fetch(`${getMidtransBaseUrl()}/snap/v1/transactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Basic ${auth}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: pkg.price,
        },
        item_details: [
          {
            id: pkg.id,
            price: pkg.price,
            quantity: 1,
            name: pkg.name,
          },
        ],
        customer_details: {
          first_name: safeName,
        },
      }),
    });

    const snapData = await snapResp.json();
    if (!snapResp.ok || !snapData.redirect_url) {
      return res.status(502).json({
        error: snapData.error_messages?.join(", ") || "Gagal membuat transaksi Midtrans.",
      });
    }

    const db = getDb();
    await db.collection("orders").doc(orderId).set({
      orderId,
      pkgId: pkg.id,
      packageName: pkg.name,
      tier: pkg.tier,
      durationDays: pkg.durationDays,
      amount: pkg.price,
      buyerName: safeName,
      buyerDevice: safeDevice,
      status: "PENDING",
      licenseKey: "",
      statusToken,
      snapToken: snapData.token || "",
      redirectUrl: snapData.redirect_url,
      paymentProvider: "MIDTRANS",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return res.status(200).json({
      orderId,
      statusToken,
      packageName: pkg.name,
      amount: pkg.price,
      snapToken: snapData.token,
      redirectUrl: snapData.redirect_url,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Terjadi kesalahan server." });
  }
}