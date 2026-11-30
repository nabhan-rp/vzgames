# Panduan Setup Azure AI Speech F0 (Gratis 500.000 Karakter/Bulan) & Failover Ganda dengan Gemini

VZ Games mendukung **failover otomatis dua arah** antara **Azure AI Speech Neural** (`id-ID-GadisNeural`, `en-US-JennyNeural`, `jv-ID-SitiNeural`, `su-ID-TutiNeural`, `ar-SA-ZariyahNeural`) dan **Gemini 3.8 Flash-Lite TTS** pada server Node (AI Studio) maupun Cloudflare Worker (`games.vz.gay`).

- Jika hanya `GEMINI_API_KEY` yang dipasang, suara 5 bahasa (termasuk Arab) otomatis berjalan lewat Gemini TTS.
- Jika `AZURE_SPEECH_KEY` + `AZURE_SPEECH_REGION` juga dipasang, sistem memprioritaskan Azure F0 (gratis 500 ribu karakter/bulan dengan suara native Jawa & Sunda) dan **langsung berpindah otomatis** ke Gemini jika Azure gangguan/habis kuota—dan sebaliknya.
- Semua audio yang pernah diucapkan disimpan permanen di cache server (disk lokal / Cloudflare R2) serta Cache API browser sehingga teks yang sama tidak pernah memakai kuota API dua kali.

---

## Langkah 1: Buat Resource Azure AI Speech F0 (Gratis)

1. Buka [https://portal.azure.com](https://portal.azure.com) lalu masuk dengan akun Microsoft.
2. Klik **Create a resource** → ketik **Speech** di kolom pencarian → pilih **Speech** (Microsoft Cognitive Services) → klik **Create**.
3. Isi form singkat:
   - **Subscription**: Pilih langganan Azure Anda (Free Trial / Pay-As-You-Go — paket F0 tetap Rp0).
   - **Resource group**: Pilih yang ada atau klik **Create new** (misal `vz-games-rg`).
   - **Region**: Pilih **`Southeast Asia`** (kode region: `southeastasia`, latensi paling rendah dari Indonesia).
   - **Name**: Nama bebas, misal `vz-games-speech`.
   - **Pricing tier**: **WAJIB pilih `Free F0`** (500.000 karakter Neural TTS gratis tiap bulan).
4. Klik **Review + create** → **Create** dan tunggu ~30 detik sampai muncul *Your deployment is complete*.

## Langkah 2: Salin Key dan Region

1. Klik **Go to resource** pada resource Speech yang baru dibuat.
2. Di menu samping kiri, buka **Resource Management → Keys and Endpoint**.
3. Catat dua nilai ini:
   - **KEY 1** → dipakai untuk `AZURE_SPEECH_KEY`
   - **Location/Region** (misal `southeastasia`) → dipakai untuk `AZURE_SPEECH_REGION`

---

## Langkah 3: Pasang di Cloudflare Worker (`games.vz.gay`)

### Cara A — Lewat Dashboard Cloudflare
1. Buka **Cloudflare Dashboard → Workers & Pages** → pilih Worker `games`.
2. Masuk ke **Settings → Variables and Secrets → Add**.
3. Tambahkan 3 secret bertipe **Secret (Encrypted)**:
   - `GEMINI_API_KEY` = *(kunci API Gemini Anda)*
   - `AZURE_SPEECH_KEY` = *(KEY 1 dari Azure)*
   - `AZURE_SPEECH_REGION` = `southeastasia`
4. Klik **Deploy / Save**.

### Cara B — Lewat Wrangler CLI
```bash
wrangler secret put GEMINI_API_KEY
wrangler secret put AZURE_SPEECH_KEY
wrangler secret put AZURE_SPEECH_REGION
```

---

## Langkah 4: Pasang di AI Studio / Server Node

- **Di AI Studio**: Buka **Settings → Secrets**, lalu tambahkan `AZURE_SPEECH_KEY` dan `AZURE_SPEECH_REGION` (selain `GEMINI_API_KEY` yang sudah Anda tambahkan).
- **Di server Node / VPS lokal**: Tambahkan ke file `.env` (jangan pernah commit `.env` ke Git):
  ```env
  GEMINI_API_KEY="AIza..."
  AZURE_SPEECH_KEY="xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
  AZURE_SPEECH_REGION="southeastasia"
  ```

---

## Langkah 5: Verifikasi Cepat

Buka endpoint status (tidak menampilkan kunci rahasia):
```bash
curl https://games.vz.gay/api/voiceover/status
```
Jika kedua penyedia sudah terbaca dengan benar, respons akan menampilkan:
```json
{
  "ok": true,
  "azureConfigured": true,
  "geminiConfigured": true,
  "failoverReady": true,
  "translateReady": true
}
```
Lalu buka **Mixer Audio** di VZ Games, pilih bahasa **العربية (AR)** (atau Jawa/Sunda/ID/EN), dan klik **Tes Suara**.
