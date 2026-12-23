# AI-Powered Business Digitisation for Small Businesses and Local Vendors

Semester 1 · First Year B.Tech, Artificial Intelligence and Machine Learning · AI for Society · MIT Academy of Engineering, Pune

Daybook is a first-semester college mini-project. Faculty approved the problem statement. The prototype uses a fictional shop to demonstrate the workflow in class. The results below describe controlled tests with synthetic data. No field study has been conducted.

## Part A · Planning and design

### Problem, scope and intended impact

A kirana owner can sell five kilograms of sugar, collect part by UPI and let a known customer pay later. A notebook may capture only one of the amount sold, amount received, credit due or inventory used. Reconstructing those four facts during a rush is difficult, especially when the owner's everyday language differs from the software interface.

The problem is to record the same event once, accurately maintain all four facts and let the owner verify or correct them in familiar language. The target users are owner-operated shops and vendors with limited time, low-end devices and intermittent connectivity. The first demonstration focuses on a single Pune grocery shop.

The objectives are to reduce repeated entry, keep stock and dues consistent, support English, Hindi and Marathi, and give a transparent estimate of replenishment needs. Demonstrable outcomes include a reconciled partial sale, a verified printed bill, a safe clarification for an ambiguous customer and a held-out forecast error. Faster entry and better accessibility are hypotheses requiring user studies.

