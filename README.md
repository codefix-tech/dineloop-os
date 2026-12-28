# DineLoop OS

**Multi-tenant Restaurant & Cafe Operating System** — built for Indian restaurants, cafes, QSRs, and cloud kitchens.

Live App: [https://dineloop.store](https://dineloop.store)

---

## AI Feature — Hinglish AI Menu Assistant

Every restaurant's digital QR menu (`/r/[slug]`) includes a built-in **AI Menu Assistant** powered by **Google Gemini (`gemini-2.5-flash`)** with an automatic keyword-matching fallback:

- **Natural English & Hinglish Q&A** — Guests can ask things like *"best veg starter kya hai?"*, *"kuch spicy aur budget friendly?"*, or *"suggest a cold drink with pasta"*.
- **Grounded in the live menu only** — Reads the restaurant's currently available dishes, prices, veg/non-veg tags, categories, and descriptions straight from PostgreSQL (`src/server/services/ai-menu.service.ts`). It never invents dishes or prices.
- **Zero-downtime fallback** — If `GEMINI_API_KEY` is not set (or the API call fails), DineLoop automatically falls back to a smart veg-aware keyword matcher so guests still get instant dish suggestions.
- **Strict tenant isolation & rate limiting** — `POST /api/public/ai-menu` scopes queries strictly by `restaurantSlug` and applies IP-based rate limiting.

---

## Key Features

### 1. QR Table Menu & Home Delivery Ordering (`/r/[slug]`)
- **Dine-In mode:** Scan table QR → join shared table session → order directly to the kitchen.
- **Home Delivery mode:** Switch to **Home Delivery** → enter mobile number & full address → auto-redirects to the live tracker (`/track/[id]`).
- **UPI Payments:** Guests can pay exact bill amounts via `upi://pay` deep link (PhonePe, Google Pay, Paytm, BHIM) or scan the owner's uploaded PhonePe/GPay QR image.
- **Guest Opt-In & Welcome Coupon:** Captures WhatsApp opt-in scoped strictly to that restaurant and issues a welcome offer automatically.

### 2. Zomato / Blinkit-Style Live Order Tracking & Rider GPS
- **Customer Live Tracker (`/track/[id]`):** Real-time stepper (`Order Confirmed → Preparing → Packed & Ready → Out for Delivery → Delivered`), live ETA countdown, delivery partner call button, itemized bill, and **OpenStreetMap live rider pin** refreshing every 5 seconds.
- **Rider Phone GPS App (`/rider/[id]`):** Mobile-first browser page for delivery staff (no app install or paid Maps key required). Streams live GPS via `navigator.geolocation.watchPosition()`, includes **Call Customer**, **Navigate in Google Maps**, **Pause GPS**, and **Mark Order Delivered**.
- **5★ Customer Feedback:** Rating & comment card appears automatically on `/track/[id]` after `DELIVERED` or `SERVED`.

### 3. POS Billing Terminal (`/dashboard/pos`)
- 2-column fast billing for **Dine-In**, **Takeaway**, and **Home Delivery** with visual floor plan and **live elapsed table timers**.
- **1-Tap Item On/Off Toggle** (`Stock Toggle Mode`) — instantly marks dishes Sold Out / Available across both POS and the customer QR menu.
- **Bill / Invoice Search (`INV-...`)** and **Hold / Resume Bills** (`localStorage`-persisted).
- Automatic **5% GST** (`CGST 2.5% + SGST 2.5%`), coupon redemption, **dynamic exact-amount UPI QR**, optional **UTR / Ref #** tracking, and printable thermal tax invoices.

### 4. Kitchen Display (KDS) & Table Management (`/dashboard/orders`)
- Live prep timers with color alerts (`<10m` green, `10–14m` amber, `15m+` red).
- **Move KOT / Shift Table** — move a running table's session to another table or merge into an occupied table in 1 click.
- **Saved Delivery Boys** dropdown + quick **Rider GPS** / **Copy Link** actions for WhatsApp dispatch.

### 5. Cash Drawer & Expenses (`/dashboard/cash`)
- Daily **Cash In**, **Expense**, and **Withdrawal** ledger with automatic **Expected Cash in Drawer** calculation vs. Cash, UPI, and Card sales.

### 6. Guests CRM, WhatsApp Automation & Reports
- **Guests CRM (`/dashboard/customers`):** Strictly isolated per restaurant (`OWNER` / `MANAGER` only).
- **Campaign Templates (`/dashboard/campaigns`):** Editable Welcome, Birthday, and Win-Back WhatsApp offers + daily cron sweeps (`/api/cron/birthday-sweep`, `/api/cron/winback-sweep`).
- **Counter Coupon Redeemer (`/dashboard/redeem`)** & **Sales/GST Reports (`/dashboard/reports`)**.

### 7. Security, Validation & Performance
- **Multi-tenant RBAC:** `OWNER` / `MANAGER` / `STAFF` roles checked live against PostgreSQL via HMAC-SHA256 `HttpOnly` session cookies (`scrypt` password hashing).
- **Email & Phone OTP Verification:** 6-digit codes via Resend & WhatsApp with **multi-layer rate limiting** (IP burst limits, per-target cooldown, hourly/daily DB caps, global circuit breaker, and 5-attempt brute-force lockout).
- **Input Validation:** Strict Zod validation for emails, Indian `+91` mobile numbers, 15-character GSTINs, and UPI VPAs.
- **Low-Latency Architecture:** Vercel functions co-located in `sin1` (Singapore) alongside Neon PostgreSQL (`aws-ap-southeast-1`), per-request auth caching via React `cache()`, and instant loading skeletons.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4, Lucide Icons
- **Database:** PostgreSQL (Neon) with Prisma ORM
- **AI:** Google Gemini `2.5-flash` (with built-in fallback matcher)
- **Email / Messaging:** Resend (Email OTP), Meta WhatsApp Cloud API (provider-pluggable)
- **Maps & QR:** OpenStreetMap embeds, `qrcode`
- **Testing & Quality:** Vitest, ESLint, Zod, Pino
- **Hosting:** Vercel (`sin1`) + Vercel Cron Jobs

---

## Local Development

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Create a `.env` file with:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/restaurant_saas"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
AUTH_SECRET="replace-with-at-least-16-random-chars"
CRON_SECRET="replace-with-at-least-8-random-chars"

# AI Menu Assistant (optional — falls back to keyword matcher if omitted)
GEMINI_API_KEY=""

# Email OTP Verification (optional in dev)
RESEND_API_KEY=""
RESEND_FROM_EMAIL="DineLoop <noreply@yourdomain.com>"

# WhatsApp Cloud API (use "mock" for local dev)
WHATSAPP_PROVIDER="mock"
WHATSAPP_PHONE_NUMBER_ID=""
WHATSAPP_ACCESS_TOKEN=""
WHATSAPP_WEBHOOK_VERIFY_TOKEN=""
WHATSAPP_APP_SECRET=""
```

### 3. Setup database & seed
```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

### 4. Run the app
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### Verification scripts
```bash
npm run typecheck   # TypeScript check
npm run lint        # ESLint
npm test            # Vitest unit tests
npm run build       # Production build
```

---

## License

Private repository — all rights reserved.
