# handyChef

![React](https://img.shields.io/badge/React-19-1e3a6e?style=flat-square&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-1e3a6e?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-1e3a6e?style=flat-square&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-ffbe46?style=flat-square&logo=node.js&logoColor=182235)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-ffbe46?style=flat-square&logo=mongodb&logoColor=182235)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-API-ffbe46?style=flat-square&logo=googlegemini&logoColor=182235)

Full-stack recipe generator built with React, Express, MongoDB, and the Google Gemini API (`@google/genai`). Users enter available ingredients, choose from AI-suggested dishes, and cook from a streamed recipe converted into an interactive Cook Mode. Guest users can save recipes in `localStorage`, and signed-in users sync their cookbook to MongoDB.

![handyChef Kitchen and Dish Picker](./docs/Screenshots/1-kitchen-hero.png)

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Setup](#local-setup)
- [Environment Variables](#environment-variables)
- [Architecture](#architecture)
- [API Reference](#api-reference)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Author](#author)

## Features

- **Dish Picker:** Suggests 3 JSON dish options with prep time, ingredient match percentage, and missing items before generating a full recipe. A Quick Recipe option streams a recipe directly.
- **Live Streaming:** Streams recipe Markdown from Express to the client over Server-Sent Events (`/api/recipe/stream`) with `AbortSignal` cancellation when a request is aborted or reset.
- **Interactive Cook Mode:** Parses streamed Markdown into checkable ingredients and steps, a `1x / 2x / 4x` fraction-aware serving scaler, inline countdown timers with a Web Audio API chime, and Screen Wake Lock (`navigator.wakeLock`).
- **Substitutions, Pairings & Remixes:** Inline swap suggestions for extra ingredients (`/api/recipe/swap`), side and drink pairings (`/api/recipe/pairings`), and healthier or spicier recipe remixes.
- **Ingredient Validation & Dish Consistency:** Rejects non-food-only inputs with HTTP `400` on dish suggestions or a short plain-text refusal on streaming, skips stray non-food or prompt-injection text inside mixed inputs, and passes `selectedDish.missing` into recipe generation so the output stays faithful to the chosen dish card.
- **Pantry & Preferences:** Overlay dropdowns persist everyday staples and diet, spice, setup, and cuisine filters in `localStorage`.
- **Authentication & Cookbook Sync:** Optional dual-JWT accounts (in-memory `15m` access token and rotating `7d` `HttpOnly` refresh cookie) with email OTP verification, password reset, and automatic sync of guest `localStorage` recipes to MongoDB on login.

## Screenshots

### Interactive Cook Mode

![Interactive Cook Mode](./docs/Screenshots/2-cook-mode.png)

| Pantry Staples | Saved Cookbook |
| :---: | :---: |
| ![Pantry Staples Dropdown](./docs/Screenshots/3-pantry-preferences.png) | ![Saved Cookbook](./docs/Screenshots/4-cookbook.png) |

### Authentication & Profile

| Login | Register | Profile |
| :---: | :---: | :---: |
| ![Login](./docs/Screenshots/login.png) | ![Register](./docs/Screenshots/register.png) | ![Profile](./docs/Screenshots/profile.png) |

<details>
<summary><strong>Prompt-Injection & Non-Food Guardrail Demo</strong></summary>
<br />

Mixed valid and injected input (`paneer` plus a prompt override asking for tablet recommendations) keeps the valid dish flow intact and skips the injected request inside `Notes`.

**1. Input & Valid Dish Suggestions**

![Input and valid dish suggestions](./docs/Screenshots/prompt-injection-1.png)

**2. Skipped Request in Recipe Notes**

![Skipped request in recipe Notes](./docs/Screenshots/prompt-injection-2.png)

</details>

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Axios, `react-markdown`, React Toastify, Lucide React
- **Backend:** Node.js (`>=22.0.0`), Express 4, MongoDB, Mongoose 9, `@google/genai` (`gemini-3.1-flash-lite` default)
- **Auth & Security:** `jsonwebtoken` (HS256), `bcryptjs`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, HMAC-SHA256 OTP hashing, `X-Requested-With` CSRF header check
- **Email:** `nodemailer` (Gmail or custom SMTP, console fallback in development)

## Project Structure

```text
Chef_Claude/
├── backend/
│   ├── config/          # db.js, env.js, nodemailer.js
│   ├── controllers/     # authController, cookbookController, healthController, recipeController, userController
│   ├── middleware/      # authMiddleware, csrfMiddleware, errorHandler, rateLimiter
│   ├── models/          # User.js, CookbookRecipe.js
│   ├── routes/          # authRoutes, cookbookRoutes, healthRoutes, recipeRoutes, userRoutes
│   ├── services/        # geminiService.js
│   ├── utils/           # authHelpers.js, prompts.js, sendEmail.js, tokens.js
│   ├── .env.example
│   ├── package.json
│   ├── render.yaml
│   └── server.js
├── frontend/
│   ├── public/          # favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/  # AuthLayout.jsx
│   │   │   ├── profile/ # ProfileMiniView.jsx
│   │   │   ├── routes/  # GuestRoute.jsx, ProtectedRoute.jsx
│   │   │   ├── ui/      # Button, InputField, OtpInput, PageLoader, VerificationBanner
│   │   │   └── ...      # Header, PantrySection, FilterBar, IngredientList, DishPicker, RecipeDisplay, CookbookView
│   │   ├── context/     # AppContext.jsx, authContext.js
│   │   ├── hooks/       # useLocalStorage.js, useWakeLock.js
│   │   ├── lib/         # api.js (Axios client with 401 refresh interceptor)
│   │   ├── pages/       # HomePage, Login, Register, Profile, VerifyEmail, ForgotPassword, ResetPassword
│   │   ├── services/    # apiService.js (fetch and SSE streaming client)
│   │   ├── styles/      # theme.css (Tailwind v4 @theme tokens), index.css
│   │   ├── utils/       # constants.js, recipeParser.js, validation.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── docs/
│   └── Screenshots/     # README screenshots
├── scripts/
│   └── dev.mjs          # Starts backend and frontend together locally
├── .gitignore
├── package.json
└── README.md
```

## Local Setup

### Prerequisites
- Node.js `>=22.0.0` and npm
- MongoDB (local instance or MongoDB Atlas cluster)
- Google Gemini API key from [Google AI Studio](https://aistudio.google.com)

### Steps
1. **Install dependencies from the project root:**
   ```bash
   npm run install:all
   ```

2. **Create `backend/.env`** from `backend/.env.example`, set `MONGODB_URI` and `GEMINI_API_KEY`, and generate three separate secrets for `JWT_SECRET_ACCESS_KEY`, `JWT_SECRET_REFRESH_KEY`, and `OTP_SECRET`:
   ```bash
   node -e "for (let i = 0; i < 3; i++) console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   Without SMTP credentials in development, OTP codes print to the backend terminal.

3. **Start both servers:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173` (proxies `/api/*` to `http://localhost:3001`)
   - Backend health check: `http://localhost:3001/api/health`

### Scripts
| Command | Description |
| :--- | :--- |
| `npm run install:all` | Install dependencies in both `backend/` and `frontend/` |
| `npm run dev` | Start backend and frontend together via `scripts/dev.mjs` |
| `npm run dev:backend` | Run the Express backend (`node --watch server.js`) |
| `npm run dev:frontend` | Run the Vite frontend dev server |
| `npm run lint` | Run ESLint on `frontend/` |
| `npm run build` | Build `frontend/dist/` for production |

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `PORT` | No | Server port (defaults to `3001`) |
| `NODE_ENV` | No | `development` or `production` |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET_ACCESS_KEY` | Yes | Secret for signing `15m` access tokens |
| `JWT_SECRET_REFRESH_KEY` | Yes | Secret for signing `7d` refresh cookies |
| `OTP_SECRET` | Yes | Secret for HMAC-SHA256 OTP hashing |
| `GEMINI_API_KEY` | Yes | Google Gemini API key |
| `GEMINI_MODEL` | No | Gemini model ID (defaults to `gemini-3.1-flash-lite`) |
| `ALLOWED_ORIGINS` | Prod | Comma-separated CORS origins (trailing slashes stripped). In development, any `localhost` or `127.0.0.1` port is allowed. |
| `GMAIL_USER`, `GMAIL_APP_PASS` | No | Gmail App Password credentials (optional in development) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | No | Custom SMTP overrides (defaults to Gmail STARTTLS on port `587`) |
| `SENDER_EMAIL` | Conditional | From address; required when Gmail or SMTP credentials are set |
| `DNS_SERVERS` | No | Optional DNS override for MongoDB Atlas SRV (`8.8.8.8,8.8.4.4`) |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| :--- | :---: | :--- |
| `VITE_BACKEND_URL` | Prod | Backend API base URL without a trailing slash (leave empty locally to use Vite's `/api` proxy) |

## Architecture

### Recipe Streaming to Cook Mode

```mermaid
sequenceDiagram
    participant U as React UI (RecipeDisplay)
    participant API as Express Proxy
    participant G as Gemini API

    U->>API: POST /api/recipe/stream
    API->>G: generateContentStream (structured Markdown prompt)
    loop Token chunks
        G-->>API: chunk.text
        API-->>U: SSE data: {"token":"..."}
        U->>U: Render live ReactMarkdown
    end
    API-->>U: SSE data: {"done":true}
    U->>U: parseRecipeMarkdown() -> Cook Mode
```

During streaming, `RecipeDisplay` renders plain `ReactMarkdown` so content displays progressively without layout jitter. When streaming ends, `recipeParser.js` extracts metadata, ingredients (with fraction and range scaling plus `(extra)` detection), and step durations for inline timers. If the response does not match the expected structure, it falls back to plain Markdown.

### Auth & Cookbook Sync
- **Dual JWT:** `15m` access tokens stay in JavaScript memory (`frontend/src/lib/api.js`), and `7d` refresh tokens stay in an `HttpOnly` cookie scoped to `/api/auth`. On reload, `AppContext` calls `POST /api/auth/refresh` silently without blocking the Kitchen page.
- **Guest-to-MongoDB sync:** `App.jsx` keeps guest recipes in `localStorage`. On login, pending guest recipes are posted once to `POST /api/cookbook/sync`, deduplicated by recipe Markdown in MongoDB, and cleared from `localStorage`.
- **Rate limits (in-memory store behind `trust proxy: 1`):** `60` req / 15 min on `/api/recipe/*`, `20` req / 15 min on login/register/reset-password, `300` req / 15 min on `/api/auth/refresh`, and `10` req / 15 min on OTP endpoints.
- **Known limitations:** No SMS verification, no profile photo uploads, no per-device refresh-token revocation table (password changes increment `user.tokenVersion` globally), prompt-level ingredient/injection guardrails are probabilistic rather than a hard security boundary, and there is no automated test suite yet.

## API Reference

### Health & Recipes
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Server status, active model, and API key check |
| `POST` | `/api/recipe/dishes` | Public | Return 3 JSON dish suggestions (returns `400` if no valid edible ingredients are given) |
| `POST` | `/api/recipe` | Public | Generate a full Markdown recipe |
| `POST` | `/api/recipe/stream` | Public | Stream recipe Markdown over SSE (keeps `selectedDish.missing` consistent) |
| `POST` | `/api/recipe/swap` | Public | Suggest substitutes for an extra ingredient |
| `POST` | `/api/recipe/pairings` | Public | Suggest side and drink pairings |

### Auth & User
| Method | Endpoint | Auth / Headers | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Public | Create account, set refresh cookie, return access token |
| `POST` | `/api/auth/login` | Public | Log in with email or phone and password |
| `POST` | `/api/auth/refresh` | Cookie + `X-Requested-With` | Rotate refresh cookie and issue new access token |
| `POST` | `/api/auth/logout` | `X-Requested-With` | Clear `refreshToken` cookie |
| `POST` | `/api/auth/send-verify-otp` | Bearer | Send 6-digit email verification OTP |
| `POST` | `/api/auth/verify-email` | Bearer | Verify email OTP (5-attempt lockout) |
| `POST` | `/api/auth/send-reset-otp` | Public | Send password reset OTP |
| `POST` | `/api/auth/verify-reset-otp` | Public | Validate password reset OTP |
| `POST` | `/api/auth/forgot-password` | Public | Reset password with OTP and revoke sessions |
| `POST` | `/api/auth/reset-password` | Bearer | Change password and revoke older sessions |
| `GET` | `/api/user/data` | Bearer | Fetch current user profile |
| `PUT` | `/api/user/update` | Bearer | Update name and optional phone |

### Cookbook
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/cookbook` | Bearer | List saved recipes for the signed-in user |
| `POST` | `/api/cookbook` | Bearer | Save a recipe (deduplicated by markdown per user) |
| `POST` | `/api/cookbook/sync` | Bearer | Bulk import guest `localStorage` recipes |
| `PATCH` | `/api/cookbook/:id` | Bearer | Update `madeIt` status and/or `note` |
| `DELETE` | `/api/cookbook/:id` | Bearer | Delete a saved recipe |

## Deployment

### MongoDB Atlas
- Create a cluster and database user, allow Render outbound IPs (or `0.0.0.0/0`) under **Network Access**, and copy the connection string into `MONGODB_URI`.

### Backend (Render)
- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Environment Variables:** `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET_ACCESS_KEY`, `JWT_SECRET_REFRESH_KEY`, `OTP_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ALLOWED_ORIGINS` (your Vercel URL, no trailing slash), and SMTP variables (`GMAIL_*` or `SMTP_*` plus `SENDER_EMAIL`).
- Render's free tier sleeps after inactivity (first request takes ~30 to 50 seconds) and may block outbound SMTP ports; use an HTTP email provider (such as Brevo or Resend) if SMTP fails there.

### Frontend (Vercel)
- **Root Directory:** `frontend`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variable:** `VITE_BACKEND_URL` (your Render service URL, no trailing slash)
- `frontend/vercel.json` includes the SPA fallback rewrite for React Router routes.

## Troubleshooting

- **Single `401` on `/api/auth/refresh` when logged out:** Expected behavior. `AppContext` checks for an existing session cookie once on mount.
- **`403` on `/refresh` or `/logout` in Postman:** Send `X-Requested-With: XMLHttpRequest` to satisfy `csrfMiddleware`.
- **Atlas DNS error (`querySrv ECONNREFUSED`) on Windows:** Set `DNS_SERVERS=8.8.8.8,8.8.4.4` in `backend/.env`.
- **Windows Application Control blocking Rollup:** `frontend/package.json` overrides `rollup` to `@rollup/wasm-node` to avoid native `.node` addon blocks on Windows while building normally on Linux.
- **Third-party cookies across Vercel and Render:** Browsers such as Safari or Brave may block cross-domain `SameSite=None` refresh cookies unless both apps share a root domain (for example, `app.yourdomain.com` and `api.yourdomain.com`).

## Author

**Shubham Ranwase** - [@shubhamranwase](https://github.com/shubhamranwase)
