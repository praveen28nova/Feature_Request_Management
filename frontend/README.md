# FeaturePulse — Feature Request Management Frontend

Production React + Vite frontend for the existing **Feature Request Management System (FSD-14)** Spring Boot backend (`backend/`), built following the `stage-09-react` React + Vite + React Router + Axios architecture.

## Tech Stack

- **React 19** (`react`, `react-dom`)
- **Vite 6** (`@vitejs/plugin-react`)
- **React Router 7** (`react-router-dom`)
- **Axios** (`axios`) with centralized request/response interceptors
- **Testing & Linting**: Vitest, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), ESLint (`eslint-plugin-react-hooks`)

## Folder Structure

```text
frontend/
├── .env.example
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── public/
│   └── _redirects          # Render / Netlify SPA fallback
├── vercel.json             # Vercel SPA fallback
├── vite.config.js          # Dev proxy (/api -> VITE_DEV_PROXY_TARGET) & Vitest config
└── src/
    ├── App.jsx             # Route table & role guards
    ├── main.jsx            # Root providers (ErrorBoundary, Router, Toast, Auth)
    ├── styles.css          # Responsive design system & status/visibility tokens
    ├── api/
    │   ├── client.js       # Axios instance, Bearer token attachment, ApiError normalization
    │   └── endpoints.js    # Centralized API modules (authApi, featureRequestsApi, usersApi)
    ├── auth/
    │   ├── AuthContext.jsx # JWT persistence, session bootstrap (/auth/me), expiry handling
    │   └── RequireAuth.jsx # Authenticated & role-restricted route guard
    ├── components/
    │   ├── Badges.jsx      # StatusBadge, VisibilityBadge, RoleBadge, ActiveBadge
    │   ├── Breadcrumbs.jsx # Route-aware breadcrumb navigation
    │   ├── ErrorBoundary.jsx
    │   ├── ErrorState.jsx
    │   ├── Field.jsx       # Form field wrapper with inline error & character counter
    │   ├── Layout.jsx      # Responsive sidebar drawer, topbar, profile menu
    │   ├── Modal.jsx       # Accessible confirmation & action dialog
    │   ├── Pagination.jsx  # Spring Data Page navigation & page-size selector
    │   ├── Spinner.jsx
    │   └── Toast.jsx
    ├── hooks/
    │   ├── useApi.js       # AbortController-backed async loader
    │   └── useUrlFilters.js# URL query-param filter & pagination state
    ├── pages/
    │   ├── DashboardPage.jsx
    │   ├── LoginPage.jsx
    │   ├── NotFoundPage.jsx
    │   ├── ProfilePage.jsx
    │   ├── PublicBoardPage.jsx
    │   ├── RegisterPage.jsx
    │   ├── RequestDetailPage.jsx
    │   ├── RequestFormPage.jsx
    │   ├── RequestListPage.jsx
    │   ├── UnauthorizedPage.jsx
    │   └── admin/
    │       └── UsersPage.jsx
    ├── test/
    │   ├── setup.js
    │   ├── client.test.js
    │   ├── formsAndAuth.test.jsx
    │   ├── pagesWorkflow.test.jsx
    │   ├── permissions.test.js
    │   └── storage.test.js
    └── utils/
        ├── format.js       # Status/visibility enums & date formatting
        ├── permissions.js  # UI visibility helpers mirroring FeatureRequestService
        └── storage.js      # JWT & expiration timestamp persistence
```

## Environment Variables

Copy `.env.example` to `.env` if needed:

| Variable | Default | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base URL for Axios requests. Use `/api` in local dev (proxied by Vite) or `https://<backend-host>/api` in separate-origin production deployments. |
| `VITE_DEV_PROXY_TARGET` | `http://localhost:8080` | Target Spring Boot server for the Vite dev server `/api` proxy. |

## Local Development Commands

Run from `frontend/`:

```bash
npm install        # Install dependencies
npm run dev        # Start Vite dev server at http://localhost:5173
npm run lint       # Run ESLint across src/
npm test           # Run Vitest unit & component tests
npm run build      # Create production bundle in dist/
npm run preview    # Preview production build locally
```

## Connecting to the Backend

1. Start MongoDB (e.g. `cd backend && docker compose up -d` or configure `MONGODB_URI` for MongoDB Atlas).
2. Start the Spring Boot backend (`cd backend && ./mvnw spring-boot:run`) on port `8080`.
3. Ensure `CORS_ALLOWED_ORIGINS` on the backend includes `http://localhost:5173` (default in `backend/src/main/resources/application.properties`) or your deployed frontend URL.
4. Start the frontend (`cd frontend && npm run dev`) and open `http://localhost:5173`.

## Production Deployment (Render Static Site)

1. Deploy `backend/` as a Docker Web Service on Render (using `MONGODB_URI`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS=https://<your-frontend>.onrender.com`, and optional `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD`).
2. Create a **Static Site** on Render:
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Publish Directory**: `dist`
   - **Environment Variable**: `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`
3. SPA fallback routing is already configured via `public/_redirects` (`/* /index.html 200`) and `vercel.json`.

## Known Backend Scope & Limitations

- **Stateless JWT Auth**: The backend issues Bearer JWTs without a refresh-token or server-side logout endpoint; signing out clears client-side token storage, and expired or deactivated accounts are rejected by the backend (`401`).
- **Filtering & Sorting**: `GET /api/feature-requests` supports `status`, `visibility` (ADMIN only), `page`, and `size` (sorted `createdAt DESC`); there is no backend text-search or custom-sort parameter.
- **Public Board Detail Access**: `GET /api/feature-requests/{id}` is restricted by the backend to the creator or `ADMIN`, so non-owned public requests viewed on `/public-board` open in a modal populated from `GET /api/feature-requests/public`.
- **Profile Management**: `GET /api/auth/me` is read-only; no password-change or profile-update endpoint exists in the backend.
