# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who want to understand and manage their personal finances by keeping multiple financial accounts in one place. Their work includes tracking balances, income, expenses, transfers, savings, budgets, and investment or trading activity.

## Product Purpose

The product provides one coherent place to track a user's finances across different accounts. It should help users understand what they have, where their money goes, and how their budgets, savings, investments, and other financial activity are progressing.

Success means users can maintain an accurate, useful view of their finances without needing several disconnected tools.

## Positioning

The product aims to offer a broad set of personal-finance capabilities for free rather than requiring payment for the core experience. If the product gains users, an optional Pro plan may later add extra features; the free-versus-Pro boundary is deliberately undecided.

## Operating Context

The current product is a mobile-first web application backed by the sibling Prostamol service. Users authenticate, manage multiple accounts and currencies, and record or review financial activity. Manual account and transaction management is the current foundation.

## Capabilities and Constraints

- Current backend contracts cover authentication, passkeys, accounts, balances, transactions, transfers, categories, budgets, and savings goals.
- Monetary values must remain exact and must not be combined across currencies without a real conversion contract.
- The current frontend has working authentication, session restoration, account creation, and account summaries. Other product areas are at different stages of implementation.
- Bank API synchronization and AI integrations are desired future capabilities, not current product claims.
- Investment and trading tracking is part of the intended product scope. Its exact instruments, workflows, and data sources remain open decisions.
- The product is initially free. Any future Pro plan, pricing, entitlements, or launch timing remains undecided.

## Brand Commitments

"Fear" is an internal project name, not the public product name. The public name is undecided.

The supplied interface direction is inspired by Revolut and Bilance and uses liquid-glass elements. Reference assets live in `../Fear_design_references`.

## Evidence on Hand

- The current Vue application and its tests provide implemented product behavior.
- `docs/rebuild-plan.md` records the reviewed frontend and backend capability map and known correctness risks.
- The sibling `../Prostamol` project is the backend authority.
- `../Fear_design_references` contains reference images and a money-management design system.
- No public name, production logo, customer evidence, testimonials, pricing, bank-sync contract, AI contract, or investment-data contract has been confirmed. Future work must not fabricate them.

## Product Principles

1. Give users one trustworthy view across their financial accounts and activities.
2. Prefer truthful, exact financial information over decorative or inferred claims.
3. Keep the core experience broadly useful and free while leaving optional future Pro features open.
4. Expand progressively into bank synchronization, AI assistance, and investment tracking without presenting future capabilities as available today.
5. Make complex financial management feel clear and manageable on mobile.
