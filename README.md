# EduNova AI

## Screenshots

Add these captures under `docs/screenshots/`:

![Student dashboard](docs/screenshots/dashboard.png)
![AI tutor conversation](docs/screenshots/ai-tutor.png)
![Video Notes coming-soon screen](docs/screenshots/video-notes.png)
![Doubt Scanner coming-soon screen](docs/screenshots/doubt-scanner.png)

EduNova AI is a single-page learning-platform prototype. Its HTML page presents a student dashboard, tutor chat, course recommendations, progress views, and study-support screens. The repository currently contains a front-end demo, not a complete or production-ready learning service.

## Run locally

No package installation or build step is required. From the repository root, start a static server:

```powershell
py -m http.server 8000
```

Open [http://localhost:8000/](http://localhost:8000/). The root page is `index.html`. You can also open that file directly in a browser, though serving it locally is more representative of deployment.

Use **Try demo** to explore the UI without creating an account. Demo chat is limited in the browser to 3 messages per visit and is more strictly rate-limited by the API. The included ZIP contains the app page and its CSS/JavaScript assets. The static Python server only serves the UI; run `npx vercel dev` to exercise `/api/chat` locally. Copy `.env.example` to `.env.local` and set both API values there before starting Vercel's local dev server.

## AI tutor

The tutor sends messages to the serverless `/api/chat` function. Authenticated requests include a Firebase ID token; the function verifies it through Firebase Identity Toolkit and calls Gemini using the server-side `GEMINI_API_KEY`. The browser never receives or stores the Gemini key.

## Authentication

The app uses Firebase Authentication for email/password sign-up and sign-in, password reset emails, Google popup sign-in, and persisted sign-in state. The Firebase web configuration in `firebase-config.js` is public client configuration; the server verifies ID tokens using `FIREBASE_WEB_API_KEY` from its environment.

1. In the [Firebase console](https://console.firebase.google.com/), open project `purva-edunova-ai`, then go to **Authentication → Sign-in method**.
2. Enable **Email/Password** and **Google**. For Google, choose a support email and save.
3. Under **Authentication → Settings → Authorized domains**, add your Vercel production domain and any Vercel preview domains you will use.
4. In Vercel **Project Settings → Environment Variables**, set `FIREBASE_WEB_API_KEY` to the Firebase project's web API key and set `GEMINI_API_KEY` to your Gemini key. Apply them to Production and any Preview/Development environments you use, then redeploy.

The demo option does not authenticate users. It allows up to 3 messages per browser visit and the API applies a stricter per-IP limit; the in-memory limit is only suitable for a demo and is not shared across serverless instances.

## Deploy

1. Push this repository to GitHub and open [Vercel](https://vercel.com/). Select **Add New → Project**, find `Purva-11/EduNova-AI-TeamSynapse`, and select **Import**.
2. Keep the repository root as the **Root Directory**. No framework preset or build command is required for this static app and Vercel function.
3. In **Environment Variables**, add `GEMINI_API_KEY` and `FIREBASE_WEB_API_KEY` with their respective values. Select the environments you want to enable (at minimum **Production**; select **Preview** and **Development** to use the tutor in preview/local deployments).
4. Select **Deploy**. After deployment completes, open `https://<your-vercel-domain>/` and use **Try demo** to test the tutor.

Do not commit `.env.local` or a real API key. `.env.example` is only a placeholder template.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Main app page and markup, served at the site root. |
| `style.css` | App styles. |
| `app.js` | App behavior. |
| `firebase-config.js` | Public Firebase web configuration used by the browser SDK. |
| `api/chat.js` | Vercel serverless Gemini chat endpoint. |
| `.env.example` | Placeholder names for local Gemini and Firebase environment variables. |
| `EduNova-TeamSynapse-SourceCode.zip` | Packaged app page, CSS, JavaScript, Firebase config, and Vercel chat function. |

## Current scope and known limitations

- Mockup-only screens are labeled **Coming soon**. Dashboard, course, progress, and peer information is sample data; video-note generation and doubt scanning/camera capture are not implemented.
- Demo preview does not create an account or persist learning progress. Real account sign-in is handled by Firebase Authentication.
- Account sign-in and registration use Firebase Authentication; learning progress and dashboard content remain prototype/sample data.
- The tutor requires valid `GEMINI_API_KEY` and `FIREBASE_WEB_API_KEY` values configured in Vercel. The demo's in-memory IP rate limit is not shared across serverless instances and is not a production abuse-control system.

The app is best treated as a UI/interaction prototype. A production version needs persistent data storage, production-grade abuse controls for AI requests, and tests for its user flows.
