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

Open [http://localhost:8000/EduNova-SourceCode-TeamSynapse.html](http://localhost:8000/EduNova-SourceCode-TeamSynapse.html). You can also open the HTML file directly in a browser, though serving it locally is more representative of deployment.

Use **Enter Demo Preview** to explore the UI without creating an account; this is not authentication. The included ZIP contains the app page and its CSS/JavaScript assets. The static Python server only serves the UI; run `npx vercel dev` to exercise the `/api/chat` function locally. Copy `.env.example` to `.env.local` and set your Gemini API key there before starting Vercel's local dev server.

## AI tutor

The tutor sends messages to the serverless `/api/chat` function, which calls Gemini using the server-side `GEMINI_API_KEY` environment variable. The browser never receives or stores the Gemini key.

## Deploy

1. Push this repository to GitHub and open [Vercel](https://vercel.com/). Select **Add New → Project**, find `Purva-11/EduNova-AI-TeamSynapse`, and select **Import**.
2. Keep the repository root as the **Root Directory**. No framework preset or build command is required for this static app and Vercel function.
3. In **Environment Variables**, add `GEMINI_API_KEY` and paste your Gemini API key as its value. Select the environments you want to enable (at minimum **Production**; select **Preview** and **Development** to use the tutor in preview/local deployments).
4. Select **Deploy**. After deployment completes, open `https://<your-vercel-domain>/EduNova-SourceCode-TeamSynapse.html` and use **Enter Demo Preview** to test the tutor.

Do not commit `.env.local` or a real API key. `.env.example` is only a placeholder template.

## Project structure

| Path | Purpose |
| --- | --- |
| `EduNova-SourceCode-TeamSynapse.html` | Main app page and markup. |
| `style.css` | App styles. |
| `app.js` | App behavior. |
| `api/chat.js` | Vercel serverless Gemini chat endpoint. |
| `.env.example` | Placeholder for the local Gemini environment variable. |
| `EduNova-TeamSynapse-SourceCode.zip` | Packaged app page, CSS, JavaScript, and Vercel chat function. |

## Current scope and known limitations

- Mockup-only screens are labeled **Coming soon**. Dashboard, course, progress, and peer information is sample data; video-note generation and doubt scanning/camera capture are not implemented.
- Demo preview does not create an account or persist credentials. Real sign-in requires the optional backend; never enter real credentials in this prototype.
- Account sign-in and registration still require an optional external backend, which is not included.
- The tutor requires a valid `GEMINI_API_KEY` configured in Vercel. The demo's in-memory IP rate limit is not shared across serverless instances and is not a production abuse-control system.

The app is best treated as a UI/interaction prototype. A production version needs a backend for authentication and AI requests, persistent data storage, and tests for its user flows.
