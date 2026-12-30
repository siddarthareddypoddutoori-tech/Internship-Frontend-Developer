# Consistency.AI — Responsive Landing Page & Enrollment API

Internship Submission (**A5 - Frontend Developer**) featuring a responsive **Consistency.AI** landing page inside `frontend/` and a lightweight Python enrollment API inside `backend/`, structured for one-click deployment on **Render** via `render.yaml`.

## Brand Palette

| Role | Color | Hex |
| --- | --- | --- |
| Deep Blue (Primary Accent) | Blue | `#2563EB` |
| Sky (Secondary Accent) | Sky | `#4FB3F0` |
| Ink (Headings & Dark Surfaces) | Ink | `#0B1220` |
| Page Background | Ice Blue | `#F2F5FD` |

## Assignment Checklist (A5)

- [x] **Hero section**: Headline, one-line pitch, and `"Join the course"` button.
- [x] **Curriculum**: 12-week Python block (**Days 1–84**), followed by **DSA from Week 13+**, with interactive phase filter tabs.
- [x] **Weekly rhythm**: **Monday–Friday** learning & practice, **Saturday** interview day, **Sunday** aptitude.
- [x] **FAQ section**: 5 accessible accordion questions that smoothly open and close.
- [x] **Sign-up form**: Name, email, and phone with real-time + submit validation, accessible error messages, and confirmation state. Works standalone *and* syncs with the `backend/` API when configured.
- [x] **Responsive design**: Mobile-first layout tuned for **360 px** mobile and **1440 px** desktop viewports.
- [x] **Accessibility**: Skip link, semantic landmarks, proper heading hierarchy, WCAG AA contrast, visible focus rings, `aria-*` states, and `prefers-reduced-motion` support.

## Project Structure

```text
.
├── frontend/              # Static landing page (HTML5 / CSS3 / ES6 JS)
│   ├── index.html
│   ├── styles.css
│   ├── config.js          # Optional Render backend API URL
│   └── app.js
├── backend/               # Python stdlib REST API (zero third-party deps)
│   ├── app.py
│   ├── requirements.txt
│   ├── .env.example
│   └── data/.gitkeep
├── render.yaml            # Render Blueprint (frontend + backend)
├── .gitignore
└── README.md
```

## Run Locally

### 1. Start the Backend API

```bash
cd backend
python app.py
```

The API runs on `http://localhost:8000`.

### 2. Serve the Frontend

Open a second terminal:

```bash
cd frontend
python -m http.server 3000
```

Visit `http://localhost:3000`.

> To connect the frontend form to your local backend, set `API_BASE_URL: "http://localhost:8000"` inside `frontend/config.js`. When left empty (`""`), the form validates and records sign-ups cleanly in client-side mode so the page also works seamlessly on GitHub Pages, Netlify, or static previews.

## API Endpoints (`backend/app.py`)

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check used by Render |
| `GET` | `/api/course` | Curriculum & weekly rhythm JSON |
| `POST` | `/api/enroll` | Validates & stores `{ name, email, phone }` |
| `GET` | `/api/enrollments` | Returns total count (full records require `X-Admin-Key`) |

## Deploy on Render

### Option A: One-Click Blueprint (`render.yaml`)

1. Push this repository to GitHub.
2. Open [Render Dashboard](https://dashboard.render.com/) → **New +** → **Blueprint**.
3. Select this GitHub repository — Render reads `render.yaml` and creates:
   - `consistency-ai-backend` (Python Web Service, rootDir: `backend`)
   - `consistency-ai-frontend` (Static Site, rootDir: `frontend`)
4. Copy the live backend URL (e.g. `https://consistency-ai-backend.onrender.com`), paste it into `frontend/config.js` as `API_BASE_URL`, and push to GitHub. Render auto-redeploys the frontend.

### Option B: Manual Setup on Render

**Backend (Web Service):**
- Root Directory: `backend`
- Runtime: `Python 3`
- Build Command: `pip install -r requirements.txt`
- Start Command: `python app.py`
- Health Check Path: `/api/health`

**Frontend (Static Site):**
- Root Directory: `frontend`
- Build Command: *(leave blank)*
- Publish Directory: `.`

## License

Built for the A5 Frontend Developer internship submission.
