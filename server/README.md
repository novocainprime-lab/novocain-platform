# NOVOCAIN Media API

This Node.js service issues short-lived Bunny Stream TUS upload authorizations. Bunny's API key stays on the server and is never sent to the browser.

## Environment variables

Set these in the hosting provider's private environment-variable settings:

- `BUNNY_LIBRARY_ID`: the Bunny Stream video library ID.
- `BUNNY_API_KEY`: the API key for that Bunny Stream library.
- `SUPABASE_URL`: the existing NOVOCAIN Supabase project URL.
- `SUPABASE_ANON_KEY`: the existing Supabase publishable/anon key.
- `ALLOWED_ORIGINS`: exact HTTPS origin of the deployed NOVOCAIN website (no trailing slash). Separate multiple origins with commas.
- `PORT`: optional; hosting providers usually set this automatically.

Never commit real API keys, service-role keys, or passwords to GitHub. Do not put the Bunny API key in frontend JavaScript.

## Deploy

Deploy this repository's `server` directory as a Node web service:

- Runtime: Node.js 20+
- Root directory: `server`
- Build command: `npm install`
- Start command: `npm start`

After adding environment variables and deploying, open `/health`. It should return `{"service":"NOVOCAIN Media API","status":"ready","missing":[]}`.

## API

Both upload endpoints require an authenticated Supabase user whose `profiles.role` is `admin`.

- `POST /api/bunny/create-upload` with JSON `{"title":"Movie title"}` creates a Bunny video and returns a short-lived TUS authorization.
- `POST /api/bunny/sign-upload` with JSON `{"videoId":"existing-bunny-video-guid"}` verifies the video exists in the configured library and returns a fresh short-lived TUS authorization for resuming.

The browser must use the returned authorization only for the TUS transfer. The Bunny API key remains server-side.

## Local development

Copy `.env.example` to `.env`, fill in the values locally, then run `npm install` and `npm run dev`. Keep `.env` private and never commit it.

## Important

A successful transfer reaching 100% means the file reached Bunny; it does not mean Bunny has finished encoding. The website should show encoding/processing as a separate status. Use only video content you own or are licensed to distribute.
