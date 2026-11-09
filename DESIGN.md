---
name: Larisin
description: Pre-order storefronts for home F&B sellers, read like a "PO open" banner hung in front of a warung.
colors:
  ground: "oklch(0.97 0.018 85)"
  ink: "oklch(0.25 0.035 45)"
  ink-soft: "oklch(0.45 0.04 50)"
  line: "oklch(0.87 0.03 75)"
  field: "oklch(0.93 0.03 80)"
  banner: "oklch(0.42 0.12 35)"
  banner-ink: "oklch(0.97 0.018 85)"
  accent: "oklch(0.42 0.12 35)"
  accent-ink: "oklch(0.98 0.01 85)"
  danger: "oklch(0.5 0.19 27)"
  st-new: "oklch(0.72 0.16 70)"
  st-work: "oklch(0.6 0.1 230)"
  st-ready: "oklch(0.6 0.14 150)"
  st-done: "oklch(0.7 0.01 260)"
  owner-frame: "#f3f3ef"
  owner-sidebar: "#1f2030"
  owner-sidebar-soft: "#a4a5b8"
  owner-ground: "#ffffff"
  owner-ink: "#1f2030"
  owner-ink-soft: "#6a6b7b"
  owner-line: "#e6e6e0"
  owner-rule: "#efefea"
  owner-control: "#8a8b84"
  owner-field: "#f1f1ec"
  owner-active: "#e9e9e3"
  owner-brand: "#d4ef6a"
  owner-brand-soft: "#edf8c6"
  owner-danger: "#c4242a"
  owner-pill-positive: "#e4f5b4"
  owner-pill-positive-ink: "#2f4300"
  owner-pill-negative: "#ffe0dd"
  owner-pill-negative-ink: "#8a1c1e"
  owner-pill-warning: "#ffe6cf"
  owner-pill-warning-ink: "#7a3a0c"
  owner-pill-neutral: "#e8e6fa"
  owner-pill-neutral-ink: "#3c3878"
  owner-tile-1: "#ffe3d3"
  owner-tile-2: "#e9f7c0"
  owner-tile-3: "#e6e4fb"
  owner-tile-4: "#fdf0c4"
typography:
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 75"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.025em"
    fontVariation: "'wdth' 75"
  section:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.4
    fontVariation: "'wdth' 75"
  price:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 75"
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
    fontVariation: "'wdth' 87.5"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
  field-label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  button:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.5
  owner-title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.25
  owner-figure:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "'tnum' 1"
  owner-meta:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.4
  caption:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
rounded:
  none: "0"
  sm: "4px"
  md: "6px"
  full: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "32px"
components:
  po-banner:
    backgroundColor: "{colors.banner}"
    textColor: "{colors.banner-ink}"
    rounded: "{rounded.none}"
    typography: "{typography.display}"
    padding: "20px 16px"
  po-banner-closed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.none}"
    typography: "{typography.display}"
    padding: "20px 16px"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.md}"
    typography: "{typography.button}"
    padding: "0 24px"
    height: "48px"
  button-primary-blocked:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "0 24px"
    height: "48px"
  button-add:
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-add-disabled:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  qty-stepper:
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
    height: "44px"
  date-chip:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    size: "64px"
  date-chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.md}"
    size: "64px"
  cart-bar:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    padding: "12px 16px"
  menu-row:
    textColor: "{colors.ink}"
    padding: "16px 0"
  store-mark:
    backgroundColor: "{colors.banner}"
    textColor: "{colors.banner-ink}"
    rounded: "{rounded.md}"
    size: "40px"
  chat-link:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.full}"
    padding: "0 12px"
    height: "40px"
  chat-link-hover:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.full}"
  date-banner:
    backgroundColor: "{colors.banner}"
    textColor: "{colors.banner-ink}"
    rounded: "{rounded.none}"
    typography: "{typography.display}"
    padding: "20px 16px"
  button-on-banner:
    backgroundColor: "{colors.banner-ink}"
    textColor: "{colors.banner}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  view-tab:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
    padding: "0 8px"
    height: "44px"
  view-tab-hover:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
  view-tab-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.md}"
    height: "44px"
  status-heading:
    textColor: "{colors.ink}"
    typography: "{typography.section}"
  status-dot-new:
    backgroundColor: "{colors.st-new}"
    rounded: "{rounded.full}"
    size: "12px"
  status-dot-work:
    backgroundColor: "{colors.st-work}"
    rounded: "{rounded.full}"
    size: "12px"
  status-dot-ready:
    backgroundColor: "{colors.st-ready}"
    rounded: "{rounded.full}"
    size: "12px"
  status-dot-done:
    backgroundColor: "{colors.st-done}"
    rounded: "{rounded.full}"
    size: "12px"
  order-card:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  button-advance:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
  button-outline:
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "44px"
  text-action:
    textColor: "{colors.ink-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 8px"
    height: "40px"
  text-action-hover:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.md}"
  payment-badge-unpaid:
    textColor: "{colors.danger}"
    rounded: "{rounded.sm}"
    padding: "0 6px"
  payment-badge-dp:
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0 6px"
  payment-badge-paid:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.sm}"
    padding: "0 6px"
  text-input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "48px"
  segmented-option:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "48px"
  segmented-option-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.md}"
    height: "48px"
  totals-panel:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  save-bar:
    backgroundColor: "{colors.ground}"
    padding: "12px 16px"
  button-cancel:
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "48px"
---

# Design System: Larisin

## Overview

**Creative North Star: "The Spanduk PO"**

A Larisin storefront is a pre-order announcement you can order from directly, like the "PO DIBUKA" banner strung in front of a warung. A solid, square-edged strip carries the PO name, the delivery date and the closing deadline; under it, the menu reads like a price board: narrow bold names on the left, big tabular prices on the right, a hairline between rows. The order total lives in one sticky bar at the bottom with a single primary action.

The system is deliberately thin. One type family (Archivo) does all the voicing through its width axis: condensed and heavy for the announcement and for money, normal width for anything read as a sentence. Color is never decided by a component. Every store picks one of six preset themes; a preset fills the role tokens and restyles the `t-*` classes (type, shape, borders, shadows, menu layout), while markup only names roles and classes. That is what keeps the owner's store in front: the banner wears the store's color, the Larisin brand shrinks to a footer attribution.

Density is phone-first and generous to beginners: a single 32rem column, 16px gutters, 44px minimum touch targets, 48px for the primary action. Surfaces are flat. The storefront has no cards and no shadows, with one exception, the sticky cart bar, which earns its lift because it floats over the scrolling menu.

