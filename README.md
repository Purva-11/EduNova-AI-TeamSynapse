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

The optional backend is **not included**. The page expects an API at `http://localhost:4000/api`, including `/auth/login` and `/auth/register`; when it cannot connect, registration and sign-in fall back to browser-local demo accounts. The included ZIP contains the same page as `EduNova-Final.html`.

## AI tutor

The tutor calls Google’s Gemini API directly from the browser. Use the key button in the chat to enter an API key. The key is stored in that browser’s `localStorage`; do not use a production credential or share the browser profile. A backend proxy and proper secret handling are needed before exposing this to users.

## Project structure

| Path | Purpose |
| --- | --- |
| `EduNova-SourceCode-TeamSynapse.html` | Main app page; markup, styles, and JavaScript are currently in one file. |
| `EduNova-TeamSynapse-SourceCode.zip` | Packaged copy of the same page, named `EduNova-Final.html` inside the archive. |

## Current scope and known limitations

- Most screens are UI mockups with sample progress, course, and peer data. Video-note generation, doubt scanning/camera capture, and several other screen actions are not implemented.
- Demo authentication stores local account data, including passwords, in `localStorage`; it is not secure authentication and should not be used for real accounts.
- There is no backend source, dependency manifest, automated test suite, or deployment configuration in this repository.
- The tutor requires a valid Gemini API key and network access. The API key is exposed to the browser by design in this prototype.

The app is best treated as a UI/interaction prototype. A production version needs a backend for authentication and AI requests, persistent data storage, and tests for its user flows.
