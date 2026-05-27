# Transactions Management Dashboard — Project Plan

## Overview

A professional-grade Transactions Management Dashboard for a streaming service.
Customers can review transaction history, download invoices, and retry failed payments in bulk.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 15 (App Router) | SSR, API routes, file-based routing |
| Language | TypeScript | Type safety throughout |
| Styling | Tailwind CSS | Utility-first, fast iteration |
| Components | shadcn/ui | Accessible, unstyled-by-default, easy to theme |
| Mock Data | In-memory module (`lib/mock-data.ts`) | Zero setup, no deps, sufficient for simulation |
| Notifications | sonner (ships with shadcn) | Toast notifications |

---

## Visual Design

- **Theme:** Dark mode only
- **Brand feel:** Spotify-style — `#121212` bg, `#1DB954` green accent, `#282828` surface
- **Font:** Geist (default Next.js 15)

---

## Functional Requirements

### 1. Transaction List
- Display: Transaction ID, Description, Amount, Date/Time, Status badge
- ~15 mock rows defined in `lib/mock-data.ts` (5 Failed, 8 Success, 2 Pending)
- Paginated: 8 rows per page → 2 pages

### 2. Status Filter
- Tabs: All | Success | Failed | Pending
- Filters the table; resets to page 1 on change

### 3. Summary Stats Bar
- Total Spend (sum of all successful transactions)
- Success Rate (success count / total)
- Failed Count
- Pending Count

### 4. Download Invoice
- Button on every row
- Clicking: enters 2-second "Generating PDF..." loading state
- After 2s: browser downloads a dummy PDF file
- Toast: "Invoice for #txn_xxx downloaded"

### 5. Batch Retry Failed Payments
- Checkboxes appear only on rows with `Failed` status
- "Retry Selected" button appears when ≥1 checkbox is checked
- On click: fires concurrent POST /api/retry for each selected row
- Each row independently shows a spinner while its request is in-flight
- On resolve (1–4s random delay):
  - 80% chance: row status → `Success` (permanent, checkbox gone)
  - 20% chance: row status stays `Failed` + toast: "Payment #txn_xxx could not be retried"
- Successfully retried rows cannot be re-selected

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

All state lives in React (no external state library needed):

| State | Location | Type |
|---|---|---|
| Transactions list | `useTransactions` hook | `Transaction[]` |
| Active status filter | `TransactionsPage` | `'All' \| 'Success' \| 'Failed' \| 'Pending'` |
| Current page | `TransactionsPage` | `number` |
| Selected row IDs | `TransactionsTable` | `Set<string>` |
| Per-row retry state | `TransactionsTable` | `Map<string, 'idle' \| 'retrying' \| 'success' \| 'failed'>` |
| Per-row invoice state | `TransactionRow` | `'idle' \| 'generating' \| 'done'` |

---

## Row State Machine (Failed rows)

```
idle ──[select + Retry Selected]──► retrying (spinner)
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
│   ├── transactions/
│   │   └── page.tsx                # Main transactions page
│   ├── dashboard/
│   │   └── page.tsx                # Placeholder
│   ├── settings/
│   │   └── page.tsx                # Placeholder
│   └── api/
│       ├── transactions/
│       │   └── route.ts            # GET transactions
│       ├── retry/
│       │   └── route.ts            # POST retry
│       └── invoice/
│           └── [id]/
│               └── route.ts        # GET dummy PDF
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx             # Nav sidebar
│   │   └── AppShell.tsx            # Wraps page content
│   ├── transactions/
│   │   ├── TransactionsPage.tsx    # Page-level state (filter, pagination)
│   │   ├── StatsBar.tsx            # 4 stat cards
│   │   ├── StatusFilter.tsx        # All/Success/Failed/Pending tabs
│   │   ├── TransactionsTable.tsx   # Table + batch retry logic
│   │   ├── TransactionRow.tsx      # Single row with all states
│   │   └── RetryButton.tsx         # "Retry Selected" button
│   └── ui/                         # shadcn/ui (auto-generated)
├── hooks/
│   └── useTransactions.ts          # Fetches /api/transactions
├── types/
│   └── transaction.ts              # Transaction type definitions
└── lib/
    ├── mock-data.ts                # 15 hardcoded mock transactions (single source of truth)
    └── utils.ts                    # shadcn cn() utility
```

---

## Mock Data Plan (15 rows)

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

## Build Order

1. Scaffold Next.js project
2. Install deps (shadcn/ui, sonner)
3. Configure shadcn/ui dark theme + Spotify green accent
4. Create `lib/mock-data.ts` with 15 transactions
5. API routes (read from mock-data, simulate delays in-process)
6. Types
7. useTransactions hook
8. Sidebar + AppShell layout
9. StatsBar
10. StatusFilter
11. TransactionsTable + TransactionRow
12. RetryButton + retry logic
13. Invoice download flow
14. Placeholder pages (Dashboard, Settings)
