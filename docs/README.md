# VZ Games Documentation (`games.vz.gay` & `*.game.vz.gay`)

> **Bahasa Indonesia & English (Bilingual Guide)**  
> Dokumentasi operasional resmi untuk pengaturan **Auth0 SSO**, deployment **Cloudflare Workers (D1, R2, KV, Static Assets)**, dan konfigurasi routing ekosistem **`vz.gay`**.  
> Official operational documentation for **Auth0 SSO**, **Cloudflare Workers (D1, R2, KV, Static Assets)** deployment, and **`vz.gay`** ecosystem routing.

---

## Ringkasan Stack / Stack Overview

| Komponen / Component | Teknologi / Technology | Catatan Penting / Key Note |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 19 + Vite (Single Page Application)** | **Bukan Next.js / Not Next.js.** Pilih **Single Page Application → React** di Auth0 Dashboard. |
| **Auth0 SDK** | `@auth0/auth0-react` (`cacheLocation="memory"`) | Login penuh lewat **Auth0 Universal Login (`accounts.vz.gay`)** dengan PKCE. |
| **Edge Runtime** | **Cloudflare Workers + Static Assets** | Satu Worker (`vz-games`) melayani dashboard `games.vz.gay` dan wildcard `*.game.vz.gay`. |
| **Database & Storage** | **Cloudflare D1**, **Cloudflare R2**, **Cloudflare KV** | D1 (`GAMES_DB`), R2 (`GAMES_R2`), KV (`GAMES_KV`). |
| **Operator & Sponsor** | `PT Galeri Langkah Bahagia Yuwana (galbay)` & `JajanServer` | Ekosistem terpadu bersama `vz.gay`, `play.vz.gay`, `mail.vz.gay`, `desk.vz.gay`. |

---

## Daftar Panduan / Documentation Index

| Topik / Topic | Dokumen / File | Cakupan / Scope |
| :--- | :--- | :--- |
| **1. Auth0 SSO & Admin Gate** | [`AUTH0_SETUP.md`](./AUTH0_SETUP.md) | Pemilihan tipe **Single Page Application (React)**, URL Callback/Logout/Origin, Google Social Login via Auth0 Universal Login, variabel `VITE_*`, dan akses khusus admin `nabhanraflipratama.id@gmail.com`. |
| **2. Cloudflare Deployment** | [`CLOUDFLARE_DEPLOY.md`](./CLOUDFLARE_DEPLOY.md) | Provisioning D1/R2/KV, migrasi skema `cloudflare/schema.sql`, deploy lewat **Wrangler CLI lokal** & **Cloudflare Git Build otomatis**, DNS wildcard, dan SSL Advanced Certificate Manager. |
| **3. Routing & Ekosistem** | [`ROUTING_AND_ECOSYSTEM.md`](./ROUTING_AND_ECOSYSTEM.md) | Aturan `games.vz.gay/play/*` vs `*.game.vz.gay`, integrasi katalog `play.vz.gay`, redirect `game.vz.gay → games.vz.gay` di `vz-wildcard-proxy`, serta isolasi CSP/Sandbox. |

---

## Prasyarat / Prerequisites

### Bahasa Indonesia
1. **Akun Auth0** (Tenant `galbay`, Custom Domain `accounts.vz.gay`) dengan aplikasi bertipe **Single Page Application** (teknologi **React**).
2. **Akun Cloudflare** dengan zona DNS `vz.gay` aktif dan akses **Workers, D1, R2, KV**.
3. **Cloudflare Advanced Certificate Manager (ACM)** aktif pada zona `vz.gay` agar HTTPS wildcard dua tingkat (`*.game.vz.gay`) valid di semua browser.
4. **Node.js 20+** dan **Wrangler CLI** (`npx wrangler`) bila melakukan deploy manual dari terminal lokal, atau akses repositori **GitHub** bila menggunakan **Cloudflare Workers Git Build** otomatis.

### English
1. **Auth0 Account** (`galbay` tenant, Custom Domain `accounts.vz.gay`) with a **Single Page Application** (**React** quickstart/technology).
2. **Cloudflare Account** managing the `vz.gay` DNS zone with **Workers, D1, R2, and KV** enabled.
3. **Cloudflare Advanced Certificate Manager (ACM)** enabled on `vz.gay` to issue valid TLS certificates for the 2nd-level wildcard `*.game.vz.gay`.
4. **Node.js 20+** and **Wrangler CLI** (`npx wrangler`) for local deployments, or a connected **GitHub** repository for automatic **Cloudflare Workers Git Builds**.

---

## Checklist Verifikasi Pasca-Deploy / Post-Deployment Verification Checklist

- [ ] `https://games.vz.gay/api/health` mengembalikan `{"ok": true, "service": "vz-games", ...}` (`200 OK`).
- [ ] `https://games.vz.gay/robots.txt` memuat `Disallow: /api/` dan `Disallow: /cloudflare`.
- [ ] `https://games.vz.gay/sitemap.xml` menampilkan katalog mini-games & game mandiri publik.
- [ ] Pengunjung biasa / tamu melihat **3 tab navigasi** (`Jelajah Game`, `Studio Kreator`, `Peta Subdomain`); tab **Cloudflare Stack** tidak terlihat.
- [ ] Akses langsung ke `https://games.vz.gay/cloudflare` saat belum login otomatis dialihkan senyap ke `https://games.vz.gay/`.
- [ ] Permintaan tanpa token atau non-admin ke `GET https://games.vz.gay/api/admin/stack-status` mengembalikan `401` / `403`.
- [ ] Masuk melalui **Auth0 Universal Login (`accounts.vz.gay`)** dengan akun terverifikasi `nabhanraflipratama.id@gmail.com` memunculkan tab **Cloudflare Stack** dan membuka `GET /api/admin/stack-status` (`200 OK`).
- [ ] Mini-game (mis. `https://games.vz.gay/play/neon-orbit`) berjalan langsung di `games.vz.gay`, sedangkan game mandiri terbuka pada `https://<slug>.game.vz.gay`.
