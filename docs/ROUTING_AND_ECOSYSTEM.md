# Peta Routing Subdomain & Integrasi Ekosistem / Subdomain Routing & Ecosystem Integration

> **Kembali ke Indeks / Back to Index:** [`docs/README.md`](./README.md)

---

## 1. Aturan Routing Dinamis / Dynamic Routing Contract

```text
                       ┌───────────────────────────────────────┐
                       │      Cloudflare Worker: vz-games      │
                       └──────────┬─────────────────┬──────────┘
                                  │                 │
         Host: games.vz.gay       │                 │  Host: <slug>.game.vz.gay
                                  ▼                 ▼
              ┌────────────────────────┐   ┌───────────────────────────────┐
              │  Portal & Mini-Games   │   │  Standalone Game Runtime      │
              │  • /                   │   │  • Lookup D1/R2 by <slug>     │
              │  • /play/<slug>        │   │  • Isolated origin per game   │
              │  • /studio             │   │  • Strict CSP + no-referrer   │
              │  • /routing            │   │  • Zero portal cookie access  │
              │  • /cloudflare (Admin) │   └───────────────────────────────┘
              └────────────────────────┘
```

| Jenis Game / Game Type | `routingKind` | URL Produksi / Production URL | Perilaku / Behavior |
| :--- | :--- | :--- | :--- |
| **Mini-Game** | `mini` | `https://games.vz.gay/play/<slug>` | Tetap di dalam subdomain `games.vz.gay`, berbagi papan skor D1 & Tantangan Harian. |
| **Game Mandiri / Standalone** | `standalone` | `https://<slug>.game.vz.gay` | Berjalan pada origin sub-subdomain terpisah demi isolasi penuh dari dashboard portal. |

### Slug Cadangan yang Diblokir / Reserved Slugs
Sistem secara otomatis menolak pembuatan game dengan slug milik layanan inti `vz.gay` (seperti `www`, `api`, `admin`, `auth`, `accounts`, `mail`, `links`, `files`, `desk`, `builder`, `play`, `game`, `games`, `studio`, `legal`, `changelog`).

---

## 2. Integrasi Katalog di `play.vz.gay` / Surfacing Games on `play.vz.gay`

### Bahasa Indonesia
Portal hiburan `play.vz.gay` dapat menampilkan daftar game terbaru dari `games.vz.gay` secara langsung lewat API publik berikut:
- **Semua game terbit**: `GET https://games.vz.gay/api/games`
- **Hanya mini-games**: `GET https://games.vz.gay/api/games?routingKind=mini`
- **Hanya game mandiri (`*.game.vz.gay`)**: `GET https://games.vz.gay/api/games?routingKind=standalone`

Untuk setiap item game yang diterima oleh `play.vz.gay`:
- Jika `game.routingKind === 'mini'` → arahkan tautan ke `https://games.vz.gay/play/${game.slug}`.
- Jika `game.routingKind === 'standalone'` → arahkan tautan ke `game.externalSubdomainUrl || https://${game.slug}.game.vz.gay`.

### English
The `play.vz.gay` hub can dynamically fetch published titles from `games.vz.gay`:
- **Full catalog**: `GET https://games.vz.gay/api/games`
- **Mini-games only**: `GET https://games.vz.gay/api/games?routingKind=mini`
- **Standalone games only**: `GET https://games.vz.gay/api/games?routingKind=standalone`

Link resolution rule for `play.vz.gay`:
- `routingKind === 'mini'` → `https://games.vz.gay/play/${game.slug}`
- `routingKind === 'standalone'` → `game.externalSubdomainUrl || https://${game.slug}.game.vz.gay`

---

## 3. Redirect Alias `game.vz.gay` → `games.vz.gay` (`vz-wildcard-proxy`)

### Bahasa Indonesia
Untuk menjaga agar pengguna yang mengetik `game.vz.gay` (tanpa huruf `s`) tetap mendarat di dashboard utama `games.vz.gay` sementara `*.game.vz.gay` tetap menuju Worker `vz-games`, tambahkan aturan redirect berikut pada `vz-wildcard-proxy` atau **Cloudflare Redirect Rules**:

### English
To redirect apex `game.vz.gay` (without the trailing `s`) cleanly to `games.vz.gay` while keeping `*.game.vz.gay` routed to the `vz-games` Worker, configure either a **Cloudflare Redirect Rule** or this snippet in `vz-wildcard-proxy`:

```ts
// Redirect apex game.vz.gay -> https://games.vz.gay (301 Permanent)
const host = url.hostname.toLowerCase();
if (host === 'game.vz.gay') {
  return Response.redirect(`https://games.vz.gay${url.pathname}${url.search}`, 301);
}
```

Atau lewat **Cloudflare Dashboard → `vz.gay` → Rules → Redirect Rules**:
- **When incoming requests match**: `Hostname equals game.vz.gay`
- **Type**: Dynamic
- **Expression**: `concat("https://games.vz.gay", http.request.uri.path)`
- **Status code**: `301` (Preserve query string: **Enabled**)

---

## 4. Ringkasan Keamanan Eksekusi Game / Game Sandbox & Security Summary

- **Sandbox Iframe**: Seluruh game HTML5 kreator di pratinjau Studio maupun portal dijalankan pada `<iframe sandbox="allow-scripts" referrerPolicy="no-referrer">` (**tanpa** `allow-same-origin`) sehingga tidak memiliki akses ke DOM, token memori Auth0, atau storage milik `games.vz.gay`.
- **Content Security Policy (CSP)**: Subdomain `*.game.vz.gay` mengirimkan header CSP ketat (`default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'`).
- **Jembatan Skor Aman / Score Bridge**: Game kreator cukup memanggil `window.vzGamesBridge.reportScore(score, label)` yang diteruskan via `postMessage` tervalidasi ke portal.
- **Pelaporan Abuse & DMCA**: Endpoint `POST https://games.vz.gay/api/legal/abuse-report` menyimpan tiket laporan ke D1 (`abuse_reports`) dengan format nomor tiket `VZG-YYYY-XXXXXX`.
