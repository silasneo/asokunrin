# asokunrin — Architecture & Design

## Product
Premium global marketplace prototype for African menswear. Static SPA (vanilla HTML/CSS/JS) with hash-free history routing emulation, shareable URLs per designer/product, enquiry modal as MVP conversion, wishlist in localStorage, search + filters. No checkout/payment per brief §12.

## Design Movement
Mr Porter meets Farfetch meets high-end African fashion editorial. Warm ivory canvas, deep charcoal type, muted gold accent (#B08D57), editorial serif display (Cormorant Garamond / Playfair) + clean sans (Inter).

## Core Principles
- Photography dominates; generous whitespace; sharp corners (luxury, no rounded Shopify cards)
- Editorial asymmetry: varied tile spans, overlapping captions, oversized numerals
- Restraint: gold used sparingly for rules, hover underlines, badges

## Color Philosophy
Warm ivory #FAF7F2 background, ink #141414, muted gold #B08D57, rich brown #3B2A20, stone neutrals. African identity through garments/models/craft, not decorative clichés.

## Layout Paradigm
Editorial magazine grid: full-bleed hero carousel, asymmetric Shop-by-Style mosaic, large product imagery grids (2-col mobile / 4-col desktop), designer storefronts as mini brand sites.

## Signature Elements
- Lowercase `asokunrin` wordmark with gold dot
- Subtle `asokunrin.com` watermark on product imagery
- Thin gold rules + tracked uppercase micro-labels

## Typography
Cormorant Garamond for display headlines; Inter for UI/body/prices.

## Routes (SPA, history pushState with fallback)
`/` home · `/styles/:cat` · `/designers` · `/designers/:slug` · `/designers/:slug/:product` · `/search?q=` · `/sell-on-asokunrin` · `/become-a-designer`

## Data
`data.js`: 6 designers (Mai Atafo, Seyi Vodi, Mudi Africa, Deji & Kola + 2 fictional), 12 products, 12 categories. All marked demonstration content; real names used only as brief-requested demo profiles with disclaimer.
