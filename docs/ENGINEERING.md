# Engineering guide

## Data flow

```mermaid
flowchart TD
  A[Keyboard or speech] --> N{Sales to date?}
  N -->|Yes| G[Read tools]
  N -->|Other requests| B[Gemini tool loop]
  C[Photo or PDF] --> D[Isolated Gemini extraction]
  D --> E[Editable form]
  F[Manual action] --> E
  B --> G
  G --> H[Cards and charts]
  B --> E
  E --> I[Zod and ledger dry run]
  I --> J[Review with stock and balances]
  J -->|Owner confirms| K[Version check and atomic posting]
  K --> L[(Shop SQLite database)]
  L --> G
  L --> M[Daily aggregates and forecasts]
```

React and Vite serve responsive screens. Express owns authentication, optional remote calls and writes. The app uses Node's built-in SQLite binding. The local server and Vercel function share the routes in `server/app.ts`. Local development uses SQLite files in `data/`. On Vercel, `server/storage.ts` reads private Blob snapshots, opens a temporary SQLite copy per request and checks the stored version before replacing a snapshot. For an update, the server gets the object ETag from Blob metadata before downloading uncached bytes. It passes that ETag to the conditional upload. An intervening write invalidates the version. A write conflict can retry ordinary operations. An AI request never retries automatically after a storage conflict. Pages reload a compressed shop snapshot after writes. This approach suits the sample size. Before scaling, page records and move large aggregations into indexed server queries.

## Storage and invariants

The account database relates a login to a single business and salted scrypt verifier. A random cookie maps through its digest to an expiring session. Only server-generated shop IDs select files. A reset creates a new sample copy and invalidates the previous session. The old snapshot remains in storage for administrator cleanup. The first migration is idempotent. Account tables are in server/migrate.ts and each shop uses server/schema.sql. Demo dates use Indian Standard Time.

Products and people store current projections. A role distinguishes customers from suppliers. Aliases are comma-separated searchable labels. Entries are append-only headers. Lines store signed quantity, unit price and cost at posting. Invoice references, payment method, due dates and recurring reminders are header attributes. Opening balances never enter revenue. Inventory movements are reconstructed from lines and recorded changes. Events record user requests, tool arguments, previews, approvals and results. Files are identified by digest, with original bytes held only during extraction. Conversation records are scoped to one shop. Never put a secret in an instruction.

1. Parse a bounded batch and validate amounts, integer scales and dates. Match full names first, then unique prefixes including aliases. Ambiguity produces a list of candidates. Choose the full name in the form.
2. Preview executes every posting under BEGIN IMMEDIATE and rolls back. It stores a random token, draft payload, document hash if present and the current largest entry ID. Adjacent operations see the previous draft's changes.
3. Confirmation loads that stored payload only. A changed version or 15-minute timeout requires a new review. A completed token returns no new changes. The approved rows, balances, stock, document marker and event commit together. Two independent similar submissions trigger a warning. Separate explicit approvals can still create similar sales.
4. Reversals reference the original once, negate original quantities, amounts, paid amount and taxes, and restate the original date. A full return posts on its own date. Corrections reverse and append in one batch. A reversal that would make current stock or a balance negative is refused. Reconcile dependent payments first. The system cannot refund through a payment network.

All money is stored as integer paise and quantities as thousandths of the declared unit. An item may supply a compatible g/kg or ml/L quantity. The unit price must always be expressed per catalogue unit. The halfPaid flag requests deterministic half settlement rounded to the nearest paise. Line values round half up to paise. Sales include entered tax and subtract discounts. Estimated gross profit excludes sales tax and deducts the cost captured on each sold line. The shop uses **standard cost** set in the product form, independent of individual supplier quotes. Changes affect future postings. Review cost when supplier prices change. Unknown cost suppresses profit and unknown stock cost suppresses valuation. Estimated net profit deducts recorded expenses only. This does not handle depreciation, GST filing or purchase price variances.

Outstanding balances equal opening dues plus unpaid invoices less repayments and applicable reversals. The open-invoice schedule allocates payments oldest first by leaving residual balances against newest invoices, then opening credit. This is a derived allocation, with no manual invoice earmarking. Cash flow uses all incoming settlement methods less supplier disbursements and paid expenses. Sales associated with UPI include the full invoice on a partially paid UPI sale. The received metric counts only the collected portion.

