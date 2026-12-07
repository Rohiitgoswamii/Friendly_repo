# FriendlyRepo v1.1 — URL fix
A GitHub repository field guide. Node.js 22 recommended. No npm dependencies required.

## Local setup (Windows PowerShell)
```powershell
New-Item .env -ItemType File -ErrorAction SilentlyContinue
notepad .env
npm start
```
Set GEMINI_API_KEY from https://aistudio.google.com/apikey, then open http://localhost:3000. Alternatively enter your own key in Settings. GitHub token is optional. Do not commit .env. For public hosting use a Node web service with HTTPS and environment variables; free tier availability varies.

GitHub anonymous quota is normally 60 requests/hour. Gemini quota and model availability depend on your account. Large repositories are sampled; diagrams require access to jsDelivr and fonts use Google Fonts. AI outputs must be verified. Private repository evidence is sent to Gemini; do not use sensitive repositories without permission. Server rate limits are in-memory and not suitable for multi-instance production abuse prevention.

Implemented: live GitHub context, Gemini structured proxy and personal key mode, searchable tree, architecture rendering, chat, theme, Markdown and browser print export. Not implemented: comparison, advanced animation libraries, on-demand chat file fetching, persistent contribution checklist, full schema validation, Lighthouse audit. No live API credentials supplied for integration testing.

## Fixed in v1.1
- Pasting GitHub sharing links containing `?tab=readme-ov-file`, `utm_source`, `utm_referrer`, `#fragment`, `.git`, and `/tree/...` now works. Those extras are ignored and the owner/repository name is extracted.
- Improved errors when the Gemini API key is missing or the model rejects a request.
- A useful message is displayed if the selected port is occupied.
- Added an end-to-end mocked test for `/api/context` with the user's reported URL.

## Deploy on Vercel

The Vercel config serves the frontend from `public/` and runs the three `api/*.mjs` routes as Node Functions. Keep the project root at the repository root. Set `GEMINI_API_KEY` in Vercel Project Settings → Environment Variables for server-side AI, and optionally set `GEMINI_MODEL` to a model available to your key. Never commit `.env`. A server-side `GITHUB_TOKEN` is optional and may only be used for public repositories. Private repositories require a personal token provided in the app. Redeploy after changing Vercel environment variables.

## Troubleshooting
If you see **"GitHub loaded, but AI analysis needs a Gemini key"**, verify that `.env` is next to `server.mjs` and includes `GEMINI_API_KEY=...`, then restart `npm start`. Never share this key publicly.
If you see **"GitHub request limit reached"**, wait for GitHub to reset its public API limit or add a GitHub token in Settings.
If you see **"Gemini rejected the analysis request"**, verify `GEMINI_MODEL` and your key's model access in Google AI Studio.
If the browser shows an older version, restart the server and hard refresh (`Ctrl+Shift+R`).
Run `npm test` to validate URL parsing and API integration (GitHub is stubbed, so no API keys are required). Live GitHub and Gemini calls require network access and valid keys.
# Friendly_repo
