# 🏛️ MODUS: Secure Procurement Storefront

MODUS is a state-of-the-art, ultra-low latency, premium minimal e-commerce experience. Built on top of **Svelte 5** and **PocketBase**, it features a cyber-minimalist design system with vibrant monochrome aesthetics, glassmorphic HUD overlays, and real-time database sync.

This project is fully open-source and comes pre-configured with shippable demo product data, automatic seeders, and developer tooling.

---

## ✨ Features

- **Cyber-Minimalist Aesthetics**: Elegant dark-mode interfaces, clean layout structures, custom typography, glassmorphism, and hardware-inspired accent details.
- **Runes & Svelte 5 Native**: Designed with standard Svelte 5 runes (`$state`, `$derived`, `$effect`) for high-performance reactivity.
- **Dynamic Local Caching**: Offline-first capability with caching fallback templates. Checks cache integrity instantly on startup.
- **Progressive High-Res Swapping**: Instantly renders low-res WebP thumbnails from local caches, while progressively downloading 1600p original images in the background with visual download progress overlays.
- **Embedded Telemetry HUD**: Developer Performance Engine dashboard to simulate connection speed profiles (Instant, Good 3G, Slow 3G), track live request stats, measure bandwidth saved, and configure PocketBase API endpoints.
- **Real-Time Data Sync**: Subscribes to PocketBase changes in real-time. Reviews and checkout orders reflect instantly across views.
- **Hash-Based Router**: Seamless client-side history navigation with `#profile`, `#logs`, and `#cart` views supporting direct bookmarking and history back/forward operations.
- **Procurement Logs & PDF Receipts**: Checksum-signed invoice receipts (SHA-256) with native print layouts and exportable JSON manifests.

---

## 🛠️ Tech Stack

- **Framework**: [SvelteKit](https://kit.svelte.dev/) (Svelte 5)
- **Database**: [PocketBase](https://pocketbase.io/) (Lightweight Go-based SQLite database)
- **Language**: TypeScript
- **Styling**: Vanilla CSS

---

## 🚀 Quick Start

### 1. Prereqs
Ensure you have [Node.js](https://nodejs.org/) (v18+) installed.

### 2. Start the PocketBase Server
The database folder `pocketbase_db` contains all schemas, migrations, and pre-seeded product listings.

- **Windows**:
  Run the included binary:
  ```powershell
  .\pocketbase_db\pocketbase.exe serve --http="127.0.0.1:8090"
  ```
- **macOS / Linux**:
  1. Download the PocketBase binary for your OS from the [PocketBase Releases](https://github.com/pocketbase/pocketbase/releases).
  2. Replace the `pocketbase` executable inside the `pocketbase_db` folder with the downloaded binary.
  3. Start it using:
     ```bash
     chmod +x ./pocketbase_db/pocketbase
     ./pocketbase_db/pocketbase serve --http="127.0.0.1:8090"
     ```

### 3. Run the SvelteKit Application
Open a new terminal tab and start the dev server:

```bash
# Install dependencies
npm install

# Run dev server
npm run dev
```

Visit the application at [http://localhost:5173/](http://localhost:5173/).

---

## 🔑 Database Credentials & Seeding

- **PocketBase Admin Portal**: Accessible at [http://127.0.0.1:8090/_/](http://127.0.0.1:8090/_/)
- **Default Admin Account**:
  - **Email**: `admin@modus.local`
  - **Password**: `modus-admin-pass-123`
- **Auto-Seeder**: If you ever start with an empty PocketBase database, SvelteKit will automatically seed the collections, register reviewers, and upload high/low-resolution images from Unsplash on the first storefront page load.
- **Forced Reseed**: Visit [http://localhost:5173/?reseed=true](http://localhost:5173/?reseed=true) to force-drop collections and trigger a clean seeder upload.

---

## 📐 Project Structure

```text
├── pocketbase_db/       # PocketBase database, migrations, and schema settings
│   ├── pb_data/         # SQLite data store containing pre-loaded catalog products
│   └── pb_migrations/   # Collection schema migrations
├── src/
│   ├── lib/
│   │   ├── assets/       # Static layout icons
│   │   ├── AuthModal     # Secure modal user authentication
│   │   ├── CartDrawer    # Right slide-over checkout cart
│   │   ├── PerformanceHUD# Glassmorphic developer analytics panel
│   │   └── ProductDetails# Detailed specifications, reviews, and interactive timeline
│   ├── routes/
│   │   ├── cart/         # Spreadsheet inventory table view
│   │   ├── checkout/     # Order procurement form
│   │   ├── dashboard/    # User settings and invoice logs history panel
│   │   ├── payment/      # Pay confirmation gateway
│   │   ├── +layout       # Main layout wrapper
│   │   └── +page.svelte  # Front page electronics catalog
```
