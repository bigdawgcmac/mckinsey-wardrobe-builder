# McKinsey Wardrobe Builder

Dress a 2D avatar in a consulting wardrobe, shuffle outfit ideas, save the looks that work, and see where to buy each piece.

**Live:** https://bigdawgcmac.github.io/mckinsey-wardrobe-builder/

## What it does
- **Closet:** 29 garment types across shoes, pants, shirts, sweaters and layers, suits and sport coats, outerwear and belts, each in realistic colorways.
- **Avatar:** clothes layer the way they would on a person (shirt, then sweater, then blazer, then an open coat). Wearing a suit adds the matching trousers; the belt matches your shoes automatically.
- **Own / Want:** mark the pieces you own or want, per color. Filter the closet to either list.
- **Shuffle:** builds one random, color-coordinated outfit for a dress code (client formal, business casual, smart casual, golf/offsite). Lock pieces to keep them while you shuffle, include outerwear, or limit it to items you own.
- **Saved outfits:** name and save looks, then put them back on with one click. "Copy a link" shares the current outfit.
- **Where to buy:** a value, mid and premium pick for every garment type, mostly from Thursday, Tecovas, Ralph Lauren, J.Crew, Peter Millar, Holderness & Bourne, Johnston & Murphy, Barbour, Oliver Cabell, Lululemon, Suitsupply, Bonobos, Vineyard Vines, Brooks Brothers, Cole Haan and Veja.

## Notes
- Prices are approximate US list prices researched in December 2026. Links marked "search" open a search because a direct product page couldn't be confirmed.
- Your closet, wishlist and saved outfits live in your browser's local storage. Use **Export my closet** in the footer to back up or move them to another device.

## Editing
Static site, no build step.
- `js/catalog.js`: colors, garment types, dress codes and outfit rules.
- `js/recs.js`: product picks per garment.
- `js/art.js`: the SVG avatar and clothing drawings.
- `js/app.js`: UI, random outfits, saving.

Run locally with `python -m http.server` and open http://localhost:8000.