The owner side (dashboard, order editor, PO and menu lists, store settings) is a work tool, not a storefront, and it drops the spanduk voice. It follows a **navy panel and white cards** look: a rounded navy panel (`sidebar` #1f2030) holds the navigation on wide screens and becomes a 56px navy top bar on phones; the pages sit on a pale grey canvas (`frame` #f3f3ef) and put their work on white cards (`card`: `ground` fill, 16px radius, no border). The owner side sets its own typeface, Plus Jakarta Sans (`--font-jakarta`, declared in `app/dashboard/layout.tsx` so it is preloaded for the owner and never fetched by storefronts; Archivo likewise lives in `app/fonts.ts` and is imported only by the storefront, login and home layouts, with a non-preloaded copy in `app/fonts-lazy.ts` for the root not-found; storefront links from the dashboard use `prefetch={false}` so a prefetch cannot inject Archivo preloads), with titles at 24px/700 and slightly tightened tracking, figures in tabular digits. Lime (`brand` #d4ef6a with navy `brand-ink`) marks what is current or next: the active nav pill, the selected filter chip (with a 1px `ink` edge so it reads at 3:1 beside the white chips), the "Tandai …" advance, the store card in the panel and the "all done" panel. The one primary action per screen ("Tambah pesanan", the save buttons) is a navy pill; secondaries are white pills with a 1px `control` edge (#8a8b84, 3.4:1 on white, so input and button boundaries meet WCAG 1.4.11; the order search carries the same edge). Pastel icon tiles (`tile-1`…`tile-4`: peach, lime, lavender, butter, rotating by row) give the PO list, KPI cards and letter-only menu items a face. Payment and state use pastel pills. The login page (`/masuk`) uses the owner tokens too (`data-app="owner"` on its layout, Plus Jakarta Sans): a navy rounded panel with the wordmark and "Masuk untuk mengelola pesanan toko", then a white card holding the form (owner inputs, navy pill "Masuk").

**Key Characteristics:**

- One full-bleed, square-cornered banner strip per PO, filled with the theme's banner color and inverse type; it flips to ink when the PO closes.
- Archivo on its width axis: 75% for PO titles and prices, 87.5% for item names and date numerals, 100% for prose.
- Menu as a price board: flat rows divided by 1px hairlines, prices right-aligned above the stepper, tabular figures everywhere money or quantity appears.
- Ten role tokens and a `t-*` class layer; six store presets with distinct styles plus one neutral set; components never carry raw color or shape.
- Flat at rest; the sticky cart bar is the only shadowed object, and it slides in once.
- Owner board: a 24px bold PO title, four KPI cards with pastel icon tiles that filter the list, underline view tabs with icons, a "Saring" row of small pill filters (lime with a check when chosen, counts in a round badge) and a pill search, orders as separate white cards grouped under dot-marked status headings with a plain-language hint, and a "Yang harus dibuat" card of ordered quantities against the PO quota.
- Selection is always an inversion to ink, never accent.

## Logo

`src/components/brand-mark.tsx` (`LapakPoMark`, plus `LapakPoWordmark`): a price tag tilted −15° with a string hole and a smile cut out (evenodd), no spark dot, one colour via `currentColor`, viewBox 100. Lime on navy in the app (sidebar, phone bar, login, store link card). App icons come from the same artwork (`public/brand/*.svg`, from `larisin-logo-export`): `src/app/icon.svg` and `icon.png` (navy rounded tile, lime mark) for the favicon; `apple-icon.png` and `icon-512-maskable.png` are rendered full-bleed navy squares (the OS rounds them itself), the maskable one with the mark shrunk into the 80% safe zone; `icon-192/512.png` keep the rounded tile. The manifest uses navy `#1f2030` as theme colour and the `#f3f3ef` canvas as background. The logo lime is `#D9EE7D`; the UI `brand` token stays `#d4ef6a`.

## Colors

The palette is a role set, not a color set: each store preset (and the neutral Larisin set used outside storefronts) fills the same ten roles, and the frontmatter carries the default preset, Krem Klasik (also the fallback for any unknown theme key).

### Primary

- **Brick Banner** (`banner`): the solid field of the PO banner strip, the text-selection highlight and the letter mark that stands in for a missing store logo. It is the store's "spanduk" color; in several presets it equals the accent, in others (Pastel, Coklat Bakery, Ceria) it is a softer or darker field so the banner and the action stay distinct.
- **Brick Action** (`accent`): the primary action and every commit control: the "Lanjut" button, the WhatsApp exit, the "Tambah" outline, the stepper border and glyphs, text links on neutral pages, and the global focus ring. On the owner side (neutral set, a deep blue) it fills the "Tandai …" advance button and the save button, outlines the Chat, "Salin …" and "Buka Maps" actions, and marks the focused input border.
- **Banner Cream** (`banner-ink`) and **Action Cream** (`accent-ink`): the inverse type set on the banner and on the accent.

### Neutral

- **Cream Paper** (`ground`): the page background, and the inverse type on any ink field.
- **Roasted Brown Ink** (`ink`): body text, item names, prices; also the field of a closed PO banner and of the selected date chip.
- **Muted Cocoa** (`ink-soft`): descriptions, remaining-quota lines, section labels, the header "Chat" link, the footer attribution, disabled control text.
- **Wheat Hairline** (`line`): the 1px dividers between menu rows, the top edge of the cart bar, disabled outlines.
- **Biscuit Field** (`field`): the cart bar, unselected date chips, hover wash on the "Chat" link.

### Semantic

- **Chili Red** (`danger`): quota errors ("Habis untuk tanggal ini", "Sisa 3, kurangi pesanan", the over-quota warning in the cart bar), and on the owner side form errors, the "Belum bayar" payment badge and the "Ongkir belum diisi" warning. Defined once on the neutral set and inherited by every preset.

### Status (owner side only)

Four order-status roles, defined only on the neutral `:root` set (stores never restyle them) and used only as the 12px dot beside a status heading on the dashboard board:

- **Marigold New** (`st-new`): Baru.
- **Harbor Blue Work** (`st-work`): Dikonfirmasi and Diproses.
- **Leaf Ready** (`st-ready`): Siap and Dikirim.
- **Slate Done** (`st-done`): Selesai and Batal.

### Presets

Each preset is a whole style, not only a palette. It re-declares the theme roles under `[data-theme="…"]` in `src/app/globals.css` and also restyles the storefront's semantic classes (`t-display`, `t-title`, `t-price`, `t-banner`, `t-bleed`, `t-menu`, `t-item`, `t-photo`, `t-btn`, `t-btn-line`, `t-input`, `t-choice`, `t-panel`, `t-bar`…), which live in `@layer components`. Storefront markup keeps only size and spacing utilities on those elements; any property a preset changes (radius, border, shadow, font, case, padding of a menu item, photo size) is set in the class, because a Tailwind utility would otherwise win. Keys are unchanged from the first release so existing stores keep their choice.

| Preset (key)                 | Style                                                                                                                                                                                                                                                                                                                                                                                                                                             | Palette                                                         | Display face                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------ |
| Larisin (`larisin`, default) | The dashboard look on the storefront: Plus Jakarta Sans, a grey `#f3f3ef` canvas, white 16px cards for menu items, panels and the cart bar, a navy rounded banner inset like the sidebar panel, navy pill primary ("Lanjut", "Pesan"), lime pill "Tambah" and steppers with navy text, lime chosen choices with a navy edge, 1px `#8a8b84` input edges. New stores get it (column default since `20261026010000`); `themeKey()` falls back to it. |
| Klasik (`krem-klasik`)       | Full-bleed banner, condensed heavy uppercase, 6px corners, 2px outlines, menu as a ruled list.                                                                                                                                                                                                                                                                                                                                                    | Cream ground, brick banner and accent (frontmatter).            | Archivo 75% width, 800               |
| Neo Brutalism (`ceria`)      | Inset banner and menu cards with 3px black borders and 4–6px hard offset shadows; buttons drop into their shadow when pressed; the chosen delivery option sits pressed in yellow.                                                                                                                                                                                                                                                                 | Butter ground, pink banner, yellow field, electric blue accent. | Space Grotesk 700, uppercase         |
| Flat (`minimal`)             | No outlines and no shadows; menu items are grey tiles; inputs are filled with an underline on focus; sentence-case headings.                                                                                                                                                                                                                                                                                                                      | White, black, one grey field.                                   | Archivo 100% width, 700              |
| Lembut (`pastel`)            | Rounded inset banner, white floating cards with a soft pink shadow, pill buttons, rounded sheet-style cart bar.                                                                                                                                                                                                                                                                                                                                   | Blush ground, pink banner, raspberry accent.                    | Nunito 900                           |
| Kartu Menu (`coklat-bakery`) | A printed bakery menu: centred banner framed by double rules, dashed rules between items, framed photos, underline-only inputs, uppercase letter-spaced buttons, square corners.                                                                                                                                                                                                                                                                  | Parchment ground, espresso banner, caramel accent.              | Fraunces 600 (body stays Archivo)    |
| Galeri (`hijau-daun`)        | Photo-first two-column grid of rounded cards (a letter tile stands in for a missing photo), full-width controls, banner with rounded bottom corners, cart bar in the banner color.                                                                                                                                                                                                                                                                | Sage ground, leaf-green banner and accent.                      | Archivo 112.5% width, 800, uppercase |

The Larisin neutral set (`:root`) is used outside storefronts. Space Grotesk, Nunito and Fraunces load through `next/font` without preload, so a store only downloads the face its preset uses. All presets are light grounds; the build has no dark mode. The owner's theme picker renders each preset's own banner, price and button inside `data-theme`, with a one-line description of the style.

### Named Rules

**The Preset Owns The Style Rule.** A storefront component names roles (`ground`, `ink`, `banner`, `accent`…) and `t-*` classes, never a value or a shape. A new preset adds one `[data-theme]` palette block plus its `t-*` overrides and changes no markup.

**The Inverted Strip Rule.** The PO banner is a solid field with inverse type: `banner` on `banner-ink` while open, `ink` on `ground` once closed. The swap itself is the "closed" signal.

**The One Action Rule.** `accent` belongs to the act of ordering (add, step, continue, ask the owner), to the owner's acts on an order (advance status, save, chat, copy, open Maps) and to focus. Nothing decorative takes it, and it never marks selection, status or payment state. Each order card carries exactly one solid-accent button.

**The Ink Selection Rule.** A selected option inverts to `ink` fill with `ground` type: the chosen date chip, the active dashboard view, the chosen fulfillment option. Accent never means "selected".

**The Dot Only Rule.** The `st-*` roles color the dot beside a status heading and nothing else. On the owner side, payment and PO state use the pale pill pairs instead; buttons never take a status color.

## Typography

**Display Font:** Archivo (variable, with the `wdth` axis loaded via next/font), falling back to ui-sans-serif, system-ui, sans-serif
**Body Font:** Archivo (same family)

**Character:** One grotesque doing two voices. Condensed to 75% and set at 800 it becomes a hand-painted banner; at normal width it is a plain, friendly reading face. The width shift, not a second family, separates announcement from information.

### Hierarchy

- **Display** (800, 2.75rem, line-height 0.95, -0.025em, uppercase, width 75%): the PO title in the full banner on the PO page, "PO tutup" when closed, and the PO title in the dashboard PO banner. Balanced wrapping.
- **Headline** (800, 1.875rem, 0.95, -0.025em, uppercase, width 75%): the PO title in compact banners on the store's PO list; the not-found heading uses the same size and width without uppercase. Under a closed display line, the PO name drops to 700, 1.25rem, uppercase, width 75%. Owner page titles ("#9ZVEB", "Pesanan manual", "Toko belum terhubung") and the "Larisin" wordmark on the login banner use the same size, weight and width at line-height 1.
- **Section** (800, 1.25rem, uppercase, width 75%): owner-side group headings: status headings on the board ("Baru", "Dikonfirmasi"), "Diantar" and "Ambil sendiri", and the order editor's "Isi pesanan", "Pemesan", "Tagihan & status". A status heading is followed by its count in 600, 1rem, `ink-soft`, tabular.
- **Price** (800, 1.5rem, line-height 1, width 75%, tabular figures): every menu price and the cart total; the order editor's Total. The same 800 / 75% / tabular voice scales down to 1.125rem for the total on an order card and up to 1.875rem for production-recap quantities.
- **Title** (700, 1.125rem, 1.25, width 87.5%): menu item names and production-recap item names. Date-chip numerals use the same 87.5% width at 700, 1rem. The store name in the header and the customer name on an order card are 700, 1.125rem at normal width (they are names of people and brands, not banners).
- **Body** (400, 1rem, 1.5): store and PO descriptions, empty-state sentences (1.125rem for the "no PO open" message).
- **Body small** (400, 0.875rem): item descriptions, remaining-quota lines, the item count in the cart bar. The banner meta line ("Kirim Sab, 24 Okt · Tutup Jum, 6 Nov 13.57 WIB") is 500, 0.95rem, line-height 1.375, with each part kept unbroken.
- **Label** (600, 0.875rem, `ink-soft`): control and group labels such as "Pilih tanggal kirim", "PO sebelumnya" and the dashboard's "PO" filter label; also the owner's quiet text actions ("Ubah", "Kembalikan ke …", "Keluar") and the dashboard view tabs. Sentence case, no tracking.
- **Field label** (600, 1rem, `ink`): the label above every form input and the legend of a fieldset ("Nama", "Cara terima", "Jumlah DP").
- **Button** (700, 1.125rem): the primary "Lanjut", the login "Masuk" and the editor's save button; secondary controls (the advance button, outline actions, "Tambah pesanan") use 700 at 1rem.
- **Caption** (400, 0.75rem, `ink-soft`): the footer attribution only.

### Named Rules

**The Width Axis Rule.** 75% width is for the announcement and for money (PO titles, the date banner, page and section headings, prices, totals). 87.5% is for names you scan (menu items, recap items, date numerals). Anything read as a sentence stays at 100%. Width is set with `font-stretch`, which drives Archivo's `wdth` axis.

**The Tabular Money Rule.** Prices, totals and quantities always use tabular figures so the price column and the stepper count do not jitter. This includes the date-banner summary total, status counts, money inputs and the totals panel.

## Layout

A single centered column, max 32rem (512px), with a 16px side gutter on every block. The store header (40px logo or letter mark, store name, "Chat" link) sits at 12px vertical padding. The PO banner runs edge to edge: on phones the column already fills the screen; from 768px up it breaks out to the full viewport width (`margin-inline: calc(50% - 50vw)`) while its text stays aligned to the column.

Rhythm is built from 8, 12, 16 and 20px: 20px banner padding, 16px menu-row padding, 12px gap between photo, text and price column, 8px between date chips and between stacked compact banners, 32px before the "PO sebelumnya" group. The date chips scroll horizontally with snap and a 16px scroll padding; the scrollbar is hidden on phones and thin on desktop, where a ground-colored fade on the right edge hints at more dates.

The column is a flex column that fills the viewport height, so the menu section grows and the cart bar sticks to the bottom (respecting the safe-area inset) with the attribution footer below it.

**Owner shell** (`src/components/owner/owner-shell.tsx`). From 1024px: a 256px navy panel inset 12px from the window with 24px corners, sticky at full height: the lime Larisin mark (`LarisinMark`, 28px) and white wordmark, the store as scope in `sidebar-soft`, the five destinations (Dashboard, Pre Order, Menu, Pelanggan, Toko) as 44px rows with a lime pill on the current one and white/10 hover on the rest, then at the foot a lime card ("Lihat toko seperti pemesan", the slug, a navy arrow disc that turns on hover, opening the storefront in a new tab) and "Keluar" behind an in-place confirmation styled for the dark panel. The canvas beside it holds the page. Below 1024px: a 56px navy top bar (mark, store name, a lime "Lihat toko" pill), the canvas, and the 64px white bottom nav (five equal columns) with a lime pill behind the current icon (hidden on form pages and the invoice); "Keluar" moves to an "Akun" section at the end of the Toko page. Content runs 16px from the edges on phones and 32px from 1024px. `data-app="owner"` sits on a `display: contents` wrapper around the toast provider so the toast takes the owner tokens too.

**Owner flow.** Pre Order is the home page (`/dashboard`) and the only way into orders: there is no separate Pesanan destination. The list → one PO's order board (`/dashboard/po/[id]`) → an order. Editing a PO lives at `/dashboard/po/[id]/ubah`. User-facing titles, buttons and the nav say "Pre Order"; running text may keep the familiar "PO".

**Invoice** (`/dashboard/pesanan/[id]/invoice`, linked as "Invoice" from each order card and from the order editor). On screen a white A4-proportioned paper card (max 52rem, 16px radius) on the canvas, under a toolbar that never prints: Kembali / Ubah pesanan, the navy "Cetak invoice" pill (opens the browser print dialog, where "Simpan sebagai PDF" makes the file to send on WhatsApp), and a warning strip when a delivery order has no ongkir yet. The paper: store name, pickup address and WA top-left (logo when set), "Invoice" 28px/600 and #kode top-right; a rule; "Ditagihkan kepada", "Tanggal pesan", "Diantar"/"Diambil" as labelled facts; the item table (Menu, Jumlah, Harga, Jumlah harga; on phones the unit price drops under the name) between 1px ink rules; a bordered payment stamp (Belum bayar / DP / Lunas in the pill ink colours) beside the totals (Subtotal, Ongkir or "Belum diisi", Diskon, Total, Sudah dibayar, Sisa tagihan); the customer's note, never the internal note; a thank-you line and the bitbaki.com attribution. Cancelled orders carry "Pesanan ini dibatalkan" and no stamp. In print the dashboard frame, nav and toolbar are hidden, backgrounds cleared, and the page is A4 with 16/14mm margins.

**Store link card** (`StoreLinkCard` under the Pre Order list). A navy 24px-radius card: a lime 40px tile with a link icon and "Link toko"; a status pill on the right ("Sekarang membuka **PO …**" with a lime dot, or "Belum ada PO dibuka, pemesan melihat info toko" in `sidebar-soft`); one line on why the link never needs changing; the link as an address field on `sidebar-hover` with the host in `sidebar-soft` and the store path in lime 600; then the lime "Salin link", an outlined "Bagikan ke WhatsApp" (wa.me share text naming the store) and a quiet "Buka toko", both opening a new tab. From 768px the Larisin mark at 288px in lime pokes out of the bottom-right corner (its hole and smile are cut-outs, so the navy shows through), and the content stops 12rem short of the edge so nothing sits on it; phones drop it.

**Ongkir and payment info.** Each PO picks how delivery is charged (`pre_orders.shipping_mode`): **Ongkir flat** (one `shipping_flat_fee`, written into the order by `create_order`; empty = free) or **Ditentukan per pesanan** (`dinamis`, the default: the owner fills the fee later). The PO form shows the choice as two bordered radio tiles under "Diantar", with "Nominal ongkir" and "Kosongkan untuk gratis ongkir." for flat. `shippingPending()` / `shippingFree()` in `lib/domain/shipping.ts` decide everywhere whether a zero fee means "Belum diisi" (dynamic) or "Gratis" (flat): the ongkir chip, filter and KPI, the card detail, invoice and receipt, the checkout summary (flat: Subtotal, Ongkir, Total and "Pesan · Rp …" include it; dynamic: "Diinfokan via WA", "Total sementara"), the order page and the WhatsApp text ("Ongkir: Rp 10.000" + "Total", "gratis", or "menunggu konfirmasi"). The store keeps free-text `payment_info` and an optional QRIS image (Toko → Pembayaran); the order page shows a themed "Cara bayar" panel (hidden once paid or cancelled): "Bayar Rp … , lalu kirim bukti transfer …", one row per line with a `CopyText` button when the line holds a 6+ digit number, and the QRIS at up to 256px with "Buka gambar QRIS". The "Satu langkah lagi" line names only what still waits on the owner.

**Thermal receipt** (`receipt.tsx`, `receipt-page.tsx`; the invoice page with `?ukuran=58|80`, A4 is `?ukuran=a4`). Underline `ViewTabs` above the print button switch A4 · Struk 58 mm · Struk 80 mm; the last choice is remembered on the device (`localStorage`), so an invoice opened from a card goes straight to the owner's paper. The receipt is one narrow column (48 mm print width on 58 mm paper, 72 mm on 80 mm), black only because thermal heads print grey badly, 11px / 12.5px type: centred store name, address and WA; dashed rules between blocks; labelled facts left/right (No., Tanggal, Pemesan, WA, Diantar/Diambil, then the address); each line as the bold menu name, "+ add-on", and "2 x 45.000 … 90.000"; totals right-aligned with a bold "TOTAL Rp …" and "Sisa tagihan"; "*** BELUM BAYAR ***" (or DP, LUNAS, DIBATALKAN); the note; thanks and the bitbaki.com attribution. Chrome rejects `size: 58mm auto`, so `ReceiptPageSize` measures the receipt on `beforeprint` and sets `@page { size: 58mm <height>mm; margin: 2mm 0 }`: one page exactly as long as the receipt. The hint under the button says Android Bluetooth printers usually need a print-service app such as RawBT.

**PO dates** (`PoDates`, on the Pre Order list rows and the order board header). Never one run-on line. Two labelled facts in time order: "Tutup pesanan" (or "Ditutup" once past), then "Dikirim"; a 12px grey label over a 14px/500 value, in a fixed two-column grid so the columns line up from row to row. Nearby days are named ("Hari ini, 15.43 WIB", "Besok, 27 Okt", "Kemarin, …"); other days use the full weekday ("Rabu, 28 Okt"). The time and zone never split across lines.

**Owner order board** (`/dashboard/po/[id]`). Top to bottom: a row with the "← Pre Order" text action; the title row (PO title 24px/700, a state pill, a 44px pencil-only icon button "Ubah Pre Order" (aria-label and tooltip) right after the pill, the PO dates block (below), the navy "Tambah pesanan" pill on the right from 640px); on phones one summary line ("3 pesanan · 2 antar · 1 ambil · Rp 447.000") instead of the KPI strip, and "Tambah pesanan" as a 48px pill floating bottom-right above the bottom nav, in thumb reach. From 768px, on the Pesanan view only, four KPI cards (2 columns, 4 from 1280px: Pesanan, Nilai pesanan, Belum dibayar, Perlu dikonfirmasi), each a 40px pastel icon tile beside a 14px/600 label, then a 28px bold tabular value (money with a grey "Rp" prefix, zeros grey) and a 13px note; "Belum dibayar" and "Perlu dikonfirmasi" are links that apply the matching filter. Then the view tabs (Pesanan, Rekap produksi, Antar & ambil): 48px, 15px/600, an 18px icon from 640px, a 3px navy underline on the active tab and a 1px `line` rule across the board, sticky on the canvas. Tabs never take the pill shape: user testing showed pill tabs beside pill filters read as one control. On the Pesanan view: the "all done" panel when every live order is Selesai; the toolbar (an `ink-soft` "Saring" label, then 36px filter pills with a 44px tap area: Semua / Perlu dikonfirmasi / Belum dibayar / Ongkir kosong with count badges, hidden at zero; the chosen one is lime with an `ink` edge and a check; on phones the row scrolls sideways and scrolls the chosen pill into view; a 44px search by name, #kode or menu that follows typing after a 300ms pause, Enter searching at once, and still a plain GET form without script); a "2 dari 4 pesanan · Tampilkan semua" line while filtered; then the status groups 24px apart, Selesai and Batal folded into a disclosure unless filtered. From 1280px a 320px sticky rail on the right holds "Yang harus dibuat". Rekap produksi pairs the quota list with a preview of the exact WhatsApp text "Salin rekap" copies; Antar & ambil sets Diantar and Ambil sendiri side by side from 1024px.

**Owner customers** (`/dashboard/pelanggan`, [pelanggan.md](docs/pelanggan.md)). The list runs 64rem like Menu: a plain GET search (name, or a phone prefix that accepts 0812…, +62 812… and 62812… alike), then two-column cards (a two-letter `Tile`, name, formatted number, a "N pesanan" pill that turns `positive` from the second order, and the last order date in the store's timezone), newest first, at most 100 rows. Empty and no-match states use `EmptyState`. A customer page is one 36rem form column: name, the number as a read-only field with a hint that a new number is a new customer, address, landmark and owner notes, a sticky Batal / Simpan bar; then "Riwayat pesanan" (20 latest, each row a link to the order) and a red "Hapus pelanggan" with in-place confirmation. "Catat pesanan" opens `/dashboard/pesanan/baru?pelanggan=<id>` with name, number, delivery method and address filled in. On the manual order form ("Pesanan manual", new orders only) the Nama and Nomor WhatsApp fields are comboboxes sharing one suggestion list: after two letters or three digits, up to five matching customers (name, formatted number, "N pesanan") drop under the field after a 200ms pause; arrow keys move, Enter fills (it never submits the form), Esc closes, and picking replaces name, number, delivery method, address and landmark, all still editable for that order. A polite live region announces the count and the fill. Customers fill themselves from every new order; edits by the owner are never overwritten, and the delivery method follows the latest order.

**Owner lists and forms.** Pre Order and Menu lists run up to 64rem: Pre Order rows in one bordered panel with row rules, each row one link to its order board (title, state pill, dates, then "N pesanan ›" on the right; the count excludes cancelled orders, matching the board) with a separate "Ubah" text action, and the store-link box below the list, menu items as bordered row cards in 2 columns from 1024px with a two-letter placeholder when there is no photo. Descriptions stop at 65ch. Forms (order editor, PO, menu, store settings) keep one 36rem column: a "Kembali" text action, the 22px title with a 14px grey description, sections with 16px/600 headings, and a save bar sticky to the bottom of the column (above the bottom nav on phones where it shows).

### Named Rules

**The Price Board Rule.** A menu row reads like GoFood: text on the left (name, a two-line description, the price under it, then the quota) and, when there is a photo, a 104px (6.5rem) square photo on the right with the add control ("Tambah" pill or stepper, 36px) overlapping its bottom edge on a solid `ground` fill and a soft shadow; without a photo the add control sits alone at the top right. The photo is never a hero. Galeri keeps its grid: the photo moves to the top of the card at full width and the control sits at its bottom right.

**The Kitchen Board Rule.** On the dashboard, orders group by status in workflow order (Baru, Dikonfirmasi, Diproses, Siap, Dikirim, Selesai, Batal) and empty groups are hidden. Each group is one bordered panel of order rows; a row reflows by its container width (container queries), never into a wide admin table.

## Elevation & Depth

Flat by default. Depth comes from solid fields (the banner strip, the cart bar's `field` fill against `ground`) and from 1px hairlines, not from shadows. On the owner side depth is one tone step: white cards on the grey canvas, no borders. Hovering a linked card (a PO row, a KPI card) lifts it with `shadow-lift` (`0 6px 24px -12px`, navy at 25%); quick panels, the toast and the floating "Tambah pesanan" use `shadow-float` (`0 12px 40px -12px`, navy at 35%). Both live in `@theme`; highlights and edges on navy surfaces use `sidebar-hover` and `sidebar-edge`; the selected KPI card carries a 2px `ink` ring. Sticky bars (the view switcher, the save bars) sit flat on the `frame` canvas.

### Shadow Vocabulary

- **Sticky lift** (`box-shadow: 0 -6px 16px -10px rgb(0 0 0 / 0.25)`): the cart bar only, cast upward onto the menu it covers.

### Named Rules

**The One Shadow Rule.** The sticky cart bar is the only shadowed element. Rows, chips, banners, cards, buttons and the owner's sticky bars stay flat.

## Shapes

Two corner values do most of the work. The PO banner is square (0) and full bleed: a strip, not a card; the dashboard date banner and the login banner are the same strip. Everything you touch, plus thumbnails, is gently rounded at 6px: buttons, the stepper, date chips, view tabs, inputs, the store logo or letter mark, menu photos, and on the owner side the order card and the totals panel. The payment badge is a small tag at a tighter 4px. Header ghost links (the storefront "Chat", the dashboard "Lihat toko" and "Keluar") are pills (fully rounded), quiet links rather than buttons; the status dot is a 12px circle. Outlined controls and inputs use a 2px border; dividers, card borders and badge borders are 1px.

### Named Rules

**The Square Strip Rule.** A banner strip (PO banner, date banner, login banner) never gets corners, insets or a border. Rounding belongs to things you press and to the containers that hold them.

## Components

### Buttons

Solid, square-ish and unmissable; one primary per screen.

- **Shape:** gently rounded (6px).
- **Primary ("Lanjut", "Tanya owner via WhatsApp"):** `accent` fill, `accent-ink` type, 700 weight, 48px tall, 24px horizontal padding; the WhatsApp variant spans the full cart bar with a 20px message icon.
- **Blocked primary:** when the cart is over quota, "Lanjut" becomes a non-interactive `ground` box with a 2px `line` border and `ink-soft` type, and the danger message above it explains why.
- **Add ("Tambah"):** 2px `accent` outline, `accent` type, 700, 44px tall, 16px padding. Disabled (sold out): `line` border, `ink-soft` type.
- **On-banner exit ("Tanya owner via WhatsApp" on a closed compact banner):** `ground` fill, `ink` type, 600, 44px.
- **On-banner action ("Tambah pesanan" in the dashboard date banner):** the strip's own colors inverted, `banner-ink` fill with `banner` type, 700, 44px, 16px padding, 20px plus icon. It belongs to the banner, so it does not spend the accent.
- **Advance ("Tandai Dikonfirmasi", "Tandai Siap"…):** the order card's one solid action. `accent` fill, `accent-ink` type, 700, 44px, fills the remaining row width, never wraps. While the status saves it reads "Menyimpan…" and dims.
- **Save ("Simpan perubahan", "Simpan pesanan", login "Masuk"):** the primary at 48px and 1.125rem, full remaining width; dims while pending. Its partner "Batal" is a 2px `line` outline with `ink` type at the same height.
- **Outline actions (Chat on an order, "Salin rekap", "Salin daftar antar", "Salin link", "Buka Maps"):** 2px `accent` outline, `accent` type, 700, 44px, 12–16px padding, a 16–20px leading icon. The copy button swaps its icon to a check and its label to "Tersalin" for two seconds (polite live region).
- **Text actions ("Ubah", "Kembalikan ke …", "Kembali", "Keluar", "Lihat toko"):** no fill, `ink-soft` type at 600, 40px tall with a 16px leading icon, `field` wash on hover; 6px rounded on cards and pages, pills in the header. They are pulled 8px left so the icon aligns with the text above.
- **Focus:** global 2px `accent` outline at 2px offset on every focusable element. No hover color shifts on solid buttons.

### Quantity Stepper

Replaces "Tambah" once the quantity is 1 or more: a 2px `accent`-bordered, 6px-rounded group of a 44px minus button, a centered tabular count (700, 1.125rem, live region) and a 44px plus button. Plus disables at the remaining quota (glyph drops to `line`).

In the owner's order editor every menu line shows its stepper at once, and it is neutral: a 2px `line` border with `ink` glyphs (minus drops to `line` at zero), so the save bar keeps the screen's only solid accent. The line's text column reads the name in 700, then price and the quota hint ("Rp 45.000 · sisa 15") in body small `ink-soft`; over quota, a `danger` 600 line says so but the owner may still save.

### Chips (Date picker)

- **Style:** 64px square, 6px radius, weekday in 0.75rem over the day-and-month at 700 and 87.5% width. Unselected: `field` fill, `ink` type.
- **State:** selected chip inverts to `ink` fill with `ground` type and carries `aria-current="date"`. Used on the owner dashboard (the storefront has no date picker since every PO has a single delivery date); today's chip reads "Hari ini" in place of the weekday.

### Segmented controls

- **View switcher (order board: Pesanan, Rekap produksi, Antar & ambil):** a row of three 44px, 6px-rounded tabs in label type. Inactive: `ink-soft` text, `field` wash on hover. Active: `ink` fill, `ground` text, `aria-current="page"`. Sits in the flat sticky bar under the date banner.
- **Choice tiles (editor "Cara terima": Ambil sendiri / Diantar):** two 48px, 6px-rounded tiles in a 2-column grid wrapping visually hidden radios. Unchosen: 2px `line` border. Chosen: `ink` border and fill, `ground` text. Keyboard focus draws the accent outline on the tile.

### Inputs / Fields

- **Style:** 48px tall, full width, 2px `line` border, `ground` fill, `ink` text at 1rem, 12px side padding, 6px radius. The field label sits 6px above. Selects and textareas share the style (textareas grow with 12px vertical padding). The dashboard PO filter is the same select beside an `ink-soft` "PO" label.
- **Focus:** the border shifts to `accent`; the shift replaces the outline on text fields.
- **Money:** an `ink-soft` "Rp" prefix inside the field (40px left padding), digits grouped Indonesian-style as you type, tabular.
- **Error:** a `danger` 600 body-small line under the field; a form-level error is a 2px `danger`-bordered, 6px-rounded box with `danger` 600 text and `role="alert"` above the form.

### Order Row (owner, `order-card.tsx`)

A ticket on the kitchen board, as its own white card, folded by default so the board reads at a glance. The card reads its container: under 42rem it is two lines, wider it is one.

- **Folded:** the customer name (600, a small note icon when the buyer left a note) over the items in one truncated `ink-soft` line ("Risoles Mayo (isi 10) ×2, Bolu Pandan ×1") with a chevron, both inside one toggle button (`aria-expanded`); the total right-aligned at 600, tabular; then the payment button, a 32px warning disc when a delivery has no shipping fee yet (`sr-only` "Ongkir belum diisi"), and the lime advance on the right.
- **Unfolded (tap the name):** below a `rule` divider, labelled facts: Pesanan (the full item list, one per line, since the folded line truncates), Kode, Cara terima (bike or store icon, time note), Alamat, Catatan pemesan, Dibayar lewat, the missing-ongkir sentence; then Chat (white pill with the number, opens WhatsApp in a new tab), Ubah and Invoice text actions.
- **Advance:** a 40px solid lime pill; under 32rem it shows only the next status with an arrow ("Dikonfirmasi →"), wider "Tandai Dikonfirmasi →"; its accessible name is always "Tandai …". A cancelled order shows in `ink-soft` with no payment button and no advance.
- **Payment button (`payment-button.tsx`):** the payment pill made tappable (32px, pastel tone of its state, chevron). It opens "Catat pembayaran" with the customer and total: a lime "Lunas · Rp …" one-tap button, a DP amount with "Simpan DP" (an amount at or above the total records Lunas), method chips (Transfer, QRIS, COD, Tunai; navy when chosen), "Simpan metode" when only the method changes on a paid order, and "Kembalikan ke Belum bayar". Under 640px it is a bottom sheet over a navy/30 scrim; wider it drops below the pill. Escape and outside taps close it. Saving uses `setPayment` (same rules as the editor: the paid amount is kept only for DP) and toasts "Contoh Rina dicatat Lunas." with "Urungkan".
- **Shipping button (`shipping-button.tsx`):** on a delivery without a fee, a 32px warning pill (triangle, plus "Ongkir" from 32rem) opens "Isi ongkir" with the customer, one Rp amount (autofocused, Enter saves) and a navy "Simpan". In the unfolded detail a filled fee reads "Rp 15.000" with an "Ubah ongkir" text action that opens the same panel. Saving uses `setShippingFee` (0 stays reserved for "belum diisi", so a save must be above 0) and toasts "Ongkir Contoh Rina dicatat Rp 15.000." with "Urungkan". Both quick panels share `quick-panel.tsx` (`useQuickPanel`, `QuickSheet`): focus moves into the panel on open and returns to the trigger on close (or to the card's toggle when the trigger is gone, as after filling a missing fee); as a phone bottom sheet it is `aria-modal` and keeps Tab inside; on wider screens it opens above the trigger when there is no room below. The root viewport sets `interactiveWidget: "resizes-content"` so the Android keyboard shrinks the page instead of covering the sheet.
- **Landmarks:** the order board is one `main` (summary, view switcher, list and the floating action); the shell panel is `aside` "Panel Larisin" and the quota rail is labelled by its "Yang harus dibuat" heading. Links whose visible text differs from what a screen reader needs (Chat with the number) keep the visible text as the name and add the rest as `sr-only`, so voice control can say what it sees.
- **Touch targets:** controls drawn smaller than 44px (the 32px payment and ongkir pills, the 36px "Tandai semua …", the phone top bar's "Lihat toko", "Rekap lengkap") carry the `hit-44` utility, an invisible ::after that grows the tap area to 44×44 without changing the drawn size. Method chips and panel text buttons are 44px tall.
- **Feedback and undo:** advancing shows a toast ("Contoh Rina dipindah ke Dikonfirmasi." with "Urungkan"); a failed save says so with "Coba lagi". Older mistakes are fixed through Ubah.

### Add-on (owner `menu?tab=addon`, `addon-form.tsx`, `addon-picker.tsx`; store `addon-sheet.tsx`)

See `docs/addons.md` for the rules. **Owner:** the Menu page carries underline `ViewTabs` (Menu, Add-on); the add-on tab lists white cards with a pastel tile holding a plus-circle, the name, "+Rp 5.000" (or "Gratis"), "Dipakai di 2 menu" (the count only; the menus are in the form) (warning ink "Belum dipasang ke menu" when unattached) and Nonaktifkan with the in-place confirmation. The add-on form has name, an Rp price (0 allowed), a checklist of menus and the active switch; edit adds "Hapus add-on" below the form. The menu form gains an "Add-on" checklist (prices on the right) and menu rows show "Add-on: …". The PO form shows "Add-on: …" under each menu. In the order editor each menu keeps its plain stepper, add-on lines sit indented beneath it ("+ Taburan keju", unit price, own stepper), and "Dengan add-on" opens a quick panel to add one portion with the chosen add-ons. Recap rows list add-on counts indented under the menu ("+ Taburan keju 2"); cards read "Bolu Pandan + Taburan keju ×2"; the invoice lists add-ons under the menu with the unit-price breakdown. **Store:** a menu with add-ons shows no extra hint (tried "Bisa tambah …", dropped as noise when extras apply to most menus); its "Tambah" opens a native `<dialog>` sheet (`t-sheet`: ground, top rule, rounded top on phones, centred card from 640px; Neo Brutalism adds its hard border and shadow) with the menu and per-portion price, `t-choice` check rows ("+Rp 5.000" / "Gratis"), a stepper capped by the remaining quota and "Tambah · Rp 75.000"; the row then reads "3 di keranjang". It is rendered outside the menu list so theme rules for menu rows never reach it. Checkout lists each line with its add-ons, "Rp 75.000 per porsi", a stepper and the line total.

### Categories (owner `menu?tab=kategori`, `category-form.tsx`; store `menu.tsx`)

A category is a heading that groups menus, like a printed menu book ("Dimsum Ori" holding "isi 6", "isi 8", "frozen isi 10"); one menu sits in at most one category, and deleting a category leaves its menus uncategorised. **Owner:** the Menu page has a third underline tab, Kategori, between Menu and Add-on: white cards with a pastel folder tile, the name, "3 menu" (warning ink "Belum ada menu") and the description truncated; the form has name, description and a checklist of every menu, where menus already in another category say "di Dimsum Keju" and move on save. The menu form gets a "Kategori" select (or a "Buat kategori" link when there are none), and the menu list groups its cards under 14px/600 category headings with a count, "Tanpa kategori" last. **Store:** when the PO's menus use categories, each group opens with the category name in `t-heading` (20px) and its description in `ink-soft`, then its own `t-menu`; uncategorised menus follow under "Lainnya"; with no categories at all the list has no headings. With two or more groups a Grab-style `CategoryNav` sits above them: a `t-catnav` bar sticky to the top (Larisin: translucent canvas with blur) holding sideways-scrolling `t-chip` links (40px; the current one in the accent, Larisin lime with an ink edge). Tapping scrolls smoothly (instant under reduced motion) to the section, whose `scroll-mt-16` keeps its heading clear of the bar, and sets `#kategori-…`; while reading, the chip of the last section whose top passed the bar lights up, the last one at the page end, and the lit chip scrolls into view in the bar. A floating `t-btn` pill "Menu" (list icon, 44px, centred near the bottom and raised above the cart bar when it shows) opens a `t-sheet` dialog listing every category with its menu count and a "Tutup" pill; choosing one closes the sheet and jumps to it. Menus keep their full names inside a category (short names like "Isi 6" were tried and dropped at the owner's request); a description equal to the category's is not repeated.

### Status group header

The status heading, its plain-language meaning in 13px grey ("Sudah jadi, tinggal diambil atau diantar"), and, when two or more orders in the group can move on, a `brand-ink` text button "Tandai semua Siap" (or "Majukan semua" when the next steps differ) that advances them together and offers "Urungkan" in the toast.

### Toast (owner, `toast.tsx`)

One message at a time, bottom-centre on phones (above the floating action and bottom nav), bottom-right on desktop: a navy `ink` bar, radius 16, a soft floating shadow, a lime check or a red alert icon, the sentence, one lime action and a round close button. It enters with a 200ms rise under `prefers-reduced-motion: no-preference` and leaves after 7 seconds.

### In-place confirmation (owner, `confirm-button.tsx`)

For taps that are easy to make by accident and costly to undo by a beginner: "Keluar" ("Keluar dari akun ini?") and "Nonaktifkan" on a menu item ("Sembunyikan dari pemesan?"). The button turns into the question with a navy pill "Ya" and an outlined "Batal"; on the dark panel (`tone="dark"`) the question is white, "Ya" is lime and "Batal" a white/25 outline. No modal.

### Pills (owner, `ui.tsx`)

24px, fully rounded, 12px/500, a pale tint with dark ink of the same hue, never squeezed. Payment: "Belum bayar" negative, "DP · sisa Rp 85.000" warning, "Lunas" positive. PO state: "Dibuka" positive, "Draf", "Ditutup" and "Nonaktif" neutral.

### Status Heading

14px/600 sentence case, led by an 8px `st-*` dot and followed by the group's count in `ink-soft` regular tabular. The dot is decorative (`aria-hidden`); the label carries the meaning.

### KPI Strip and Quota Panel (signature, owner)

The KPI strip answers "how does this PO stand?" in four figures computed from the orders (`daySummary`, `attention` in `src/lib/domain/kitchen.ts`): live orders with the antar/ambil split, their value, what is still to collect, and how many wait for confirmation (with missing shipping fees in the note, in warning ink).

The copy button reports honestly: "Tersalin" only when the copy succeeded, otherwise "Gagal menyalin, tekan lama teksnya".

"Yang harus dibuat" on the Pesanan tab lists only the menu lines already ordered (qty > 0; "Belum ada yang dipesan." when none), while the Rekap produksi tab lists every menu line of the PO (`quotaRecap`), most ordered first: the name, the quantity to make at 18–24px tabular, and, when the line has a quota, a 6px navy `ink` bar on an `active` track at the true ratio (lime on white would sit near 1.1:1, too faint to read) with "Kuota 15 · sisa 10" under it; a full quota turns the bar and the line `danger` ("Kuota 15 habis"). Lines without a quota say "Tanpa kuota". The login page keeps the full-bleed strip with the "Larisin" wordmark.

### Totals Panel and Save Bar (owner editor)

- **Totals panel:** a white card (16px radius, 16px padding), tabular. Subtotal in `ink-soft` label over value, then Total at 800 with its value in the price voice, then "Sisa tagihan" when a DP is set.
- **Save bar:** sticky to the bottom of the column, bleeding to the column edges, `frame` fill, 1px `line` top edge, 12px top padding and the safe-area inset below. "Batal" white pill on the left, the navy save pill filling the rest.

### Lists (Menu rows)

- **Divider:** 1px `line` bottom border between rows, none after the last.
- **Padding:** 16px vertical, 14px gap between text and photo; no background, no card (themes such as Larisin and Flat may give rows their own card or tile).
- **Quota line:** `ink-soft` "Sisa N", switching to `danger` at 600 when sold out or over quota.

### Navigation (Store header)

Logo (or a 40px `banner` letter mark with the store's initial at 800), the store name truncated to one line, and a "Chat" ghost pill (`ink-soft`, 600, 0.875rem, 40px tall, `field` wash on hover) linking to the owner's WhatsApp.

The owner header follows the same pattern without a mark: the store name (700, 1.125rem, truncated), then "Lihat toko" (underlined) and "Keluar" (with a logout icon) as the same ghost pills.

### PO Banner (signature)

The spanduk. Full-bleed strip, square, 20px vertical padding. Open: `banner` field, display title, then the meta line "Kirim … · Tutup … WIB". Closed: `ink` field, "PO tutup" as the display line, the PO name beneath it, "Sudah tutup …" in the meta line, and a way out to the owner on WhatsApp. On the store's PO list the banner is compact (headline size, h2) and the whole strip is a link with an underlined "Lihat menu" and chevron.

### Cart Bar (signature)

Sticky to the bottom of the column, `field` fill, 1px `line` top edge, the sticky-lift shadow. Left: "N item" in body small over the total in the price style. Right: the primary "Lanjut". Appears only when something is in the cart (or the PO is closed, where it holds the WhatsApp exit), sliding up from below in 240ms on `cubic-bezier(0.16, 1, 0.3, 1)`, only under `prefers-reduced-motion: no-preference`.

### Attribution footer

Centered caption in `ink-soft`: "Dibuat dengan Larisin oleh bitbaki.com", the link underlined. Required on every buyer and owner page and never larger or louder than this.

## Do's and Don'ts

### Do:

- **Do** set PO titles uppercase at 800 weight, 75% width, line-height 0.95 and -0.025em tracking, on a full-bleed square banner strip.
- **Do** set every price and total in the price style (800, 75% width, tabular figures), right-aligned above the add control.
- **Do** flip the banner to `ink` on `ground` and lead with "PO tutup" when a PO closes, and always give a WhatsApp way out to the owner.
- **Do** reference role tokens only (`ground`, `ink`, `ink-soft`, `line`, `field`, `banner`, `banner-ink`, `accent`, `accent-ink`, `danger`, plus the four `st-*` status roles on the owner side), so any of the six presets restyles the page without markup changes.
- **Do** keep touch targets at 44px minimum and the primary action at 48px, inside a 32rem column with 16px gutters.
- **Do** gate entrance motion behind `prefers-reduced-motion` (`motion-safe`).
- **Do** group owner orders under status headings marked by an 8px `st-*` dot, as separate white cards per order, with one navy primary per screen, lime for what is current or next, and white outlined pills elsewhere.
- **Do** show selection by inverting to `ink` fill and `ground` type (date chips, view tabs, choice tiles).
- **Do** build form fields 48px tall with a 2px `line` border that shifts to `accent` on focus, and prefix money fields with an `ink-soft` "Rp" and grouped tabular digits.

### Don't:

- **Don't** put storefront menu items or POs in cards or tiles; menu rows are flat and separated by 1px `line` hairlines. On the owner side, bordered panels and row cards are the norm.
- **Don't** paint cards, text or buttons in status colors; `st-new`, `st-work`, `st-ready` and `st-done` color only the heading dot.
- **Don't** use `accent` for selection or state: selected tabs and chips are `ink`, and payment badges use `danger`, `ink` and `field`.
- **Don't** add shadows to anything but the sticky cart bar.
- **Don't** round, inset or border the PO banner.
- **Don't** write raw colors (hex, Tailwind palette colors, black/white alphas) in components; add or adjust a role token instead.
- **Don't** introduce another typeface on the storefront side; vary Archivo's width and weight instead. (The owner dashboard is the one exception: it runs on Plus Jakarta Sans.)
- **Don't** spend `accent` on decoration; it marks actions (ordering on the storefront, acting on an order in the dashboard) and focus.
- **Don't** let Larisin or bitbaki.com branding appear on a storefront anywhere but the caption-size footer attribution.
