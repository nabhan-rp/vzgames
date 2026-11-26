# Panduan Deployment Cloudflare / Cloudflare Deployment Guide

> **Kembali ke Indeks / Back to Index:** [`docs/README.md`](./README.md)  
> **Konfigurasi Auth0:** [`docs/AUTH0_SETUP.md`](./AUTH0_SETUP.md)

Panduan ini mencakup **dua metode deployment**: **Wrangler CLI lokal** dan **Cloudflare Workers Git Build otomatis** dari repositori GitHub.  
This guide covers **both deployment paths**: **local Wrangler CLI** and **automatic Cloudflare Workers Git Builds** from GitHub.

---

## 1. Provisioning Resource Cloudflare (D1, KV, R2) / Creating Cloudflare Resources

Jalankan perintah berikut satu kali untuk membuat database D1, namespace KV, dan bucket R2 (atau buat langsung melalui Cloudflare Dashboard):  
Run these commands once to provision D1, KV, and R2 (or create them in the Cloudflare Dashboard):

```bash
# Login ke akun Cloudflare Anda / Authenticate with Cloudflare
npx wrangler login

# 1. Buat Database D1 / Create D1 Database
npx wrangler d1 create vz_games_db

# 2. Terapkan skema tabel D1 (games, game_scores, abuse_reports)
#    Apply D1 schema migrations
npx wrangler d1 execute vz_games_db --remote --file=./cloudflare/schema.sql

# 3. Buat KV Namespace untuk cache resolusi host *.game.vz.gay
#    Create KV Namespace for fast edge slug lookup
npx wrangler kv namespace create GAMES_KV

# 4. Buat R2 Bucket untuk bundel HTML5/CSS/JS buatan kreator (<=512 KB)
#    Create R2 Bucket for creator HTML5 bundles
npx wrangler r2 bucket create vz-games-bundles
```

Catat nilai `database_id` (D1) dan `id` (KV) dari output terminal di atas.  
Record the `database_id` (D1) and `id` (KV) returned by the commands above.

---

## 2. Mengaktifkan Binding di `wrangler.toml` / Binding Configuration

Pada repositori produksi Anda (atau via tab **Settings → Bindings** di Cloudflare Workers Dashboard), pastikan binding berikut terhubung ke Worker `vz-games`:

```toml
[[d1_databases]]
binding = "GAMES_DB"
database_name = "vz_games_db"
database_id = "<YOUR_D1_DATABASE_ID>"

[[kv_namespaces]]
binding = "GAMES_KV"
id = "<YOUR_KV_NAMESPACE_ID>"

[[r2_buckets]]
binding = "GAMES_R2"
bucket_name = "vz-games-bundles"
```

> [!NOTE]
> **ID:** Jika Anda menggunakan **Cloudflare Git Build** dan tidak ingin menyimpan ID resource di GitHub, Anda dapat mengosongkan komentar binding di `wrangler.toml` lalu menghubungkan `GAMES_DB`, `GAMES_KV`, dan `GAMES_R2` langsung di **Cloudflare Dashboard → Workers & Pages → `vz-games` → Settings → Bindings**.  
> **EN:** If you prefer keeping resource IDs out of GitHub, leave the binding blocks commented in `wrangler.toml` and attach `GAMES_DB`, `GAMES_KV`, and `GAMES_R2` directly in **Cloudflare Dashboard → Workers & Pages → `vz-games` → Settings → Bindings**.

---

## 3. Metode A — Deploy via Wrangler CLI Lokal / Local Wrangler CLI Deployment

### Bahasa Indonesia
1. Buat file `.env.production.local` di mesin lokal Anda (file ini otomatis diabaikan oleh `.gitignore` dan tidak akan ter-commit ke GitHub):
   ```bash
   VITE_AUTH0_DOMAIN="accounts.vz.gay"
   VITE_AUTH0_CLIENT_ID="<YOUR_AUTH0_SPA_CLIENT_ID>"
   VITE_ACCOUNT_PORTAL_URL="https://accounts.vz.gay"
   ```
2. Pasang dependensi, bangun aset statis Vite (`./dist`), lalu deploy ke Cloudflare Workers:
   ```bash
   npm ci
   npm run build
   npx wrangler deploy
   ```
3. (Opsional) Tetapkan secret/variabel server tambahan jika diperlukan:
   ```bash
   npx wrangler secret put MODERATION_API_SECRET
   ```

### English
1. Create a local `.env.production.local` (ignored by `.gitignore`, never committed):
   ```bash
   VITE_AUTH0_DOMAIN="accounts.vz.gay"
   VITE_AUTH0_CLIENT_ID="<YOUR_AUTH0_SPA_CLIENT_ID>"
   VITE_ACCOUNT_PORTAL_URL="https://accounts.vz.gay"
   ```
2. Install dependencies, build the Vite static bundle (`./dist`), and deploy:
   ```bash
   npm ci
   npm run build
   npx wrangler deploy
   ```
3. (Optional) Store any private moderation secret securely via Wrangler:
   ```bash
   npx wrangler secret put MODERATION_API_SECRET
   ```

---

## 4. Metode B — Deploy Otomatis via Cloudflare Workers Git Build / Automatic GitHub CI/CD

