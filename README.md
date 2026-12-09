# Qafila Admin Panel

A complete, independent website for admin staff only. It needs only the Qafila backend API. It has nothing to do with the other two sites and can be hosted separately.

## What is inside
admin login, overview, verify vehicles against Sindh Excise (plate picture and registered owner side by side), reject and block plates, users (approve, block, view CNIC and license), bookings with contacts, payments and payouts, complaints, flagged chats, expiring documents, activity log, blocked plates.

## Run it on your computer
1. Start the backend (port 4000). In the backend `.env`, `CLIENT_ORIGIN` must include `http://localhost:3002`.
2. In this folder run: `npm run dev` (needs only Node.js, no `npm install`).
3. Open http://localhost:3002
4. No backend yet? Run `node tools/mock-api.js` in another terminal (sample data; logins client@demo.pk, owner@demo.pk, admin@demo.pk, password 1234).

## Put it online
1. Open `config.js` and set `API_URL` to your backend address (https).
2. Upload this whole folder to any static hosting (Netlify, Vercel, Cloudflare Pages, Nginx). There is no build step. Example address: admin.qafila.pk.
3. On the backend, add this site's address to `CLIENT_ORIGIN`.

Keep this site on its own private address and always use HTTPS.

## Folders
- `index.html` and `config.js`: the page and its settings
- `css/base.css`: the design
- `js/core/`: login, API calls, router, shared pages (booking, notifications, profile)
- `js/pages/`: this site's own pages
- `tools/mock-api.js`: fake backend for trying the site without a database

## Honest limits
Tested in a real browser against the mock API only, not against the live backend. Fonts and the map (Leaflet) load from the internet. Notifications and booking updates use periodic HTTP polling. The token is kept in the browser, so use HTTPS in production.
