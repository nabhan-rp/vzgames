# Panduan Pengaturan Auth0 SSO / Auth0 SSO Setup Guide

> **Kembali ke Indeks / Back to Index:** [`docs/README.md`](./README.md)

---

## 1. Jenis Aplikasi & Teknologi di Auth0 / Application Type & Technology

### Bahasa Indonesia
Aplikasi `games.vz.gay` dibangun menggunakan **React + Vite (Single Page Application / SPA)** dan SDK `@auth0/auth0-react` — **bukan Next.js**.

Pada Auth0 Dashboard (`galbay` tenant):
1. Buka **Applications → Applications → Create Application** (atau pilih aplikasi **VZ Games** yang sudah dibuat).
2. Pastikan **Application Type** adalah **Single Page Application (SPA)**.
3. Pada layar Quickstart *"What technology are you using?"*, pilih **React**.
4. Tidak perlu membuat Client Secret (SPA menggunakan OAuth 2.0 **Authorization Code Flow with PKCE** dan menyimpan token secara aman di memori browser).

### English
`games.vz.gay` is a **React + Vite Single Page Application (SPA)** powered by `@auth0/auth0-react` — **not Next.js**.

In the Auth0 Dashboard (`galbay` tenant):
1. Go to **Applications → Applications → Create Application** (or open your existing **VZ Games** app).
2. Ensure **Application Type** is **Single Page Application (SPA)**.
3. On the *"What technology are you using?"* Quickstart screen, select **React**.
4. Do not use a Client Secret in browser code (the SPA uses OAuth 2.0 **PKCE** with `cacheLocation="memory"`).

---

## 2. Pengaturan URL di Tab Settings / Application URIs Configuration

Buka **Applications → VZ Games → Settings** lalu isi bagian **Application URIs** persis seperti tabel berikut:  
Open **Applications → VZ Games → Settings** and fill in **Application URIs** as follows:

| Field di Auth0 / Auth0 Field | Nilai / Value (Comma-Separated) |
| :--- | :--- |
| **Allowed Callback URLs** | `https://games.vz.gay, https://games.vz.gay/, https://games.vz.gay/studio, http://localhost:3000, http://localhost:3000/` |
| **Allowed Logout URLs** | `https://games.vz.gay, https://games.vz.gay/, http://localhost:3000, http://localhost:3000/` |
| **Allowed Web Origins** | `https://games.vz.gay, http://localhost:3000` |
| **Allowed Origins (CORS)** | `https://games.vz.gay, http://localhost:3000` |

> [!TIP]
> **ID:** Server lokal proyek ini berjalan di port **`3000`** (`http://localhost:3000`), bukan `5173`. Pastikan URL `https://games.vz.gay` dan `http://localhost:3000` tercantum di Auth0 Settings (gantikan `http://localhost:5173/` bawaan Quickstart).  
> **EN:** This project's local dev server runs on port **`3000`** (`http://localhost:3000`), not `5173`. Replace Quickstart's `http://localhost:5173/` with `https://games.vz.gay` and `http://localhost:3000` in Auth0 Settings.

> [!NOTE]
> **ID — Pemisahan Auth0 App per Layanan & CORS:** Layanan ekosistem (`vz app`, `play.vz.gay`, dan `games.vz.gay`) memakai **Auth0 Application (Client ID) terpisah**, sehingga jangan memasukkan `https://play.vz.gay` ke **Allowed Web Origins** milik VZ Games. Token SPA di browser terisolasi per subdomain (memori di `games.vz.gay`), sementara cookie sesi SSO berada di domain tenant `accounts.vz.gay`. Akses katalog publik `GET https://games.vz.gay/api/games` dari `play.vz.gay` diatur melalui header **CORS Cloudflare Worker**, bukan dari Auth0 Allowed Web Origins.  
> **EN — Separate Auth0 Apps & Worker CORS:** Ecosystem services (`vz app`, `play.vz.gay`, and `games.vz.gay`) each use a **separate Auth0 Application (Client ID)**, so keep `https://play.vz.gay` out of VZ Games's **Allowed Web Origins**. Browser SPA tokens remain isolated per subdomain (stored in memory on `games.vz.gay`), while the central SSO session cookie lives on `accounts.vz.gay`. Cross-origin catalog fetches from `play.vz.gay` to `GET https://games.vz.gay/api/games` are governed by **Cloudflare Worker CORS**, not Auth0 Allowed Web Origins.

### Pengaturan Token & Keamanan Tambahan / Recommended Token Settings
- **Application Login URI**: `https://games.vz.gay/`
- **ID Token Expiration**: `36000` detik (default aman)
- **Refresh Token Rotation**: **Enabled** (disarankan untuk SPA)
- **Custom Domain**: Pastikan Custom Domain **`accounts.vz.gay`** sudah berstatus *Ready* di **Branding → Custom Domains** agar layar login menggunakan `https://accounts.vz.gay`.

---

