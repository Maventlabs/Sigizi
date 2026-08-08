# SIGIZI

<div align="center">
  <img src="public/sigizi-new.png" alt="Logo SIGIZI" width="180" />
  <h1>SIGIZI</h1>
  <p>Sistem Informasi Gizi berbasis IoT untuk pemantauan tumbuh kembang anak dan deteksi dini risiko stunting.</p>

  <p>
    <a href="https://nextjs.org/"><img src="https://img.shields.io/badge/Next.js-16.3.0-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16.3.0" /></a>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.7" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4.3" /></a>
  </p>
  <p>
    <a href="https://vercel.com/"><img src="https://img.shields.io/badge/Deploy-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Deploy on Vercel" /></a>
    <a href="https://mqtt.org/"><img src="https://img.shields.io/badge/MQTT-5.15-660066?style=for-the-badge&logo=mqtt&logoColor=white" alt="MQTT" /></a>
    <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-16A34A?style=for-the-badge" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/status-prototype-F59E0B?style=for-the-badge" alt="Prototype status" />
  </p>
</div>

---

## Tentang SIGIZI

SIGIZI adalah aplikasi web untuk membantu kader posyandu, petugas gizi, dan puskesmas melakukan pencatatan serta pemantauan pertumbuhan anak secara terstruktur. Aplikasi menggabungkan dashboard operasional, analitik, laporan, rekomendasi berbasis indikator WHO, dan monitoring perangkat IoT melalui MQTT over WebSocket.

> **Catatan:** Versi saat ini menggunakan autentikasi lokal berbasis `localStorage` untuk kebutuhan prototype/demo. Jangan gunakan mekanisme ini sebagai autentikasi produksi sebelum diganti dengan backend yang aman.

## Fitur Utama

- Landing page informatif dengan CTA pendaftaran.
- Akun demo siap pakai:
  - Email: `admin@sigizi.id`
  - Password: `Admin123!`
- Pendaftaran akun lokal dan sesi persisten sampai pengguna logout.
- Landing page mendeteksi status login dan menampilkan akses dashboard.
- Dashboard responsif dengan sidebar yang dapat diciutkan dan diperbesar.
- Manajemen data anak dan halaman detail pertumbuhan.
- Indikator risiko pertumbuhan dan rekomendasi tindak lanjut.
- Analitik dan visualisasi tren menggunakan Recharts.
- Laporan dan ringkasan layanan.
- Konfigurasi serta monitoring MQTT over WebSocket.
- PWA manifest, service worker, dan ikon SIGIZI.
- Komponen UI berbasis shadcn/ui dan Base UI.

## Struktur Halaman

| Route | Keterangan |
| --- | --- |
| `/` | Landing page dan status autentikasi pengguna |
| `/login` | Login akun demo atau akun lokal |
| `/signup` | Pendaftaran akun lokal |
| `/reset-password` | Tampilan reset password prototype |
| `/dashboard` | Ringkasan operasional dan statistik |
| `/dashboard/children` | Daftar anak |
| `/dashboard/children/[id]` | Detail pertumbuhan anak |
| `/dashboard/children/[id]/recommendations` | Rekomendasi tindak lanjut |
| `/dashboard/monitoring` | Monitoring data MQTT real-time |
| `/dashboard/analytics` | Analitik dan grafik |
| `/dashboard/laporan` | Laporan layanan |
| `/dashboard/settings` | Pengaturan MQTT dan aplikasi |

## Arsitektur Aplikasi

```mermaid
flowchart TD
    A[Pengguna] --> B[Landing Page]
    B --> C{Sudah login?}
    C -->|Tidak| D[Login / Signup]
    C -->|Ya| E[Dashboard]
    D --> F[AuthProvider]
    F --> G[(localStorage)]
    G --> H[Session Persisten]
    H --> B
    E --> I[Dashboard Shell]
    I --> J[Overview]
    I --> K[Children Management]
    I --> L[Analytics]
    I --> M[Laporan]
    I --> N[Settings]
    N --> O[MQTT Provider]
    O --> P[MQTT over WebSocket]
    P --> Q[Live Monitoring]
    K --> R[Growth Indicators]
    R --> S[Recommendations]
```

## Alur Autentikasi Lokal

