# NOVOCAIN — Supabase-powered movie and series platform

## Included
- Guest browsing, email/password sign-up and sign-in, and logout.
- Supabase-backed movie/series catalogue and user watchlists.
- Admin-only content studio: create, edit, delete titles; upload/replace poster and backdrop artwork; add authorised video URLs or upload supported video files.
- Admin analytics page for catalogue counts and readiness checks. View, download, and visitor metrics are labelled as not configured until event tracking is added.
- Admin Community Manager page for reviewing, approving, hiding, and deleting community messages after the optional SQL setup is run.
- Responsive layout and PWA install/offline app shell.

## Supabase configuration
`supabase.js` contains the project URL and browser publishable key. Publishable keys are intended for browser use. Never put a `sb_secret_` key or `service_role` key in this project.

## Required database setup
This build expects the existing `profiles`, `titles`, and `watchlists` tables and the `public.is_admin()` function from the earlier NOVOCAIN database setup. Keep Row Level Security enabled. Admin pages verify the signed-in profile role before rendering protected data.

1. Run `SUPABASE_VIDEO_STORAGE_SETUP.sql` if you want admin video uploads.
2. Run `SUPABASE_COMMUNITY_SETUP.sql` if you want to use Community Manager.
3. In Supabase Authentication → URL Configuration, add the deployed site URL and its auth redirect URL.
4. Register the intended admin account, then assign its `profiles.role` to `admin` from Supabase SQL Editor. Never let public users update their own role.

## Video and copyright notes
Video upload is limited by the Supabase project plan and bucket limits. Use only media you own or are licensed to distribute. Public storage URLs can be accessed by anyone who has the URL. The HTML5 player supports direct browser-compatible media URLs such as MP4/WebM; third-party streaming pages are not guaranteed to play inline.

## Analytics limits
The analytics page currently reports database catalogue totals and content completeness. Actual visitor, playback, download, and install metrics require event collection and are not presented as real until that backend is implemented.

## Deploy
Upload the contents of the `NOVOCAIN` folder to the root of an HTTPS static host such as GitHub Pages. After deployment, update Supabase Auth redirect URLs to match that exact domain. On Android Chrome, use the browser menu and choose Install app / Add to Home screen.
