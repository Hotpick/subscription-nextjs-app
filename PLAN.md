# Transactions Management Dashboard — Project Plan

## Overview

A professional-grade Transactions Management Dashboard for a streaming service.
Customers can review transaction history, download invoices, and retry failed payments in bulk.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 16.2.6 (App Router) | SSR, API routes, file-based routing |
| Language | TypeScript | Type safety throughout |
| Styling | Tailwind CSS v4 (`@theme inline`, oklch) | Utility-first, native CSS variables |
| Components | shadcn/ui (base-ui/react) | Accessible, easy to theme |
| Mock Data | In-memory module (`lib/mock-data.ts`) | Zero setup, no deps, sufficient for simulation |
| Notifications | sonner | Toast notifications |
| Icons | lucide-react | Consistent icon set |

---

## Visual Design

- **Theme:** Dark mode only (Spotify-style)
- **Colors:** `#121212` bg · `#1DB954` green accent · `#282828` surface · `#E91429` red · `#B3B3B3` subdued
- **Color space:** oklch throughout (`globals.css`)
- **Font:** Geist Sans / Geist Mono (Next.js defaults)
- **Style language:** Uppercase tracking labels, pill-shaped badges, large bold stat values, muted subdued text

---

## Functional Requirements

### 1. Transaction List
- Display: Transaction ID, Description, Amount, Date, Status badge
- 15 mock rows defined in `lib/mock-data.ts` (5 Failed, 8 Success, 2 Pending)
- Paginated: 8 rows per page → 2 pages
- Row hover highlight (`hover:bg-white/5`)

### 2. Status Filter
- Pill-style tabs: All | Success | Failed | Pending
- Filters the table; resets to page 1 and clears selection on change

### 3. Summary Stats Bar
- Total Spend (sum of successful transactions) — Spotify green
- Success Rate (success / total) — Spotify green
- Failed Count — Spotify red
- Pending Count — muted foreground
- Each stat has a colored lucide icon badge

### 4. Download Invoice
- Icon-only button on every row (Download icon)
- Clicking: enters 2-second "Generating PDF…" loading state (spinner)
- After 2s: browser downloads a dummy PDF via programmatic `<a>` click
- Toast: "Invoice for #txn_xxx downloaded" on success, error toast on failure

### 5. Batch Retry Failed Payments
- Checkboxes appear only on rows with `Failed` status and `retryState !== 'retrying'`
- "Retry Selected (N)" button appears alongside status filter when ≥1 checkbox is checked
- Button stays visible as "Retrying…" (spinner) while any selected row is in-flight
- On click: fires concurrent POST /api/retry for each selected ID
- Each row independently shows spinner + green "Retrying" text while its request is in-flight
- On resolve (1–4s random delay):
  - 80% chance: row status → `Success` (permanent via `updateTransaction`, checkbox gone)
  - 20% chance: row stays `Failed` + error toast; checkbox re-appears (re-selectable)
- `isRetrying` is scoped to the current page's rows only

---

## Pages & Routes

| Path | Description |
|---|---|
| `/` | Redirects to `/transactions` |
| `/transactions` | Main functional page |
| `/dashboard` | Empty placeholder |
| `/settings` | Empty placeholder |
| `/api/transactions` | GET — returns paginated transaction list |
| `/api/retry` | POST `{ id }` — simulates retry with random delay |
| `/api/invoice/[id]` | GET — returns dummy PDF blob |

---

## State Management

All state lives in React (no external state library). State was lifted during development to allow RetryButton to sit alongside StatusFilter in the layout.

| State | Location | Type |
|---|---|---|
| Transactions list | `useTransactions` hook | `Transaction[]` |
| Loading / error | `useTransactions` hook | `boolean` / `string \| null` |
| Active status filter | `TransactionsPage` | `'All' \| TransactionStatus` |
| Current page | `TransactionsPage` | `number` |
| Selected row IDs | `TransactionsPage` | `Set<string>` |
| Per-row retry state | `TransactionsPage` | `Map<string, RetryState>` |
| Per-row invoice state | `TransactionRow` | `'idle' \| 'generating'` |

