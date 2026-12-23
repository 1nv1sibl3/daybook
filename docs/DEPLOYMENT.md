# Vercel setup for the Semester 1 demo

This is a private classroom prototype. Use fictional shops and sample bills only. The demo does not require a paid AI provider. Check your hosting, storage and model limits before inviting testers.

## Import and configure

1. Import the GitHub repository `1nv1sibl3/daybook` into Vercel. Use the repository root, Vite, Node.js 24.x, `npm ci`, `npm run build` and output directory `dist`. The repository includes an API function and routing in `vercel.json`. No start command is needed.
2. In Storage, create a [private Vercel Blob store](https://vercel.com/docs/vercel-blob) and connect it to the project. Verify that `BLOB_STORE_ID` is available in the environments you plan to use. Keep automatic Vercel system variables enabled.
3. In Project Settings → Environment Variables, add the values below. Never put secrets in `VITE_` variables, source files or screenshots. Rotate any keys previously shared in chat before hosting.
4. Redeploy after connecting storage and setting variables. Open `/api/healthz` on the deployment. Expect HTTP 200 and `{"ok":true}`. HTTP 503 indicates missing configuration or a storage read failure. An initial deployment before configuration can show 503.

| Variable | How to set it |
|---|---|
| `TEAM_ACCESS_CODE` | Required. Generate a random code of at least 16 characters and share it privately with classmates. |
| `DAYBOOK_STORAGE` | Set to `blob` on Vercel. The app also detects `VERCEL=1`. |
| `BLOB_STORE_ID` | Vercel adds this when you link a private store. The [Blob SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk) handles authentication automatically. A server-side `BLOB_READ_WRITE_TOKEN` is also supported. |
| `ALLOW_DEMO` | Use `1` for the sample shop. Use `0` to prevent new demos and resets. |
| `GEMINI_API_KEY` | Optional for chat and bill scanning. Use an unbilled project. |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash-lite`. |
| `GROQ_API_KEY` | Optional for Whisper. Leave empty for browser speech. Obtain from [Groq Console](https://console.groq.com/keys). |
| `STT_MODEL` | Defaults to `whisper-large-v3-turbo`. The other option is `whisper-large-v3`. |

The team code gates new accounts and demos. Changing it leaves existing accounts and sessions active. Keep the URL within the team. The faculty view is at `/faculty` after sign-in.

## If the health endpoint returns 503

- `Blob` means the deployment has no Blob connection settings. Open the project's Storage tab, connect a private store to the correct environment and leave the variable prefix at its default.
- `Teamcode` means `TEAM_ACCESS_CODE` is missing or shorter than 16 characters after trimming.
- `Setup` means both settings are missing or invalid.
- `Storage` means a storage read failed. Check access to the connected private store and review the function logs.

Redeploy after updating environment variables. No health response includes secret values.

## What persists

Records live in private compressed SQLite snapshots. A function opens a temporary copy and saves changes with a version check. Preview deployments share the preview namespace. Production uses a separate namespace. Local data stays local. Each update rewrites a snapshot, so keep the test small. Abandoned demos remain in storage. Use a dedicated store for the exercise and review retention with your team afterwards.

Keep uploads below 3 MB to allow for base64 encoding within [Vercel’s request limit](https://vercel.com/docs/functions/limitations). Test a saved record after redeploying. The health check only tests configuration and reading storage.

## Release checks

Run `npm run check:prod` after installing dependencies. It runs lint, unit tests, a strict build, a credential scan of the built client and a production API smoke test on a fresh SQLite directory and ephemeral loopback port. It disables remote inference. Run `npm audit --omit=dev` separately with network access.

For repeatable Chrome checks, run the following from PowerShell with Google Chrome installed. These tests create disposable local records in tmp and write screenshots there.

```powershell
$env:BROWSER_CHECK = '1'
node --import tsx tests/production.mjs
```

To include Gemini on synthetic records only, use the following command after building. It consumes quota. No speech audio is submitted. A browser console HTTP 400 is expected when the same bill is deliberately submitted twice.

```powershell
$env:BROWSER_CHECK = '1'
$env:LIVE_GEMINI = '1'
node --env-file=.env --import tsx tests/production.mjs
```

The daily and per-minute request guards apply per local data directory or hosted storage namespace. Other deployments or services using the same key share Google's project quota. AI requests cannot verify billing status. Confirm Free tier in [Google AI Studio](https://aistudio.google.com/api-keys) before testing. Keep billing disabled for free-only use. If throttled, wait for the window to reset or use manual entry. The app does not select a paid fallback.

## On the actual deployment

1. Verify HTTPS, the health endpoint, cookies and the team-code prompt. Reject a wrong code. Use two different browser profiles to create independent shops.
2. Enter a small expense in one shop and confirm that it never appears in the other. Redeploy the same branch in the same environment. Verify the expense survives, then reverse it and export the report.
3. In an isolated demo scan the supplied supplier bill, verify ₹1,080 total and ₹600 paid and confirm once. A second identical upload must be rejected.
4. Have a teammate try Marathi and Hindi speech on a physical phone over HTTPS. Check permission denial, stopping the microphone, correcting quantities, and browser voice availability.
5. Check /faculty, provider usage, private storage and function logs. Keep the pilot private until data retention, recovery, privacy, accounting and access controls have been independently reviewed.

No public host, domain, subscription or deployment is created by these checks.
