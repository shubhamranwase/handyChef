# handyChef

A React and Express recipe generator that turns ingredients you have on hand into practical recipes using `Qwen/Qwen2.5-72B-Instruct` via Hugging Face Inference.

## Features

- **Express API Proxy:** Keeps `HF_API_KEY` on the server with CORS allowlisting, request validation, and rate limiting.
- **2-Step Dish Picker:** Suggests 3 dish options with prep time, ingredient match percentage, and missing items before generating the full recipe.
- **Live Streaming + Interactive Cook Mode:** Streams recipe tokens via SSE (`/api/recipe/stream`) into checkable ingredients and steps, `1x / 2x / 4x` serving scaling, inline countdown timers with audio chimes, and screen wake lock (`navigator.wakeLock`).
- **Smart Substitutions & Quick Remix:** Inline swap suggestions for missing items (`/api/recipe/swap`), one-click healthier/spicier remixes, and serving pairings (`/api/recipe/pairings`).
- **Always-On Pantry & Saved Cookbook (`localStorage`):** Persists everyday staples, preferences, and saved recipes with personal notes and "Made it" status.

## Tech Stack

- **Frontend (`frontend/`):** React 19, Vite, Tailwind CSS, `react-markdown`, Lucide React (Vercel)
- **Backend (`backend/`):** Node.js, Express, `cors`, `express-rate-limit`, `@huggingface/inference` (Render)
- **Model:** `Qwen/Qwen2.5-72B-Instruct`

## Project Structure

```text
handyChef/
├── backend/                  # Express API proxy (Render)
│   ├── config/               # Environment and CORS config
│   ├── controllers/          # Request validation and handlers
│   ├── middleware/           # Rate limiter and error handler
│   ├── routes/               # /api/health and /api/recipe
│   ├── services/             # Hugging Face Inference integration
│   ├── utils/                # Prompt builders
│   ├── .env.example
│   ├── package.json
│   ├── render.yaml
│   └── server.js
├── frontend/                 # React + Vite client (Vercel)
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/       # Header, PantrySection, FilterBar, IngredientList, DishPicker, RecipeDisplay, CookbookView
│   │   ├── hooks/            # useLocalStorage, useWakeLock
│   │   ├── pages/            # HomePage
│   │   ├── services/         # API & SSE client
│   │   ├── styles/           # Centralized theme tokens (theme.css) and Tailwind entry (index.css)
│   │   ├── utils/            # Constants and recipe parser / scaler
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── scripts/
│   └── dev.mjs               # Runs backend and frontend together locally
├── package.json
└── README.md
```

## Local Development

1. Install dependencies for both apps:
   ```bash
   npm run install:all
   ```

2. Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=3001
   HF_API_KEY=your_huggingface_api_key_here
   HF_MODEL=Qwen/Qwen2.5-72B-Instruct
   ALLOWED_ORIGINS=http://localhost:5173
   ```

3. Start both servers:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173` (proxies `/api/*` to `http://localhost:3001`)
   - Backend health check: `http://localhost:3001/api/health`

## Deployment (Vercel + Render)

### Backend on Render
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:** `HF_API_KEY`, `HF_MODEL`, `ALLOWED_ORIGINS` (your Vercel URL)

### Frontend on Vercel
- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_API_BASE_URL` (your Render service URL)
