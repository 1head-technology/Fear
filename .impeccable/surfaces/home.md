# Home

Mode: **Operate**. Inherits the fixed **Quiet Ledger** world in `DESIGN.md` and the financial truthfulness constraints in `PRODUCT.md`.

## Purpose and hierarchy

Help users check an account's balance and recent activity quickly. The mobile-first screen places account identity and a prominent balance above the selected account's latest five transactions, ordered by date descending. The balance area supplies the account context, so the transaction card begins directly with activity instead of repeating a section title and account name. The repeated page header is omitted; Accounts remains available in the primary navigation.

## Interaction and data

- Swipe the horizontal balance carousel, use its previous/next buttons, or focus it and press the left/right arrow keys to select an account. A position label identifies the current account; boundary buttons are disabled.
- Selection loads that account's real API activity. Superseded transaction requests are canceled, stale responses cannot overwrite the selection, and the active request is canceled when leaving the surface.
- Balances and transaction amounts use exact monetary formatting and explicit currencies. Income and outgoing activity have signed amounts; currencies are never combined into an inferred total.
- A horizontally extensible quick-action rail sits between the balance and recent activity. Its first action opens the expense flow; future actions join the same rail without displacing the transaction list.
- Transaction entry is a two-step, amount-first sheet. The first step asks only for type and amount. The second uses focused sheets for category and account selection, keeps the current local date visible as a read-only default until the custom date picker is implemented, and exposes an optional note textarea directly. Moving between steps preserves the draft; closing the sheet resets it. Category loading, retryable failure, no available categories, and no search results remain explicit, and the final action names whether it will add an expense or income.
- When recent activity is available, `Show all` is the final action inside the transaction list and links to `/transactions?accountId=<selected-account-id>`. This destination currently states that full transaction history will be available later and offers a return to Home; it is a future placeholder, not a completed history workflow.

## States

Account loading, account-load failure with retry, and no accounts have explicit states; the empty state links to account creation through Accounts. Each balance has independent loading and retryable failure states. Transactions provide loading, retryable error, empty, and populated states. Changing accounts clears the previous transaction list before fetching the new one.

## Surface expression

The centered balance uses `clamp(2.125rem, 9vw, 2.75rem)`, weight 650, and tabular numerals. This larger figure is a Home-specific expression of the Revolut brief, not a change to the global typography scale. The quick-action rail uses compact circular icon wells with labels beneath, while the transaction list uses the existing softly lifted card language and semantic theme colors. Liquid glass remains a restrained functional layer for the shell header and navigation.

The home background has a user-approved aurora wash: two slow, overlapping fields of light derived from the active brand hue, with a static surface veil behind the balance and a fade toward the transaction list. This is a Home-specific exception to the global restriction on decorative gradients. Content cards remain opaque, and other routes retain the quiet surface.

The wash runs automatically with staggered 12- and 15-second cycles, beginning mid-motion. There is no manual pause control or saved pause preference. Reduced-motion preference removes animation; forced-colors mode removes the decoration. Animation pauses when the page is hidden or the field is offscreen. The effect uses CSS transforms without dependencies or a rendering loop.

`DESIGN.md` and `.impeccable/design.json` remain authoritative for the shared design system.