## Assistant

For unfiltered sales-to-date questions in English, Hindi or Marathi, the server reads the entire ledger through today in IST. It uses the same signed totals as reports and logs the answer without sending the question to Gemini. Filtered questions stay in the general tool flow.

For general questions the server sends a small window of ten shop events, each clipped to 1,200 characters, and any edited batch to the configured [Gemini Interactions API](https://ai.google.dev/gemini-api/docs/function-calling). Provider is an injectable TypeScript function. The model may request multiple tools across five bounded rounds. The server validates arguments before execution. Responses use a closed set of React components. No SQL, executable markup or private reasoning is accepted from the model.

- **inspect** accepts a view and optional date range, name, method, kind, minimum rupees or entry ID. Views cover records, invoice, customers, suppliers, products, prices, low stock, forecast, summary, lifetime, chart and expenses. Date comparisons use equal preceding periods. Summary defaults to seven days. Lifetime totals have no seven-day default or 366-day chart limit. Record cards cap at 25 rows. Follow-up filters rely on recent context.
- **prepare** accepts an ordered batch of up to 30 drafts. The server computes the amount from line prices and quantities. An explicit total must match. Omitted payment means full settlement. Name a party on credit. Multiple operations belong in a single batch. New calls replace the pending proposal.
- **cancel** drops the active proposal in the UI. No model tool confirms a write. The owner must press Confirm & save. Voice can revise fields before that point.

The assistant displays the active provider and model. With a Groq key, it sends WebM, MP4 or Ogg to [Groq Whisper](https://console.groq.com/docs/speech-to-text). With an xAI key only, it uses [Grok transcription](https://docs.x.ai/developers/model-capabilities/audio/speech-to-text). Automatic detection omits the language hint. Grok also omits it for Marathi. Recordings stop on silence, manual stop or after 25 seconds. The server checks the file header and accepts less than 3 MB. Recordings are not stored by Daybook. Browser speech services may process audio remotely. Browser synthesis handles playback.

Gemini extraction receives no tools or history. It accepts JPG, PNG and PDF under 3 MB after signature and size checks. The browser re-encodes most photos, so duplicate detection is exact for submitted bytes, not perceptual. A supplier invoice number provides an additional check. Unclear scans can require manual entry.

## HTTP API

GET /api/healthz checks storage reads and reports provider configuration and the short commit SHA when available. Other operations use POST /api/{action}, JSON, the x-diary header set to 1 and same-origin session cookies. Draft fields are specified in server/book.ts and src/types.ts. Errors use a localized key and optional detail. The browser should retain the form until confirmation succeeds.

| Action | Body | Result |
|---|---|---|
| register | login, password, owner, shop, type | New shop cookie |
| login / logout | Login credentials or empty object | Session created or cleared |
| demo / reset | Empty object for demo or confirm true for reset | Fresh isolated demo session |
| state | Empty object | Guest or shop snapshot |
| preview | drafts and optional document digest | Token, validated drafts and changes |
| confirm | token | Changes or empty retry result |
| ask | text, lang, pending and optional document digest | Reply, cards, proposal or editable fields |
| scan | type and base64 file | Extracted fields, uncertainty and digest |
| speech | lang, auto and base64 WebM, MP4 or Ogg audio | Transcript and language |

Example preview request in rupees and natural units

```json
{"drafts":[{"kind":"sale","party":"Ramesh Patil","method":"UPI","paid":100,"items":[{"product":"Sugar","qty":5,"price":45}]}]}
```

Session cookies are HTTP-only and SameSite strict. The server checks origin against host and limits sign-in and provider requests in process. Registration is open. New demos and resets can be disabled with ALLOW_DEMO=0. Each existing owner signs in with a password. SQLite records provider call timestamps for shared minute and daily protection. Gemini quota timestamps are shared within a storage namespace. Sign-in and speech throttles are per server instance. SQLite files are unencrypted by the application. Use host access controls and disk encryption. Plan retention for old demos, prompts and expired previews before real use. Treat remote free-tier data use, transcription errors and prompt injection as unresolved operational risks.
