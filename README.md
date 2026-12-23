# Daybook

Daybook is a **first-semester B.Tech mini-project prototype** for AI for Society at MIT Academy of Engineering, Pune. It demonstrates how a small shop can record a sale, update stock and track unpaid balances in English, Hindi or Marathi. The team can present the entire workflow with fictional data. Use it for classroom testing only.

## Production

[Open Daybook](https://daybook-mu-jade.vercel.app) · [Check the API](https://daybook-mu-jade.vercel.app/api/healthz) · [Deployment and troubleshooting](docs/DEPLOYMENT.md)

Choose **Demo shop** to try the sample ledger or **Create shop** for an empty account. Ask **What were our sales till date?** by typing or voice. The server sums all posted sales through today in India and deducts returns and reversals. It includes unpaid sales. The received amount shows actual collections.

## Try it locally

Install Node.js 24.x and run these commands from the repository root.

```powershell
npm ci
npm run dev
```

Open [Daybook](http://127.0.0.1:4173) and choose **Demo shop**. Try a sale of 5 kg of sugar at ₹45/kg with ₹100 paid by UPI. Review the ₹225 total and ₹125 due before saving. Settings → Reset demo creates a fresh sample shop. The server creates local SQLite files in `data/` on demand.

## Optional AI features

Copy `.env.example` to `.env` if you do not have one yet. Restart after changing settings. Keep keys private and use synthetic data. Manual sales, inventory, reports and forecasts work without API keys.

- **General chat and scanning** use `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/api-keys). Check the project’s [quota](https://ai.google.dev/gemini-api/docs/rate-limits) and billing status. One question can trigger multiple model requests. Try Scan bill with the [sample invoice](samples/supplier-bill.png) or [expense receipt](samples/expense-receipt.png). Always check the extracted amounts.
- **Voice input** uses [Groq Whisper](https://console.groq.com/docs/speech-to-text) with a `GROQ_API_KEY` from [Groq Console](https://console.groq.com/keys). The default model is `whisper-large-v3-turbo`. With only an `XAI_API_KEY`, Daybook uses [Grok transcription](https://docs.x.ai/developers/model-capabilities/audio/speech-to-text). Without either key, it uses browser recognition where supported. The microphone needs localhost or HTTPS. Playback uses your browser.

## Release checks

Run `npm run check:prod` for lint, automated tests, type checking, the Vite build, a client secret scan and local production API checks. Use the [live verification instructions](docs/DEPLOYMENT.md#verify-the-deployment) after deploying. Run `npm run evaluate` to reproduce the forecast comparison.

## Project files

- [Architecture, tool protocol and API](docs/ENGINEERING.md)
- [Part A and Part B with measured results](docs/PROJECT.md)
- [Five-minute demo, viva and team roles](docs/DEMO.md)
- [Progress and limitations](PROGRESS.md)
- [Multilingual evaluation cases](evaluation/instructions.tsv)
- [Database schema](server/schema.sql)

This prototype is for supervised demonstrations. Confirm every amount against the source document. It does not send reminders externally or make payments.
