# NOVOCAIN — Supabase-connected build

## Connected features
- Supabase email/password sign-up, sign-in and sign-out.
- Supabase `titles` catalogue and shared watchlists.
- Admin-only title management and artwork uploads to the `novocain-artwork` bucket.
- Public demo titles remain as sample content; records added by an admin are shared from Supabase.

## Configuration
`supabase.js` contains the project URL and browser publishable key. The publishable key is expected to be visible in a browser; never add a Supabase `service_role` or secret key to this project.

## Make your account an admin
1. Create your account through `auth.html` and confirm your email if confirmation is enabled.
2. In Supabase SQL Editor, run this command, replacing the email with the exact email you registered with:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
and lower(u.email) = lower('YOUR-REGISTERED-EMAIL');
```
3. Sign out and sign in again. Admin pages read the role from the protected `profiles` table. Do not let public users update their own role.

## Notes / limitations
- The current database has catalogue records, artwork URLs, basic series season metadata and user watchlists. Detailed episodes, real visitor analytics, playback/view/download tracking and video hosting are not implemented yet.
- Video files are not uploaded. Only artwork goes to Supabase Storage. Use only media you own or are authorised to distribute.
- Demo catalogue titles are static sample data, not database records.
- Host all files together on GitHub Pages or another static host. If using GitHub Pages, add the deployed site URL under Supabase Authentication → URL Configuration → Redirect URLs.
- Supabase Row Level Security must remain enabled. Do not disable policies to fix client errors.


## Install NOVOCAIN on Android (PWA)
- Deploy the contents of this folder to the root of an HTTPS website (GitHub Pages works).
- Open the website in Chrome on Android. Use the browser menu and choose **Install app** or **Add to Home screen**.
- The app opens in standalone mode with its own NOVOCAIN icon. The service worker caches the app shell for basic offline loading; Supabase account and catalogue operations still require internet.
- If Chrome does not show Install app immediately, reload the deployed site and check the browser menu.

## Admin video uploads and editing

1. Run `SUPABASE_VIDEO_STORAGE_SETUP.sql` once in the Supabase SQL Editor. It creates the `novocain-videos` bucket and policies: public playback, admin-only upload/update/delete.
2. Sign in with the account whose `profiles.role` is `admin`.
3. Open `admin.html`. Add a movie or series, select poster/backdrop, and choose an authorised MP4/WebM/QuickTime video file. The admin page uploads files to Supabase Storage and saves the public playback URL in `titles.video_reference`.
4. Use **Edit** beside an existing title to change its metadata or replace its artwork/video. Leave file inputs empty to keep existing assets.

The SQL sets a 500 MiB per-object limit. Actual upload availability and bandwidth depend on the Supabase plan and project limits. For larger videos, use a dedicated video host and paste its authorised playback URL into the video reference field. Public playback URLs are accessible to anyone who has them; do not upload private material. Only upload and stream content you own or are licensed to distribute.

The current admin editor writes the existing `titles` schema. Series season information is stored as JSON metadata; per-episode video management is not yet implemented.
