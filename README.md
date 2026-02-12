# Eventually Consistent Form

A form that collects email and amount. On submit, the UI shows pending, calls a mock API (success / 503 / delayed), retries on failure, and prevents duplicates.

```bash
npm install && npm run dev
```

---

## State Transitions

Four states: **idle** → **pending** → **success** or **error**

- **idle** — Form ready, submit button shown
- **pending** — Loading spinner, form disabled, "Processing..." (with "Retry X/3" when retrying)
- **success** — Shows submitted data, "Submit Another" to reset
- **error** — Shows error message, "Try Again" to reset

---

## Retry Logic

On 503, the app retries up to 3 times with exponential backoff (1s → 2s → 4s, max 5s). The UI shows "Retry 1/3", "Retry 2/3" as it retries. If all retries fail, it shows the error.

---

## How Duplicates Are Prevented

**Client-side**

1. **In flight** — A ref blocks double-clicks. While a request is running, another submit is ignored.
2. **Already done** — After success, the email+amount pair is stored. Submitting the same pair again shows an error.

**Server-side**

Each request sends a unique idempotency key. If a retry resends the same key, the API returns the cached result instead of creating a new record.
