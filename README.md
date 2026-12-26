# Mizzx PRIME+ Store (Auto-Key Midtrans + Firestore)

Paket ini otomatis membuat transaksi **Midtrans Snap (QRIS / DANA / GoPay)**, memverifikasi webhook, lalu langsung membuat kode lisensi **`MZX-XXXX-XXXX`** ke Firestore **`mizzx-prime`** sesuai skema asli `LicenseManager.kt`.

## Langkah Deploy (Vercel Gratis)

1. Upload seluruh isi zip ini ke repository GitHub baru (misal `mizzx-store`, boleh Private atau Public).
2. Buka [vercel.com](https://vercel.com) → **Add New → Project** → pilih repository `mizzx-store`.
3. Sebelum klik **Deploy**, isi **Environment Variables** berikut:
   - `MIDTRANS_SERVER_KEY` = Server Key dari Dashboard Midtrans (**Settings → Access Keys → General Credentials**)
   - `MIDTRANS_IS_PRODUCTION` = `true` (atau `false` jika masih pakai mode Sandbox)
   - `FIREBASE_PROJECT_ID` = `mizzx-prime`
   - `FIREBASE_CLIENT_EMAIL` = nilai `client_email` dari file Service Account JSON Firebase
   - `FIREBASE_PRIVATE_KEY` = nilai `private_key` dari file Service Account JSON Firebase
4. Klik **Deploy**. Kamu akan mendapat domain seperti `https://mizzx-store.vercel.app`.
5. Buka Dashboard Midtrans → **Settings → Snap Checkout / Payment Notification URL**, lalu masukkan:
   ```
   https://<domain-vercel-kamu>/api/webhook
   ```
6. Selesai! Coba beli 1 paket — begitu lunas, kode **`MZX-XXXX-XXXX`** langsung muncul otomatis di layar pembeli dan tersimpan di Firestore collection `licenses`.
