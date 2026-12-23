# Daybook

Daybook is a **first-semester B.Tech mini-project prototype** for AI for Society at MIT Academy of Engineering, Pune. It demonstrates how a small shop can record a sale, update stock and track unpaid balances in English, Hindi or Marathi. The team can present the entire workflow with fictional data. Use it for classroom testing only.

## Try it locally

Install Node.js 24.x and run these commands from the repository root.

```powershell
npm ci
npm run dev
```

Open [Daybook](http://127.0.0.1:4173) and choose **Demo shop**. Try a sale of 5 kg of sugar at ₹45/kg with ₹100 paid by UPI. Review the ₹225 total and ₹125 due before saving. Settings → Reset demo creates a fresh sample shop. The server creates local SQLite files in `data/` on demand.

## Optional AI features

Copy `.env.example` to `.env` if you do not have one yet. Restart after changing settings. Keep keys and team codes private and use unbilled accounts with synthetic data. Manual sales, inventory, reports and forecasts work without API keys.

- **Chat and scanning** use `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/api-keys). Check the project’s [quota](https://ai.google.dev/gemini-api/docs/rate-limits) and billing status. One question can trigger multiple model requests. Try Scan bill with the [sample invoice](samples/supplier-bill.png) or [expense receipt](samples/expense-receipt.png). Always check the extracted amounts.
- **Speech** uses browser recognition and playback by default. Microphone access requires localhost or HTTPS. For [Groq Whisper](https://console.groq.com/docs/speech-to-text), set `GROQ_API_KEY` from [Groq Console](https://console.groq.com/keys). The default is `whisper-large-v3-turbo`. Set `STT_MODEL=whisper-large-v3` for the accuracy-focused model. Both have [free-plan limits](https://console.groq.com/docs/rate-limits). Device support and language coverage vary.

## Team test on Vercel

Follow the [Vercel setup and team checklist](docs/DEPLOYMENT.md). Connect a **private** Blob store and set a random `TEAM_ACCESS_CODE` before inviting classmates. Local records stay on your computer. Use separate accounts for testing.

Run `npm run check:prod` for lint, automated tests, type checking, the Vite build, a client secret scan and local production API checks. Run `npm run evaluate` to reproduce the forecast comparison.

## Project files

- [Architecture, tool protocol and API](docs/ENGINEERING.md)
- [Part A and Part B with measured results](docs/PROJECT.md)
- [Five-minute demo, viva and team roles](docs/DEMO.md)
- [Progress and limitations](PROGRESS.md)
- [Multilingual evaluation cases](evaluation/instructions.tsv)
- [Database schema](server/schema.sql)

This prototype is for supervised demonstrations. Confirm every amount against the source document. It does not send reminders externally or make payments.
