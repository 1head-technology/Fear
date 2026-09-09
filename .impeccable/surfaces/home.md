# Home

Mode: **Operate**. Inherits the fixed **Quiet Ledger** world in `DESIGN.md` and the financial truthfulness constraints in `PRODUCT.md`.

## Purpose and hierarchy

Help users check an account's balance and recent activity quickly. The mobile-first screen places account identity and a prominent balance above the selected account's latest five transactions, ordered by date descending. The repeated page header is omitted; Accounts remains available in the primary navigation.

## Interaction and data

- Swipe the horizontal balance carousel, use its previous/next buttons, or focus it and press the left/right arrow keys to select an account. A position label identifies the current account; boundary buttons are disabled.
- Selection updates the account name above Transactions and loads that account's real API activity. Superseded transaction requests are canceled, stale responses cannot overwrite the selection, and the active request is canceled when leaving the surface.
- Balances and transaction amounts use exact monetary formatting and explicit currencies. Income and outgoing activity have signed amounts; currencies are never combined into an inferred total.
- `Show all` links to `/transactions?accountId=<selected-account-id>`. This destination currently states that full transaction history will be available later and offers a return to Home; it is a future placeholder, not a completed history workflow.

## States

Account loading, account-load failure with retry, and no accounts have explicit states; the empty state links to account creation through Accounts. Each balance has independent loading and retryable failure states. Transactions provide loading, retryable error, empty, and populated states. Changing accounts clears the previous transaction list before fetching the new one.

## Surface expression

The centered balance uses `clamp(2.125rem, 9vw, 2.75rem)`, weight 650, and tabular numerals. This larger figure is a Home-specific expression of the Revolut brief, not a change to the global typography scale. The transaction list uses the existing softly lifted card language and semantic theme colors. Liquid glass remains in the existing shell header and navigation.

No new system decisions are introduced. `DESIGN.md` and `.impeccable/design.json` remain authoritative and unchanged by this surface record.
