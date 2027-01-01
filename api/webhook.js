import crypto from "crypto";
import { getDb, generateLicenseKey, admin } from "./_lib/config.js";

function signatureMatches(expectedHex, provided) {
  const a = Buffer.from(expectedHex, "utf8");
  const b = Buffer.from(String(provided || "").toLowerCase(), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = req.body || {};
    const {
      order_id: orderId,
      status_code: statusCode,
      gross_amount: grossAmount,
      signature_key: signatureKey,
      transaction_status: txStatus,
      fraud_status: fraudStatus,
    } = body;

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return res.status(400).json({ error: "Payload webhook tidak lengkap." });
    }

    const serverKey = (process.env.MIDTRANS_SERVER_KEY || "").trim();
    const expectedSig = crypto
      .createHash("sha512")
      .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
      .digest("hex");

    if (!signatureMatches(expectedSig, signatureKey)) {
      return res.status(403).json({ error: "Signature tidak valid." });
    }

    const db = getDb();
    const orderRef = db.collection("orders").doc(orderId);
    const isPaid = txStatus === "settlement" || (txStatus === "capture" && fraudStatus === "accept");
    const isFailed = ["expire", "cancel", "deny"].includes(txStatus);

    if (isPaid) {
      const preSnap = await orderRef.get();
      if (!preSnap.exists) {
        return res.status(200).json({ ok: true });
      }
      if (Number(preSnap.data().amount) !== Number(grossAmount)) {
        return res.status(400).json({ error: "Nominal pembayaran tidak sesuai dengan order." });
      }

      await db.runTransaction(async (tx) => {
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists) return;
        const order = orderSnap.data();

        // Idempotent: jangan buat 2 key kalau webhook dikirim ulang oleh Midtrans
        if (order.status === "PAID" && order.licenseKey) return;

        let newKey = generateLicenseKey();
        let keyRef = db.collection("licenses").doc(newKey);
        const existsSnap = await tx.get(keyRef);
        if (existsSnap.exists) {
          newKey = generateLicenseKey();
          keyRef = db.collection("licenses").doc(newKey);
        }

        // Skema 100% cocok dengan LicenseManager.kt di Mizzx PRIME+
        tx.set(keyRef, {
          active: true,
          tier: order.tier,
          durationDays: order.durationDays,
          allowAllDevices: false,
          boundDeviceId: "",
          expiryDay: 0,
          usageCount: 0,
          orderId,
          buyerDevice: order.buyerDevice || "",
          paymentProvider: "MIDTRANS",
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        tx.update(orderRef, {
          status: "PAID",
          licenseKey: newKey,
          txStatus,
          paidAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
    } else if (isFailed) {
      await db.runTransaction(async (tx) => {
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists) return;
        // Jangan menimpa order yang sudah lunas bila webhook gagal datang terlambat.
        if (orderSnap.data().status === "PAID") return;
        tx.update(orderRef, { status: "FAILED", txStatus });
      });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Webhook error" });
  }
}
