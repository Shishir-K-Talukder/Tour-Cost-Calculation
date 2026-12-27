# Security model and hardening checklist

## What is public and what is secret
| Item | Secret? | Why |
|---|---|---|
| Firebase web config (`apiKey`, `projectId`, ...) | No | It only identifies the project. Every Firebase web app ships it. |
| Firestore Rules | No (but they are the real lock) | They decide who can read or write each document. |
| Google sign-in | No | Identity comes from Google, verified by Firebase. |
| **Service-account JSON / admin keys / private tokens** | **YES, never** | Full admin access. Never put these in the repo, the page or chat. |

Hiding the web config does not add security. Security comes from the layers below.

## Layers (all required)
1. **Firestore Rules (`firestore.rules`)** - default deny; only managers write their own tour;
   members read only tours they belong to; field types and sizes are validated; no writes to
   a tour that has ended.
2. **Verified Google email only** - rules require `email_verified == true`.
3. **App Check** - Firebase Console -> App Check -> register the web app with reCAPTCHA
   (v3 or Enterprise) -> **Enforce** for Firestore. This blocks scripts and bots that copy
   your config from calling the database.
4. **API key restriction** - Google Cloud Console -> APIs & Services -> Credentials ->
   the browser key -> *Application restrictions: Websites* -> allow
   `https://USERNAME.github.io/*` and `http://localhost:*`. *API restrictions*: only the
   Firebase services you use.
5. **Content Security Policy** - `index.html` and `guide.html` send a CSP meta tag that allows
   scripts only from `'self'` and Google's Firebase CDN. No inline scripts or event handlers
   are used, so injected inline code will not run. (GitHub Pages cannot set HTTP headers, so
   `frame-ancestors` clickjacking protection is not available there.)
6. **Output escaping** - all user-provided text (tour names, member names, expense titles) is
   escaped before it is put into HTML (`esc()` in `app.js`). Never use `innerHTML` with raw data.
7. **No secrets in the repo** - `.gitignore` blocks service-account and admin files.

## Hardening checklist
- [ ] Publish the new `firestore.rules`.
- [ ] Enable App Check and enforce it for Firestore.
- [ ] Restrict the browser API key to your GitHub Pages domain.
- [ ] Remove unused sign-in providers in Authentication.
- [ ] Authentication -> Settings -> keep only your real domains in Authorized domains.
- [ ] Turn on Firebase budget alerts (Billing -> Budgets) to catch abuse.
- [ ] Rotate any key that was ever pasted into chat, a screenshot or a public file.
- [ ] Review Firestore Usage weekly; unexpected spikes mean abuse.
- [ ] Keep managers' Gmail accounts protected with 2-step verification.
- [ ] Back up data regularly (Export JSON in Settings) and store backups privately.

## Known limits (be honest with users)
- Members can see the other members' names and Gmail addresses for their own tour.
- `tourPublic` lets any signed-in user read a tour's name, manager name and status so they can
  send a join request. Do not store private data there.
- Anyone with a tour ID can see that tour's name and manager name; they still cannot read the
  tour's money data unless their Gmail is a member.

## Reporting
If you find a vulnerability, do not post it publicly. Contact the project owner privately.
