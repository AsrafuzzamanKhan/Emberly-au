# Emberly frontend (storefront + admin)

Next.js 16 · TypeScript · Tailwind CSS 4 · Stripe embedded checkout · SignalR live order alerts.
It talks to the API in `../backend` only over HTTP: every browser call to `/api/*` goes through `src/app/api/[...path]/route.ts`, and `/hubs/*` is rewritten to the API. The browser only ever sees this site's domain, so cookies, CSRF checks and Stripe redirects work without CORS.

Store name, colours, ABN and return window live in `src/lib/config.ts`.

## Run it

Needs Node 24 and the backend running (see `../backend/README.md`).

```bash
cp .env.example .env.local    # API_URL=http://localhost:8080 by default
npm install
npm run dev                   # http://localhost:3000
```

```bash
npm run lint && npx tsc --noEmit && npm run build
```

## Settings (`.env.local`, or Container App settings in Azure)

| Setting | What it is |
|---|---|
| `API_URL` | **Required.** API address, e.g. `http://store-api` inside Container Apps. Also needed at **build** time for the `/hubs` rewrite |
| `NEXT_PUBLIC_SITE_URL` | Public site address (sitemap, metadata) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Browser key with Maps JavaScript API + Places API (New), restricted to your domains |

## Docker / deploying (Azure Container App `store-web`)

```bash
docker build -t store-web . \
  --build-arg API_URL=http://store-api \
  --build-arg NEXT_PUBLIC_SITE_URL=https://YOUR_DOMAIN \
  --build-arg NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=...
```

Port 3000, env `API_URL` (internal API address) and `NEXT_PUBLIC_SITE_URL`.

## Pages

Home · Shop with filters (department, category, size, colour, price, sale/new/festive) and sort · Search with live suggestions · Product page (gallery, colour and size pickers with sold-out sizes, low-stock note, Afterpay line, saree/cosmetics/sunglasses legal details, structured data) · Bag drawer and bag page · Checkout (address suggestions, Australia Post options incl. Parcel Locker, discount code, GST line, Stripe card form) · Order confirmation · Sign in / register / Google / forgot and reset password · Account (orders with tracking, returns, saved details, marketing opt-in, download my data, delete account) · Wishlist · Delivery, returns, privacy, terms, size guide, accessibility · 404 · robots.txt and sitemap.xml.

Admin (`/admin`): orders with approve/reject, products and variants, categories, users and roles, suppliers and CSV import, discount codes, audit log.

## How it behaves

- **Two sign-in pages**: `/login` (shop) and `/admin/login` (staff). Staff land in `/admin`; customers go back to where they came from.
- **Sign-in needed to buy**: browsing is public; the bag, wishlist, `/cart`, `/checkout`, `/account` and `/wishlist` need sign-in.
- **Bag storage**: the bag lives in localStorage and the API re-prices it at checkout.
- **Live new-order alerts**: SignalR over Server-Sent Events through `/hubs`; if the hub is unreachable the admin polls every 30 seconds.
- Accessibility: keyboard support, visible focus, reduced-motion handling, screen-reader labels.
