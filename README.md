# Frontend README - ITC ISMS Platform

## Stack

- React 18
- Vite 5
- React Router 6
- TailwindCSS
- Supabase JS client

## Purpose

The frontend provides:

- Authentication UX (login/signup)
- Assessment flow UI (ISMS, GAP, Risk, SOA)
- Dashboard + operational modules (Policies, Risks, Tasks, Evidence)
- Privacy/Cookie policy pages and consent popup
- Human-readable reporting views for generated results

## Scripts

```bash
npm run dev      # start local dev server
npm run build    # production build
npm run preview  # preview build output
```

## Environment Variables

Create `frontend/.env`:

```env
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable_or_anon_key>
VITE_API_URL=http://localhost:3001
```

## Project Structure (key paths)

- `src/App.jsx` - app routes and route guards
- `src/components/Layout.jsx` - main shell/sidebar/header
- `src/pages/AssessmentFlow.jsx` - core guided workflow
- `src/pages/Dashboard.jsx` - overview and GAP dashboard integration
- `src/pages/Policies.jsx` - policy upload/list/delete flows
- `src/pages/RiskRegister.jsx`, `src/pages/Tasks.jsx`, `src/pages/Evidence.jsx`
- `src/pages/PrivacyPolicy.jsx`, `src/pages/CookiePolicy.jsx`
- `src/components/CookieConsentPopup.jsx`
- `src/api/client.js` - API adapters
- `src/context/AuthContext.jsx` - auth/session state
- `src/utils/assessmentState.js` - local step state persistence
- `src/lib/brandAssets.js` - bundled logo/favicon references from `frontend/images`

## Branding Assets

Current setup expects assets in:

- `frontend/images/itcindia.png`
- `frontend/images/favicon.ico`

They are imported via Vite module imports (`src/lib/brandAssets.js`) so no manual copy to `public/` is required.

## Route Map (summary)

Public:

- `/login`
- `/signup`
- `/privacy-policy`
- `/cookie-policy`

Protected:

- `/dashboard`
- `/assessment`
- `/policies`
- `/risk-register` (step-guarded)
- `/gap-analysis`
- `/soa` (step-guarded)
- `/tasks`
- `/evidence`
- `/settings`

## Authentication and API Behavior

- Auth token is stored in `localStorage` as `itc_token`.
- Protected API calls include `Authorization: Bearer <token>`.
- If token is missing/expired, UI surfaces explicit message and avoids silent failures.

## User-State Persistence

- Assessment step state is stored in localStorage by step:
  - `personalInfo`, `ismsPolicy`, `gapAssessment`, `riskAssessment`, `soa`
- Rehydration logic restores step status when user revisits previous steps.

## Privacy and Consent UX

- Cookie/privacy consent appears for first-time users.
- Consent stored in localStorage key:
  - `itc_cookie_privacy_consent_v1`

## Build & Deployment Notes

- Production build output goes to `frontend/dist`.
- Ensure `VITE_API_URL` targets backend API origin.
- Keep frontend env restricted to publishable values only (never service-role secrets).

## Troubleshooting

- **Logo missing:** verify `frontend/images/itcindia.png` exists; restart dev server and hard-refresh.
- **Favicon not updating:** clear browser tab cache or use hard refresh.
- **Missing Bearer token:** log out/log in, check `itc_token` in localStorage.
- **API CORS errors:** verify backend `CORS_ALLOWED_ORIGINS`.
# ITC ISMS Frontend

React frontend for ITC ISO 27001 Smart Consultant Platform.

## Setup

```bash
npm install
cp .env.example .env
# Edit .env with your API URLs
npm run dev
```

## Deploy (Vercel)

Set environment variables in Vercel dashboard:
- `VITE_API_URL` → Backend URL
- `VITE_SUPABASE_URL` → Supabase URL
- `VITE_SUPABASE_ANON_KEY` → Supabase anon key

## Build

```bash
npm run build
```

Output in `/dist` folder.