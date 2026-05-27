# Architecture Notes

## Key Design Decisions

### Why in-memory mock data instead of a database?
All 15 transactions live in `lib/mock-data.ts` as a plain TypeScript array. The API routes
import and filter this array directly. Retry state (success/failed) is managed client-side
only — a page refresh resets everything, which is acceptable for a mock dashboard.

### Why no external state library?
The retry and selection state is scoped entirely to the transactions page. React's `useState`
is sufficient and keeps the component tree straightforward. The only reason state was
lifted (from `TransactionsTable` up to `TransactionsPage`) was a layout requirement:
`RetryButton` had to sit alongside `StatusFilter` in the same flex row, but the retry
state originally lived further down the tree.

### Why concurrent retries instead of sequential?
Each row fires its own `POST /api/retry` via `Promise.all`-style execution. Each row's
loading state is tracked in a `Map<id, RetryState>` so UI updates are per-row and
independent. This matches the spec requirement and feels more realistic.

### Why was the sidebar removed?
The sidebar (`Sidebar.tsx`) was scaffolded during initial planning but removed before
completion — it added visual complexity with no functional value for a single-page tool.
`AppShell` now wraps only a `<main>` element.

### Why `retryState !== 'retrying'` for checkbox visibility (not `=== 'idle'`)?
After a failed retry the row's `retryState` becomes `'failed'`, not `'idle'`. Using
`=== 'idle'` would hide the checkbox permanently after one failed attempt. The correct
guard is `!== 'retrying'` — checkbox appears for both `idle` and `failed` states.

### Why `isRetrying` is scoped to the current page?
`retryStates` is a global `Map` across all transactions. If `isRetrying` checked the
entire map, the RetryButton would stay in "Retrying…" state even when the retrying rows
are on a different page (not visible). Scoping to `paginated` (the current page slice)
keeps the button state meaningful to what the user sees.

### Why `currentPage` instead of raw `page` for pagination buttons?
`page` state can go stale if the filter changes and reduces `totalPages`. Deriving
`currentPage = Math.min(page, totalPages)` and using it for both display and navigation
prevents the Prev button from requiring multiple presses after a filter change.

---

## Data Flow

```
lib/mock-data.ts (static array)
   │
   ▼
GET /api/transactions  ──►  useTransactions hook  ──►  TransactionsPage
                            (AbortController,               │
                             updateTransaction)   ┌─────────┼───────────────┐
                                                  ▼         ▼               ▼
                                               StatsBar  StatusFilter  TransactionsTable
                                                         + RetryButton       │
                                                                    ┌────────┘
                                                                    ▼
                                                             TransactionRow
                                                          (invoice download state)
                                                                    │
                                                         POST /api/retry
                                                         GET /api/invoice/[id]
```

---

## Component Responsibilities

| Component | Owns | Does NOT own |
|---|---|---|
| `TransactionsPage` | filter, page, selected IDs, retryStates Map | invoice state |
| `TransactionsTable` | nothing (pure display) | any state |
| `TransactionRow` | invoice download state (`idle \| generating`) | retry state |
| `StatsBar` | nothing (pure display) | — |
| `StatusFilter` | nothing (controlled) | — |
| `RetryButton` | nothing (controlled) | — |
| `useTransactions` | fetched data, loading, error | UI state |

---

## API Contract

### GET /api/transactions
Query params: `status` (optional), `page` (default 1), `limit` (default 8)

Response:
```json
{
  "transactions": [...],
  "total": 15,
  "page": 1,
  "totalPages": 2
}
```

### POST /api/retry
Body: `{ "id": "txn_abc123" }`

Behavior: sleeps 1–4 seconds (random), returns success with 80% probability.

Response:
```json
{ "success": true, "id": "txn_abc123" }
```
or
```json
{ "success": false, "id": "txn_abc123" }
```

On success: no server-side state change — `updateTransaction` handles the client-side
status flip from `Failed` → `Success`.

### GET /api/invoice/[id]
Returns a minimal valid PDF binary with headers:
- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="invoice-[id].pdf"`

---

## Retry State Per Row

```typescript
type RetryState = 'idle' | 'retrying' | 'success' | 'failed'

// Lives in TransactionsPage as:
const [retryStates, setRetryStates] = useState<Map<string, RetryState>>(new Map())
```

Row rendering rules:
- `idle`: show checkbox (if `status === 'Failed'`)
- `retrying`: show spinner, green "Retrying" text, hide checkbox
- `success`: client updates `status` to `'Success'` via `updateTransaction`; badge turns green
- `failed`: show red Failed badge, show checkbox (re-selectable for another retry attempt)

---

## Invoice Download Flow

```
click Download icon
        │
        ▼
set invoiceState = 'generating'
button: spinner, disabled
        │
  await 2000ms  (spec: simulate PDF generation)
        │
        ▼
fetch GET /api/invoice/[id]  →  blob
URL.createObjectURL(blob)  →  programmatic <a>.click()  →  browser downloads
setTimeout(URL.revokeObjectURL, 1000)
        │
        ▼
set invoiceState = 'idle'
toast.success / toast.error
```

---

## Theming

Tailwind CSS v4 with `@theme inline` and CSS custom properties in `globals.css`.
Colors use oklch throughout. Spotify semantic tokens are defined for reuse:

```css
@theme inline {
  --color-spotify-green: #1DB954;
  --color-spotify-green-hover: #1ed760;
  --color-spotify-red: #E91429;
  --color-spotify-surface: #282828;
  --color-spotify-elevated: #3E3E3E;
  --color-spotify-subdued: #B3B3B3;
}

:root {
  --background: oklch(0.09 0 0);     /* #121212 */
  --primary:    oklch(0.70 0.19 149); /* #1DB954 */
  --destructive: oklch(0.53 0.24 18); /* #E91429 */
  --card:        oklch(0.18 0 0);     /* #282828 */
}
```

Status badge colors (inline, not using the Badge component variant system):
- Success → `bg-spotify-green/15 text-spotify-green`
- Failed  → `bg-destructive/15 text-destructive`
- Pending → `bg-white/8 text-muted-foreground`

---

## Notable Implementation Details

- `useTransactions` uses an `AbortController` to cancel the fetch on unmount, preventing
  state updates on an unmounted component.
- `handleFilterChange` in `TransactionsPage` clears `selected` so stale checkboxes from
  one filter don't bleed into another.
- StatusFilter tabs are full-width on mobile (`w-full`, `flex-1`) and auto-width on `sm+`.
  The filter + retry button row stacks vertically on mobile via `flex-col sm:flex-row`.
- The `RetryButton` returns `null` when `count === 0 && !isRetrying`, so it takes no space
  when inactive.