---

## Row State Machine (Failed rows)

```
idle ──[select + Retry Selected]──► retrying (spinner, green text)
                                         │
                              ┌──────────┴──────────┐
                           80% success           20% failure
                              │                     │
                           success              failed + toast
                         (permanent)           (re-selectable)
```

---

## Folder Structure

```
src/
├── app/
│   ├── layout.tsx                  # Root layout (Toaster, fonts)
│   ├── page.tsx                    # Redirect → /transactions
│   ├── globals.css                 # Tailwind v4 + Spotify dark theme (oklch)
│   ├── transactions/
│   │   └── page.tsx                # Main transactions page
│   ├── dashboard/
│   │   └── page.tsx                # Placeholder
│   ├── settings/
│   │   └── page.tsx                # Placeholder
│   └── api/
│       ├── transactions/
│       │   └── route.ts            # GET transactions (paginated)
│       ├── retry/
│       │   └── route.ts            # POST retry (80/20 random, 1–4s delay)
│       └── invoice/
│           └── [id]/
│               └── route.ts        # GET dummy PDF blob
├── components/
│   ├── layout/
│   │   └── AppShell.tsx            # Minimal shell (no sidebar)
│   ├── transactions/
│   │   ├── TransactionsPage.tsx    # All page state (filter, page, selection, retry)
│   │   ├── StatsBar.tsx            # 4 stat cards with icons
│   │   ├── StatusFilter.tsx        # Pill-style All/Success/Failed/Pending tabs
│   │   ├── TransactionsTable.tsx   # Pure display table, uppercase headers
│   │   ├── TransactionRow.tsx      # Single row, pill badges, hover state, invoice download
│   │   └── RetryButton.tsx         # "Retry Selected" button (shown alongside StatusFilter)
│   └── ui/                         # shadcn/ui (Badge, Button, Card, Checkbox, Table, Tabs…)
├── hooks/
│   └── useTransactions.ts          # Fetches /api/transactions, AbortController, updateTransaction
├── types/
│   └── transaction.ts              # Transaction type + TransactionStatus union
└── lib/
    ├── mock-data.ts                # 15 hardcoded mock transactions (single source of truth)
    └── utils.ts                    # shadcn cn() utility
```

---

## Mock Data (15 rows)

| # | Description | Status |
|---|---|---|
| 1 | Monthly Plan - Standard | Success |
| 2 | Monthly Plan - Standard | Failed |
| 3 | Premium Upgrade | Success |
| 4 | Family Plan Renewal | Success |
| 5 | Monthly Plan - Standard | Failed |
| 6 | Annual Plan | Success |
| 7 | Monthly Plan - Standard | Pending |
| 8 | Premium Upgrade | Failed |
| 9 | Family Plan Renewal | Success |
| 10 | Monthly Plan - Standard | Success |
| 11 | Monthly Plan - Standard | Failed |
| 12 | Annual Plan | Success |
| 13 | Premium Upgrade | Success |
| 14 | Monthly Plan - Standard | Pending |
| 15 | Family Plan Renewal | Failed |

---

## Completed Build Order

1. Scaffold Next.js project
2. Install deps (shadcn/ui, sonner, lucide-react)
3. Configure Tailwind v4 + Spotify dark theme in `globals.css` (oklch, semantic tokens)
4. Create `lib/mock-data.ts` with 15 transactions
5. API routes (read from mock-data, simulate delays in-process)
6. Types (`transaction.ts`)
7. `useTransactions` hook (AbortController, error state, `updateTransaction`)
8. AppShell layout (sidebar removed)
9. StatsBar (icon badges, Spotify green/red colored values)
10. StatusFilter (pill-style tabs, cursor-pointer, full-width on mobile)
11. TransactionsTable (pure display, uppercase tracking headers)
12. TransactionRow (pill badges, row hover, icon-only invoice button)
13. RetryButton (alongside StatusFilter, uppercase tracking text)
14. Retry state lifted to TransactionsPage; `isRetrying` scoped to current page
15. Placeholder pages (Dashboard, Settings)