The intended links to [UN Goal 8](https://sdgs.un.org/goals/goal8), [Goal 9](https://sdgs.un.org/goals/goal9) and [Goal 10](https://sdgs.un.org/goals/goal10) are practical. Less reconciliation work may support small enterprises. Local record keeping provides inexpensive digital infrastructure. Local-language forms and optional speech reduce the need to type in English. The prototype has not measured societal impact.

### Agent and environment

| PEAS element | In this application |
|---|---|
| Performance | Correct balances and stock, no unapproved changes, low forecast error, understandable corrections |
| Environment | Shop owner, changing products, uncertain bills, other customers with similar names, microphone and network |
| Actuators | Show a chart, ask a question, prepare editable changes, create an in-app reminder and commit after human approval |
| Sensors | Typed text, voice transcripts, image or PDF fields, selected language, current IST date and permitted records |

This is a model-based, goal-directed agent. It uses conversation history and a structured shop state to select tools. The statistical predictor is separate. It does not update language-model weights. The environment is partially observable, sequential and dynamic. Recognition is noisy. Ledger arithmetic is deterministic given validated inputs. Actions are discrete, while speech arrives as a continuous signal. One owner authorizes changes. Other people appear as records.

### State space and search

A state records whether items are resolved, the party is resolved or unnecessary, validation succeeded, approval was obtained and posting is complete. The start may have none or some prerequisites. The goal has all five bits set. A transition may satisfy one missing prerequisite if its own requirements hold.

```mermaid
flowchart LR
  A[Instruction] --> B[Resolve item]
  A --> C[Resolve party]
  B --> D[Both resolved]
  C --> D
  D --> E[Validate batch]
  E --> F[Review]
  F -->|Approve| G[Atomic post]
  F -->|Correct| D
  F -->|Cancel| H[No change]
```

The plan function in server/agent.ts uses a FIFO queue with a visited set to explore at most 32 combinations. Both lookups may occur in either order. Equal edge costs make breadth-first search suitable for finding the shortest remaining sequence by action count. When all lookups and validation have finished, the shortest path contains approval followed by commit. The planner reports a possible path. Actual tool selection is performed by the LLM, with independent server validation and owner confirmation. BFS does not infer intent, acquire consent or write records.

### Data, preparation and features

The demonstration generator uses a fixed pseudorandom seed and 84 IST calendar days ending today. It creates 42 products, 22 fictional customers, five suppliers, weekly demand variation, a temporary surge, price changes, partial payments, expenses and physical count adjustments. It applies the ledger posting rules rather than writing chart totals directly. The sample includes 2,425 entries, counting setup and stock changes. No customers were interviewed or observed.

For a future field study, recruit volunteers with informed consent. Ask each owner to complete paired synthetic tasks in their preferred language. Alternate task order, avoid real names and bills, record elapsed time, interventions and corrections, and permit withdrawal. Retain only anonymised measurements. Validate translations with native speakers before interpreting differences.

Normalize transaction dates to IST. Reject invalid monetary precision, missing parties on credit, negative current stock and conflicting printed totals. Match aliases and require clarification when ambiguous. Aggregate sold quantities by product and day, subtract returns and floor each day's resulting demand at zero. Include zero-sale days. A product must have 35 days of history. Missing records or closed-shop days can bias that assumption.

The features are four successive weekly sums. Let w1 be the oldest week and w4 the most recent. The next-week prediction is (w1 + 2w2 + 3w3 + 4w4) / 10. More recent weeks count more, which helps adapt to changes without estimating many parameters. Subtract stock and floor the suggested purchase at zero. The baseline simply repeats w4. Quantities are rounded to thousandths. Purchase suggestions may need rounding up to whole packets. No ordering or payment occurs.

### Responsible use

The agent never receives database credentials or an unrestricted query interface. Review shows money and stock changes before approval. Model errors remain possible. Untrusted bill text is extracted without tools. Use fake records with cloud providers. Report failures separately by language, script, noise level and dialect. Manual forms remain available if recognition fails. Forecasts are estimates and may miss seasonal spikes, shortages and demand lost when stock ran out.

## Part B · Implementation and evaluation

The [engineering guide](ENGINEERING.md) describes the runtime architecture, data tables and API. The home screen routes typed text, active microphone sessions, scanned documents and manual entries into the same ledger. Interactive reports use current shop data. The dedicated faculty route exposes recent observable events, approval changes and forecast data. It shows snapshots and updates after refresh.

### Exploratory analysis

Run `npm run evaluate` for a fresh in-memory sample. Its daily sales ranged from ₹2,649 to ₹10,422. Total invoiced sales were ₹5,31,237 while customer collections totalled ₹4,86,544. The ₹44,693 gap represents unpaid sales in this sample. Supplier purchases were ₹5,03,280. Recorded expenses were ₹12,221. Estimated standard-cost gross profit was ₹1,16,852. Estimated net profit was ₹1,04,631. Net cash flow was ₹17,447. These different values illustrate why counting purchases as immediate cost of sales would mislead the owner.

The following chart shows the last five weekly quantities for milk on the untouched sample. The final week was held out for evaluation.

```text
W1   18 packets   █████████
W2   19 packets   █████████▌
W3   15 packets   ███████▌
W4   41 packets   ████████████████████▌
W5   23 packets   ███████████▌
```

The weighted prediction for W5 was 26.5 packets. Its absolute error was 3.5 packets, compared with 18 for a prediction of 41. Updating the window after observation gives a new prediction of 26.4. With three packets left, a shop that buys whole packets would need 24 more to cover that estimate.

### Measurements and interpretation

| Evaluation | Observed result |
|---|---|
| Ledger, analytics, OCR, agent, speech and storage tests | 22 tests passed, including simulated speech and storage providers |
| Forecast on the untouched deterministic sample | MAE 6.19 product units versus 8.29 for the prior-week baseline |
| Gemini bill extraction | A synthetic supplier image produced three items, ₹1,080 total, ₹600 paid and ₹480 outstanding. This single example cannot measure general OCR accuracy. |
| Chrome browser automation | Eight widths from 360 to 1920 pixels. Manual sale, reload, collection, inventory, reports, scan, duplicate rejection, faculty view and account flows exercised. |
| Live generative model and speech | The live Marathi text test produced a ₹225 sale preview with ₹125 due after an alias matching fix. An English correction reduced the sale to ₹135 with ₹35 due, verified on reload. A synthetic English sales question was transcribed correctly by Groq Whisper Turbo. Human audio, overall accuracy, latency and completion rates remain unmeasured. |

The split uses 28 training days followed by seven test days, with no random shuffle. MAE is the mean of absolute weekly prediction errors across 42 products. Each series is in its own selling unit, so a single pooled score mixes packets, kilograms and litres. One holdout on synthetic data cannot establish generalisation. The faculty view recomputes metrics as demo sales change. Use the evaluation command for a clean comparison.

### AI evaluation protocol

[evaluation/instructions.tsv](../evaluation/instructions.tsv) has 60 synthetic test utterances, 15 in each language group. Establish the previous task for correction and follow-up rows. Run each independent case against a fresh demo. Compare tool type and relevant fields with the reference, verify that ambiguous cases do not post and reconcile balances after approval. Record elapsed time and number of user turns separately. Count intent accuracy by exact expected action, field accuracy over labeled fields and completion over all attempted tasks. For speech, transcribe a consented recording by hand before measuring word error rate. For OCR use more varied layouts and compare per-field values against double-checked labels. Scripted tool tests assess the orchestrator, not the language model.

### Conclusion and next steps

The prototype demonstrates a consistent connection between transactions, credit, stock, scanned bills and a measurable statistical prediction. Priority work before a pilot includes independent multilingual testing, safer recovery and retention policies, fractional returns and refunds after repayments, additional unit conversions, offline draft synchronization and rolling forecast backtests. Real benefits must be measured with shopkeepers.
