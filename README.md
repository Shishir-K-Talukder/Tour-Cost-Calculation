# Tour Fund Management System

Static web app (GitHub Pages) + Firebase Authentication + Cloud Firestore.

## Project structure
```
index.html          App markup only (no inline scripts)
guide.html          Bangla/English user guide (public, no login)
css/
  style.css         All app styles
  guide.css         Guide page styles
js/
  config.js         Firebase web config (public by design, see SECURITY.md)
  app.js            App logic, i18n, Firestore calls
  guide.js          Guide page language switch
images/             Destination slides and cartoon avatars (manager.svg, member.svg)
firestore.rules     Firestore security rules (publish in Firebase Console)
SECURITY.md         Security model and hardening checklist
```

## Setup (once)
1. Firebase Console -> Authentication -> Sign-in method -> enable **Google**.
2. Firestore Database -> create (location `asia-south1`).
3. Firestore -> Rules -> paste `firestore.rules` -> **Publish**.
4. Authentication -> Settings -> Authorized domains -> add `USERNAME.github.io`.
5. Put your web config in `js/config.js` (it is public, that is normal for Firebase web apps).
6. Apply the security checklist in `SECURITY.md` (API key restriction + App Check).
7. GitHub repo -> Settings -> Pages -> Deploy from a branch -> `main` / `(root)`.

## Upload to GitHub (phone browser)
Upload the folders `css`, `js`, `images` and the files `index.html`, `guide.html`,
`firestore.rules`, `README.md`, `SECURITY.md`, `.gitignore` keeping the same paths.
Do NOT upload any file named like `serviceAccount*.json` or `*-adminsdk-*.json`.

## Local test
Browsers block ES modules opened directly from disk, so use a local server:
```
python3 -m http.server 8080      # then open http://localhost:8080
```