## 3. Mengaktifkan Social Login Google via Auth0 Universal Login / Enabling Google Social Login

### Bahasa Indonesia
Sesuai pola `nabhan-rp/vzmail`, aplikasi **tidak memanggil Google OAuth secara langsung** dan **tidak memaksa parameter `connection: 'google-oauth2'`**. Seluruh proses masuk diserahkan sepenuhnya ke **Auth0 Universal Login (`accounts.vz.gay`)**:
1. Buka **Authentication → Social → Google / Gmail (`google-oauth2`)** dan pastikan kredensial Google OAuth di Auth0 sudah aktif.
2. Buka **Applications → VZ Games → Connections**.
3. Aktifkan toggle **Google (`google-oauth2`)** (serta koneksi Database/SSO lain bila diperlukan untuk pengguna umum `vz.gay`).
4. Klik **Save Changes**. Saat pengguna klik **Masuk SSO** di `games.vz.gay`, Auth0 Universal Login otomatis menampilkan tombol **Continue with Google**.

### English
Following the `nabhan-rp/vzmail` architecture, the app delegates login completely to **Auth0 Universal Login (`accounts.vz.gay`)** via `loginWithRedirect()` without hardcoding a direct Google OAuth client:
1. Verify **Authentication → Social → Google / Gmail (`google-oauth2`)** is configured in your Auth0 tenant.
2. Go to **Applications → VZ Games → Connections**.
3. Toggle **Google (`google-oauth2`)** ON (alongside any standard database connection you want for general creators).
4. Click **Save Changes**. Clicking **Masuk SSO** opens Auth0 Universal Login with **Continue with Google** enabled.

---

## 4. Variabel Lingkungan Auth0 / Auth0 Environment Variables

Pisahkan variabel **build-time frontend (`VITE_*`)** dari variabel **runtime server/Worker**:  
Keep **build-time frontend variables (`VITE_*`)** separate from **server/Worker runtime variables**:

```bash
# Build-time Frontend Variables (wajib ada SAAT menjalankan `npm run build`)
# Required AT BUILD TIME when running `npm run build`
VITE_AUTH0_DOMAIN="accounts.vz.gay"
VITE_AUTH0_CLIENT_ID="<YOUR_AUTH0_SPA_CLIENT_ID>"
VITE_ACCOUNT_PORTAL_URL="https://accounts.vz.gay"

# Server / Cloudflare Worker Runtime Variables (bukan prefiks VITE_)
# Server / Worker runtime only (never prefix with VITE_)
AUTH0_DOMAIN="accounts.vz.gay"
ADMIN_OWNER_EMAIL="nabhanraflipratama.id@gmail.com"
```

> [!WARNING]
> **ID:** Nilai `VITE_AUTH0_CLIENT_ID` ditanamkan oleh Vite **pada saat `npm run build`**. Jika Anda hanya mengisinya sebagai Worker Runtime Variable tanpa mengisinya di **Build Environment Variables**, tombol **Lanjutkan dengan Auth0** tidak akan aktif.  
> **EN:** Vite embeds `VITE_AUTH0_CLIENT_ID` **during `npm run build`**. Always set it as a **Build Variable** (in Cloudflare Workers Builds or your local `.env.production` before building), not only as a runtime Worker var.

---

## 5. Cara Kerja Kunci Akses Admin (`Cloudflare Stack`) / How Admin Access Works

### Bahasa Indonesia
- Tab **Cloudflare Stack** (`/cloudflare`) disembunyikan sepenuhnya bagi pengunjung umum, pengguna Auth0 lain, maupun sesi pratinjau lokal.
- Hak akses `isAdminOwner` aktif **hanya jika**:
  1. `VITE_AUTH0_CLIENT_ID` terpasang pada build produksi.
  2. Pengguna benar-benar login melalui **Auth0 Universal Login** (`accounts.vz.gay`).
  3. Email Auth0 cocok dengan `nabhanraflipratama.id@gmail.com` dan berstatus terverifikasi (`email_verified !== false`).
- Di sisi server & Cloudflare Worker, endpoint `GET /api/admin/stack-status` memverifikasi Bearer token secara langsung ke `https://accounts.vz.gay/userinfo` dan mengembalikan `401` / `403` untuk selain pemilik.

### English
- The **Cloudflare Stack** (`/cloudflare`) tab is completely hidden from guests, non-admin Auth0 accounts, and local preview sessions, and its UI chunk is lazy-loaded only for the verified owner.
- `isAdminOwner` evaluates to `true` **strictly when**:
  1. `VITE_AUTH0_CLIENT_ID` is present in the production build.
  2. The user authenticated through real **Auth0 Universal Login** (`accounts.vz.gay`).
  3. The verified Auth0 email matches `nabhanraflipratama.id@gmail.com` (`email_verified !== false`).
- On the backend and Cloudflare Worker, `GET /api/admin/stack-status` validates the Auth0 Bearer token against `https://accounts.vz.gay/userinfo` and returns `401` / `403` for everyone else.