```mermaid
sequenceDiagram
    participant U as User
    participant F as Auth Form
    participant A as AuthProvider
    participant S as localStorage
    participant L as Landing/Dashboard

    U->>F: Isi email dan password
    F->>A: login(email, password)
    A->>S: Baca akun lokal dan akun demo
    S-->>A: Kredensial cocok
    A->>S: Simpan sesi aktif
    A-->>F: Login berhasil
    F->>L: Redirect ke dashboard
    L->>S: Baca sesi saat hydration
    S-->>L: User terdeteksi
    L-->>U: Tampilkan menu dashboard dan logout
```

## Teknologi

- **Framework:** Next.js 16 App Router
- **Bahasa:** TypeScript
- **UI:** React 19, Tailwind CSS 4, shadcn/ui, Base UI
- **Ikon:** Lucide React
- **Grafik:** Recharts
- **IoT messaging:** MQTT.js melalui WebSocket
- **Deployment:** Vercel
- **Penyimpanan prototype:** Browser `localStorage`

## Persyaratan

- Node.js 20 atau lebih baru
- pnpm 9 atau lebih baru
- Browser modern dengan dukungan WebSocket dan `localStorage`

## Instalasi

```bash
git clone <URL_REPOSITORY>
cd <NAMA_FOLDER>
pnpm install
pnpm dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

## Script

```bash
pnpm dev       # Menjalankan development server
pnpm build     # Membuat production build
pnpm start     # Menjalankan production server
pnpm lint      # Menjalankan ESLint
```

## Konfigurasi MQTT

1. Buka `/dashboard/settings`.
2. Masukkan broker URL berbasis WebSocket, contoh `wss://broker.example.com:8084/mqtt`.
3. Masukkan topic telemetry yang ingin dipantau.
4. Simpan konfigurasi.
5. Buka `/dashboard/monitoring` untuk melihat status koneksi dan data masuk.

Gunakan broker yang mendukung WebSocket. Kredensial MQTT tidak disimpan di repository dan sebaiknya dikelola dengan aman pada deployment nyata.

## Deploy ke Vercel

### Melalui GitHub

1. Push repository ke GitHub.
2. Import repository pada Vercel.
3. Gunakan pengaturan default Next.js.
4. Pastikan Build Command menggunakan `pnpm build`.
5. Deploy.

### Melalui Vercel CLI

```bash
pnpm build
vercel
```

Aplikasi ini tidak membutuhkan environment variable untuk menjalankan prototype lokal maupun deploy dasar. Pastikan konfigurasi MQTT dilakukan dari halaman Settings setelah aplikasi berjalan.

## Struktur Folder

```text
app/
├── (auth)/
│   ├── layout.tsx
│   ├── login/page.tsx
│   ├── signup/page.tsx
│   └── reset-password/page.tsx
├── dashboard/
│   ├── analytics/page.tsx
│   ├── children/
│   ├── laporan/page.tsx
│   ├── monitoring/page.tsx
│   ├── settings/page.tsx
│   ├── layout.tsx
│   └── page.tsx
├── globals.css
├── layout.tsx
├── not-found.tsx
└── page.tsx
components/
├── auth-form.tsx
├── auth-guard.tsx
├── auth-provider.tsx
├── dashboard-shell.tsx
├── landing-header.tsx
├── landing-visuals.tsx
├── logo.tsx
├── mqtt-provider.tsx
└── ui/
lib/
└── data.ts
public/
├── icons/
├── manifest.json
├── sigizi-new.png
└── sw.js
```

## Keamanan dan Batasan Prototype

- Password akun lokal tersimpan di browser, sehingga tidak cocok untuk produksi.
- `localStorage` bersifat per-browser dan per-device.
- Menghapus site data/browser storage akan menghapus akun lokal dan sesi.
- Sesi tidak memiliki idle timeout dan hanya berakhir saat logout atau storage dihapus.
- Untuk produksi, migrasikan autentikasi ke backend dengan hashing password, session cookie HttpOnly, validasi server, rate limiting, dan database.
- Jangan menaruh password MQTT atau secret provider di source code.

## Kontribusi

1. Buat branch fitur baru.
2. Jalankan `pnpm lint` dan `pnpm build`.
3. Pastikan perubahan tetap responsif dan accessible.
4. Buat pull request dengan ringkasan perubahan dan cara pengujian.

## Lisensi

Proyek ini menggunakan lisensi MIT. Lihat file `LICENSE` jika tersedia.

<div align="center">
  <p>Dibuat untuk membantu layanan gizi Indonesia menjadi lebih terukur, cepat, dan mudah ditindaklanjuti.</p>
</div>
