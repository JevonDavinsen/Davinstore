# Davinstore

A game top-up shop that works out the cheapest mix of packs, designed and built by [Jevon Davinsen](https://jevondavinsen.vercel.app).

**Live demo:** [davin-store.vercel.app](https://davin-store.vercel.app) (orders are simulated, nothing is sold)
**Case study:** [jevondavinsen.vercel.app/davinstore](https://jevondavinsen.vercel.app/davinstore)

![Davinstore home page](docs/home.jpg)

## What it does

- **Cheapest mix.** Type how many diamonds you need and the shop finds the pack combination with the lowest total.
- **Orders without an account.** Enter the game ID, check it once more, pay and follow the order on its own page.
- **Admin panel.** Orders, prices, flash sales, promo codes, reviews and settings.
- **Hero ML.** A Mobile Legends guide inside the shop: 134 heroes with builds, item recipes, patch changes and 1,132 skins.

![Finding the cheapest mix for 500 diamonds](docs/cheapest-mix.jpg)

## How it's built

- **React** and **Vite** for the store and admin panel, with no UI library.
- **Node.js** server. The browser never decides a price, and every payment notice needs a valid signature.
- **Postgres**, or PGlite (Postgres in a local folder) when no database address is set.
- Banners modelled and rendered in **Blender** (`art/banner.py`).
- Connections for Tripay (payment), Digiflazz (supplier) and Apigames (nickname) are written and tested against stand-ins, not yet used with live accounts.

```
server/      prices, orders, payment, delivery, admin
src/         store and admin screens
src/mlbb/    hero guide
api/         entry point for Vercel
test/        19 automated tests
docs/        screenshots and a setup guide in Indonesian
```

## Run it

```
npm install
npm run dev
```

The first run creates a `.env` file with a random admin password. The admin panel is at `/admin`. Run the tests with `npm test`.

![An order that needs a decision in the admin panel](docs/admin.jpg)

## Images and data

Hero art, skins, item and emblem icons, and game icons belong to their publishers and are **not included**, so a local copy shows missing pictures. Hero builds come from community data on mlbb.io, and the skin list and item recipes from the Mobile Legends Wiki (CC BY-SA).

---

Unofficial. Not affiliated with or endorsed by Moonton or any other publisher.
