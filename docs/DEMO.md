# Five-minute demonstration

Introduce Daybook as our Semester 1 mini-project prototype for a fictional Pune grocery shop. Open the local app or the private Vercel deployment in Chrome, select Demo shop and use Settings → Reset demo before presenting. Check microphone permission and configured keys in advance. Use synthetic information only. Ask “What were our sales till date?” and compare the answer with the posted ledger. This question works without Gemini. If other AI actions are unavailable, show manual entry.

| Time | Action and evidence |
|---|---|
| 0:00–0:30 | Show today's sales, money received and outstanding credit. Switch to Marathi. Explain one sale with a partial payment. |
| 0:30–1:25 | With Gemini configured, tap the microphone and say “रमेश पाटीलला पाच किलो साखर पंचेचाळीस रुपये किलोने दिली. शंभर रुपये यूपीआयने मिळाले.” Check the transcript and send. Verify ₹225 total and ₹125 added credit. Say “पाच नाही, तीन किलो करा.” Verify ₹135 and ₹35 credit, then confirm once. Without Gemini enter the same data through New sale and Edit. |
| 1:25–2:15 | Scan the supplier sample. Verify Patil Traders, three products, total ₹1,080 and paid ₹600. Edit the quantity by voice if configured or by typing. Show a mismatch, restore the correct value, then save. Show the received stock and ₹480 increase in supplier dues. Reupload to demonstrate duplicate rejection. |
| 2:15–2:55 | Ask “Compare this week's sales with the previous week” and then “Now show only UPI payments.” Open Reports and inspect a daily bar and its collected amount. The manual seven-day view is a rolling window. |
| 2:55–3:35 | Ask who owes the most. Open Ledger, choose a customer and collect ₹50 against a sufficient balance. Switch to Marathi and preview the reminder. No message is sent. Ask “Amit paid 500” to test ambiguity between Amit Shah and Amit Pawar. Cancel without saving. |
| 3:35–4:10 | Ask what to restock or open Inventory → Restock plan. Explain one product's seven-day estimate, existing stock and shortage. |
| 4:10–5:00 | Use Settings → Faculty demo or /faculty. Expand confirmation events to show quantities in thousandths and money in paise. Explain the BFS prerequisites and compare model and baseline errors. Distinguish actual execution from proposed model actions. |

## Viva questions

**Why use AI here?** Informal, multilingual input varies widely. The language model maps requests to validated operations. OCR turns a bill into editable fields. A statistical model estimates future demand.

**What happens if the AI is wrong?** The server checks fields and computes totals. An owner can edit or cancel before a financial write. An approved correction preserves the original entry and adds a reversal and replacement.

**Why does a ₹225 sale increase cash by only ₹100?** The other ₹125 is a receivable. A later payment increases cash and reduces that balance without counting revenue twice.

**Why does buying inventory not immediately reduce gross profit by the full bill?** The shop still holds the goods. This prototype uses a recorded standard cost when a product is sold. Profit is withheld when the required cost is missing.

**Where is BFS used?** It explores combinations of completed prerequisites to report the fewest remaining actions. The actual tool loop and confirmation gate are independent.

**Why avoid random train and test splits?** Random mixing may use later demand to predict earlier days. A chronological holdout tests a genuine future period.

**What is a limitation of the forecast?** A zero-sales day can mean no demand, stockout, closure or missing data. The current model cannot distinguish these.

**What happens on a network failure?** No cloud response is fabricated. If the local server remains reachable, owners can use manual forms. After an interrupted confirmation check Records before making a new entry.

**How are two shops kept separate?** A session selects a server-generated database file. Requests cannot supply a shop ID. Each demo receives an isolated copy.

**What evidence is missing?** Real language model results, speech quality and speed, field trials, security review and evaluation on varied real receipts.

## Proposed four-person distribution

Each student should participate in problem identification, AI design, development, testing, documentation and presentation. Select one coordinator together. The following proposed leads do not represent completed work.

| Lead | Proposed focus | Evidence to collect |
|---|---|---|
| Student 1 | Shopkeeper interviews, multilingual flows, mobile layouts | Consent notes, design iterations, screenshots and task times |
| Student 2 | Ledger, transaction integrity, sessions and deployment | Schema review, test cases, recovery exercise |
| Student 3 | Assistant tools, speech and document extraction | Multilingual test log, corrected transcripts and OCR comparisons |
| Student 4 | Forecasts, exploratory analysis, BFS and faculty view | Reproducible evaluation runs, error analysis and charts |

Rotate peer reviews. Keep a dated contribution log with links to actual changes, test results and documentation. Each student should explain one feature and an independently verified failure case. The coordinator handles communication and submission.
