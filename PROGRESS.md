# Semester 1 mini-project status

Daybook is a classroom prototype for the faculty-approved topic “AI-Powered Business Digitisation for Small Businesses and Local Vendors”. All demonstrations use synthetic records. The team still needs to add student names and identify the coordinator.

## Delivery plan
1. Build a local shop with a responsive home, isolated accounts and sample history.
2. Route every sale, purchase, expense and repayment through a shared review and posting service.
3. Connect a multilingual tool loop to queries and editable drafts.
4. Add explicit microphone sessions and playback.
5. Extract bills in a separate tool-free context.
6. Show comparisons, stock forecasts and ledger exports.
7. Inspect desktop and phone flows, test failure cases and document the demonstration.

The owner starts at today's summary, chooses speech, typing, scanning or a manual shortcut, reviews exact amounts, then sees updated balances. Teal navigation, a warm illustrated storefront and consistent action icons distinguish operating, reviewing and saving.

## Implementation record

| Area | Evidence |
|---|---|
| Foundation | Strict TypeScript, React/Vite and Express, per-shop SQLite, authentication, responsive English, Hindi and Marathi screens. |
| Business | Reviewed sale, purchase, expense, stock, customer, supplier, return, reversal and repayment flows. Prices use integer paise, quantities use thousandths. |
| Assistant | Gemini provider, restricted query and batch tools, explicit cancellation and confirmation, event memory and BFS illustration. Scripted provider tests passed. |
| Speech | Explicit activation, level display, browser recognition and playback, Groq Whisper and xAI transcription. A synthetic English clip reached Groq Whisper successfully. Physical device tests are pending. |
| Scanning | Gemini image extraction verified on a synthetic supplier bill. The local OCR runtime was removed. |
| Analytics | Daily charts, comparisons, standard-cost estimates, payment allocation, low stock and forecast with holdout evaluation. |
| Demonstration | Faculty view, 60 labeled prompts, sample images, demo script, viva notes, proposed team roles and setup instructions. |

The final local build, type checks, lint and 22 automated tests passed. Chrome browser checks exercised desktop and mobile layouts. The deliberate duplicate scan returns HTTP 400 and a localized warning. The Vite client build emits non-fatal module directive warnings for Lucide icons. No paid resource was provisioned.

## Remaining limits

- A live Gemini test covered a synthetic bill and Marathi text. Aggregate intent accuracy, multilingual speech, voice corrections, handwritten bills, voice latency, model streaming and end-user timings were not measured. Live text replies are delivered after the tool loop completes.
- Browser input support varies. Some catalogue text, data supplied by users and low-level errors can remain in English. No native-speaker translation study was performed.
- Full returns use the original settlement split. Partial returns, automatic recurring financial posting, supplier orders, message delivery, payment integrations, offline synchronization and tax-compliant invoice workflows are outside this prototype. Recurring expenses produce reminders. Printing uses the browser's PDF destination.
- The faculty view is a recent event snapshot. The standalone plan illustrates a possible action sequence. It does not expose hidden reasoning.
- Synthetic results do not establish real-world accuracy. The entire local shop snapshot is loaded for reports. Audit events, expired drafts and abandoned demo databases need a retention policy. Public deployment requires further review.

## Team release check

- Fresh dependency installation succeeded. npm audit reported zero known vulnerabilities at check time.
- Chrome on a production-mode loopback server passed open registration, sign-in, demo reset, manual sale, repayment, report, inventory and correction flows. Layout checks covered 360, 390, 430, 768, 1024, 1366, 1440 and 1920 pixels.
- Gemini 3.5 Flash-Lite extracted a three-line supplier bill. A duplicate was blocked. A Marathi text sale matched the existing customer and item. An English follow-up replaced 5 kg with 3 kg at ₹45 each, preserving the ₹100 UPI payment. The saved ₹35 due survived reload. This is one live case, not an accuracy estimate.
- The isolated API test verified open enrollment, headers, health response, invalid bodies, upload limits, separate account sessions, logout and five concurrent confirmations with one posting. The browser distribution passed the configured-secret scan.
- The existing Vercel deployment returned HTTP 200 on the homepage, faculty page, health routes and guest API. Automated storage tests used a simulated store. Recheck the new revision, live writes, persistence across redeploys and physical microphones after release. Follow [the deployment checklist](docs/DEPLOYMENT.md).