### Bahasa Indonesia
1. Buka **Cloudflare Dashboard → Workers & Pages → Create → Workers → Import a repository (GitHub)**.
2. Pilih repositori GitHub proyek `vz-games` dan branch produksi (`main`).
3. Isi **Build Configuration**:
   - **Project / Worker name**: `vz-games`
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
   - **Root directory**: `/` (biarkan default)
4. Buka **Build Variables & Secrets** (penting — variabel ini dibaca saat `vite build`):
   | Variable Name | Value |
   | :--- | :--- |
   | `NODE_VERSION` | `20` |
   | `VITE_AUTH0_DOMAIN` | `accounts.vz.gay` |
   | `VITE_AUTH0_CLIENT_ID` | `<YOUR_AUTH0_SPA_CLIENT_ID>` |
   | `VITE_ACCOUNT_PORTAL_URL` | `https://accounts.vz.gay` |
5. Setelah deploy pertama selesai, masuk ke **Workers → `vz-games` → Settings**:
   - **Variables and Secrets (Runtime)**: Pastikan `AUTH0_DOMAIN=accounts.vz.gay`, `APP_DOMAIN=games.vz.gay`, `GAME_WILDCARD_DOMAIN=game.vz.gay`, dan `ADMIN_OWNER_EMAIL=nabhanraflipratama.id@gmail.com`.
   - **Bindings**: Hubungkan `GAMES_DB` (D1 `vz_games_db`), `GAMES_KV` (KV), dan `GAMES_R2` (R2 `vz-games-bundles`).
6. Setiap kali Anda `git push` ke branch `main`, Cloudflare otomatis menjalankan `npm run build` dan `npx wrangler deploy`.

### English
1. In **Cloudflare Dashboard → Workers & Pages → Create → Workers**, connect your **GitHub** repository (`main` branch).
2. Configure the build settings:
   - **Worker name**: `vz-games`
   - **Build command**: `npm run build`
   - **Deploy command**: `npx wrangler deploy`
3. Under **Build Environment Variables** (injected during `vite build`), add:
   - `NODE_VERSION=20`
   - `VITE_AUTH0_DOMAIN=accounts.vz.gay`
   - `VITE_AUTH0_CLIENT_ID=<YOUR_AUTH0_SPA_CLIENT_ID>`
   - `VITE_ACCOUNT_PORTAL_URL=https://accounts.vz.gay`
4. Under **Worker Settings → Bindings & Runtime Variables**, attach `GAMES_DB`, `GAMES_KV`, `GAMES_R2`, and confirm `AUTH0_DOMAIN=accounts.vz.gay` + `ADMIN_OWNER_EMAIL=nabhanraflipratama.id@gmail.com`.
5. Every push to `main` now triggers an automatic build and edge deployment.

---

## 5. DNS, Worker Routes & SSL Wildcard (`*.game.vz.gay`) / DNS, Routes & Wildcard TLS

### A. DNS Records pada Zona `vz.gay` / DNS Records in `vz.gay` Zone

| Type | Name | Target / Content | Proxy Status |
| :--- | :--- | :--- | :--- |
| `AAAA` (atau Custom Domain) | `games` | `100::` (Worker origin dummy) | **Proxied (Orange Cloud)** |
| `AAAA` | `*.game` | `100::` (Worker origin dummy) | **Proxied (Orange Cloud)** |

### B. Worker Routes (`Workers → vz-games → Settings → Domains & Routes`)

| Route Pattern | Zone | Tujuan / Target |
| :--- | :--- | :--- |
| `games.vz.gay/*` | `vz.gay` | Dashboard portal, API (`/api/*`), & Mini-Games (`/play/*`) |
| `*.game.vz.gay/*` | `vz.gay` | Runtime game mandiri terisolasi per slug |

### C. Sertifikat SSL untuk Wildcard Dua Tingkat / 2nd-Level Wildcard SSL Certificate

> [!WARNING]
> **ID:** Universal SSL gratis Cloudflare hanya melindungi `vz.gay` dan `*.vz.gay` (1 tingkat). Sub-subdomain `*.game.vz.gay` (2 tingkat) akan memunculkan `ERR_SSL_VERSION_OR_CIPHER_MISMATCH` jika tidak menggunakan **Cloudflare Advanced Certificate Manager (ACM)**.  
> **EN:** Cloudflare's free Universal SSL covers only `vz.gay` and `*.vz.gay`. Second-level wildcards (`*.game.vz.gay`) require **Cloudflare Advanced Certificate Manager (ACM)** to avoid browser TLS errors.

Langkah aktifkan ACM / Enable ACM steps:
1. Buka **Cloudflare Dashboard → `vz.gay` → SSL/TLS → Edge Certificates → Order Advanced Certificate**.
2. Masukkan hostnames: `vz.gay`, `*.vz.gay`, dan `*.game.vz.gay`.
3. Pilih **TXT Validation** (otomatis oleh Cloudflare) dan **Google Trust Services** atau **Let's Encrypt**.
4. Tunggu status **Active** (biasanya 1–5 menit), lalu pastikan mode enkripsi di **SSL/TLS → Overview** adalah **Full (strict)**.
