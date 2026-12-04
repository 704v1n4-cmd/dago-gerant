# Product

<!-- impeccable:product-schema 1 -->

## Platform

web — two surfaces of one product:
- **Caisse PC**: a single self-contained `app.html` on one Windows PC in the shop, served by a small C# launcher, works fully offline.
- **App gérant**: a PWA on the manager's Android phone (GitHub Pages), synced with the PC through Firebase.

## Users

- **Caissier / vendeur** (primary user of the PC): beginners with computers. They take sales, debt repayments, advances and daily expenses, often while serving customers in the shop. The interface must be very simple, guided and forgiving.
- **Gérant / associés** (phone app, and the PC for closing, prices and settings): follow the shop remotely, approve sensitive actions, read monthly results.

## Product Purpose

Cash register and management software for **Dago Moto Shop**, a shop selling used scooters imported from Taiwan, Chinese motorbikes, spare parts, oil, tyres and workshop labour in Antananarivo, Madagascar.

Three equal priorities:
1. **Caisse juste**: the expected cash always matches the drawer; input errors are prevented or easy to spot.
2. **Vendre vite**: a sale is cashed in a few seconds, even during a rush.
3. **Suivre à distance**: the manager sees everything (sales, cash, debts, alerts, month results) from the phone, even away from the shop.

## Constraints

- 100 % free tools and services; plain HTML, CSS and vanilla JavaScript; no CDN at runtime (fonts and icons embedded).
- Cheap PC screen in daylight, unstable phone connection.
- Updates install automatically, without a button.
- Some amounts are hidden on the PC (commercial bonuses paid).

## Terminology

- All UI text in **French**.
- Amounts in **Ariary (Ar)** with space thousands separators; customers often think in **Fmg** (1 Ar = 5 Fmg), shown where useful.
- Labour lines are always named « Main-d'œuvre - … ».
- Payment modes: Espèces, MVola, Orange Money, BNI, BMOI.

## Brand commitments (confirmed)

- Name: Dago Moto Shop. Helmet logo (3D « pâte à modeler » style) for the apps; « Dago Moto Shop » black square logo for marketing.
- Palette: zinc neutrals with a lime green accent; font Manrope.
- Loading screen: « Bonjour, Dago. ».
