# Deploy Daybook on Vercel

## Update the existing project

1. Open **Daybook → Settings → Environment Variables** in Vercel. Select **Production**. Replace `GROQ_API_KEY` with a key from [Groq Console](https://console.groq.com/keys). Set `STT_MODEL` to `whisper-large-v3-turbo` or leave it unset. Keep the existing Gemini settings and private Blob connection. The app ignores any old `TEAM_ACCESS_CODE`.
2. Make sure the updated code is committed and pushed to the branch Vercel builds for Production. Pushing to a connected production branch normally starts the build. If you change environment variables afterward, redeploy **the new commit**. Redeploying an older build reuses that build’s code. Neither `.env` nor `.env.vercel` is uploaded by Git.
3. Open [production health](https://daybook-mu-jade.vercel.app/api/healthz). Expect HTTP 200, `ok: true`, `storage: "blob"`, `speech.provider: "groq"` and the selected model. Compare `revision` with the first seven characters of the Git commit when Vercel exposes the SHA. A response containing only `{"ok":true}` indicates an older build.
4. Open **Demo shop → Assistant**. Check the provider label and ask **What were our sales till date?** The answer uses all posted sales through today in India, including unpaid amounts, less returns and reversals. It works without Gemini. Try the microphone over HTTPS, check the transcript, then send it. A new owner's shop starts empty.

Anyone who can open the deployment can create a shop and use configured services. Each owner still signs in with a password. Use synthetic data, monitor usage and consider Vercel deployment protection for a private class demo. Setting `ALLOW_DEMO=0` disables new demos and resets. It leaves registration open.

## First deployment

Import the repository root with the Vite preset, Node.js 24.x, `npm ci`, `npm run build` and output directory `dist`. Leave the start command unset. Vercel serves the Vite assets and runs [the Node function](../api/%5Baction%5D.ts) for `/api/:action`. [vercel.json](../vercel.json) includes the SQL schema, maps `/faculty` to the app and rewrites `/healthz` to `/api/healthz`. Uploading only `dist` omits the API. See [Vercel Node functions](https://vercel.com/docs/functions/runtimes/node-js).

Connect a **private** [Vercel Blob store](https://vercel.com/docs/vercel-blob) to the project in the target environment. Keep automatic system variables enabled. Reuse the same store for redeployments to retain accounts. Do not put keys in any variable starting with `VITE_`.

| Server variable | Purpose |
|---|---|
| `BLOB_STORE_ID` or `BLOB_READ_WRITE_TOKEN` | The linked store ID with Vercel OIDC or a server-side read-write token. The app refuses hosted operation with both missing. |
| `DAYBOOK_STORAGE` | Optional on Vercel. Set to `blob` to explicitly enable private snapshots. Local development defaults to files. |
| `GROQ_API_KEY` | Activates [Whisper on Groq](https://console.groq.com/docs/speech-to-text). Takes precedence over xAI. |
| `STT_MODEL` | Groq only. Choose `whisper-large-v3-turbo` (default) or `whisper-large-v3`. |
| `XAI_API_KEY` | Optional [Grok transcription](https://docs.x.ai/developers/model-capabilities/audio/speech-to-text) when no Groq key exists. Legacy xAI keys in the Groq field also select Grok. |
| `GEMINI_API_KEY` | Enables general assistant requests and bill extraction. Get a key in [Google AI Studio](https://aistudio.google.com/api-keys). |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash-lite`. |
| `ALLOW_DEMO` | Defaults to enabled. Set to `0` to disable demo creation and reset. |

## Verify the deployment

Run these commands from the project root with Node 24. The first checks the release locally. The second checks the deployed health routes and guest API without saving records.

```powershell
npm run check:prod
npm run check:vercel -- https://daybook-mu-jade.vercel.app
```

To test writes, add `--demo`. This creates one persistent isolated sample shop, compares the assistant’s answer with its ledger, posts a ₹1 test expense, verifies a separate read and logs out. No existing shop cookie is used. Optional `--gemini` asks a second question and `--audio=path/to/test.webm` sends a short test recording to the configured speech provider. These optional checks can consume provider quota. Use synthetic audio only.

```powershell
npm run check:vercel -- https://daybook-mu-jade.vercel.app --demo
```

For local Chrome checks after building, run `$env:BROWSER_CHECK='1'` then `node --import tsx tests/production.mjs`. This uses disposable records under `tmp/`. Real Gemini tests require `$env:LIVE_GEMINI='1'` and `node --env-file=.env --import tsx tests/production.mjs`.

## Troubleshoot

| Symptom | What to check |
|---|---|
| HTML or 404 from `/api/healthz` | Check the deployment’s source commit, root directory and Functions list. Confirm the build includes `api/[action].ts`. |
| HTTP 503 with `Blob` | Connect storage in the active environment. Use the default variable names above. |
| HTTP 503 with `Storage` | Check function logs, private store permissions and authentication. Health tests an accounts read. The demo test also checks writes. |
| Speech shows `browser`, `invalid` or `xai` instead of `groq` | Check Production for a genuine Groq key and a supported model. Redeploy after changes. Health reports configuration without contacting a speech provider. |
| Microphone or transcription failure | Check HTTPS and microphone permission. Verify key permissions, credits and rate limits. Choose browser recognition where offered or type. The app never retries the audio with another provider automatically. |
| Sales works but a different question or scan fails | Check Gemini access, model and quota. Health reports whether a key is present, not whether it works. Each tool follow-up uses a request. |
| HTTP 413 | Keep documents and audio under 3 MB before base64 encoding to fit [Vercel’s request limit](https://vercel.com/docs/functions/limitations). |

## Storage limits

Each write replaces a compressed SQLite snapshot with a version check. Production uses `daybook/v1/main/`. Preview deployments share `daybook/v1/preview/`. Local records stay on the development computer. Old demo shops remain in storage. For a longer pilot, plan retention, backups, recovery and usage controls. Confirm persistence by reopening a test account after a subsequent deployment.
