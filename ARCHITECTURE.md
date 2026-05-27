# Architecture Notes

## Key Design Decisions

### Why in-memory mock data instead of a database?
The goal is to simulate API behaviour without backend complexity. All 15 transactions
live in `lib/mock-data.ts` as a plain TypeScript array. The API routes import and
filter this array directly. Retry state (success/failed) is managed on the client —
a page refresh resets everything, which is acceptable for a mock dashboard.

### Why no external state library (Zustand/Redux)?
The retry and selection state is local to the transactions page. Lifting it to
global state would add complexity without benefit. React's `useState` + `useReducer`
is sufficient and keeps the component tree easy to follow.

### Why concurrent retries instead of sequential?
The requirement specifies simulating concurrent API calls. Each row fires its own
`POST /api/retry` independently via `Promise.all`-style execution. Each row's
loading state is tracked in a `Map<id, RetryState>` so UI updates are per-row,
not batched.

---

## Data Flow

```
lib/mock-data.ts (static array)
   │
   ▼
GET /api/transactions  ──►  useTransactions hook  ──►  TransactionsPage
                                                              │
                                            ┌─────────────────┼─────────────────┐
                                            ▼                 ▼                 ▼
                                         StatsBar       StatusFilter    TransactionsTable
                                                                               │
                                                                    ┌──────────┴──────────┐
                                                                    ▼                     ▼
                                                             TransactionRow          RetryButton
                                                          (per-row state)         (batch action)
                                                                    │
                                                         POST /api/retry
                                                         GET /api/invoice/[id]
```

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

On success: no server-side state change — status update is handled client-side only.

### GET /api/invoice/[id]
Returns a minimal valid PDF binary with headers:
- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="invoice-[id].pdf"`

---

## Component Responsibilities

| Component | Owns | Does NOT own |
|---|---|---|
| `TransactionsPage` | filter state, page state | retry state, selection state |
| `TransactionsTable` | selection state, retry state map | filter, pagination |
| `TransactionRow` | invoice download state | retry state (receives via props) |
| `StatsBar` | nothing (pure display) | — |
| `useTransactions` | fetched data, loading, error | UI state |

---

## Retry State Per Row

```typescript
type RetryState = 'idle' | 'retrying' | 'success' | 'failed'

// Lives in TransactionsTable as:
const [retryStates, setRetryStates] = useState<Record<string, RetryState>>({})
```

Row rendering rules:
- `idle`: show checkbox (if status === 'Failed')
- `retrying`: show spinner, hide checkbox
- `success`: show green Success badge, no checkbox (permanent)
- `failed`: show red Failed badge, show checkbox (retry again allowed)

---

## Invoice Download Flow

```
click "Download Invoice"
        │
        ▼
set row invoiceState = 'generating'
show "Generating..." button (disabled, spinner)
        │
  await 2000ms
        │
        ▼
fetch GET /api/invoice/[id]  →  blob
create object URL  →  programmatic <a> click  →  browser downloads file
revoke object URL
set invoiceState = 'done'  →  button returns to normal after brief moment
show toast: "Invoice #txn_xxx downloaded"
```

---

## Theming

shadcn/ui uses CSS variables. Override in `globals.css`:

```css
/* Spotify-style dark theme */
--background: 0 0% 7%;        /* #121212 */
--foreground: 0 0% 100%;
--card: 0 0% 16%;             /* #282828 */
--primary: 141 73% 42%;       /* #1DB954 green */
--primary-foreground: 0 0% 0%;
```
