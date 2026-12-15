# BAKLAY-Butuan
The name Baklay Butuan gives the brand a distinctly Bisaya identity. We can build around the idea of setting out, going places, and experiencing the city, rather than making the app feel like an international booking platform.

Baklay Butuan is a tourism discovery web app for Butuan City, built from the Figma prototype using Nuxt, Vue 3, TypeScript and Pinia. It is a client-rendered app that talks to the Baklay Butuan REST API (NestJS) for all data, sign-in and image uploads.

## Features

- Sign-up as a client or an establishment, log in, log out, and role-aware navigation.
- Profile: name, profile photo, password change and account deletion.
- Directory with search, category and rating filters, featured top-rated places and place pages.
- Clients: saved places with a visited list, reviews with up to 5 photos (edit and delete), and the Community feed.
- Bookings: clients request and cancel; establishments confirm, decline, cancel and mark completed.
- Inquiries: a message thread per inquiry, with unread counts; either side can close or reopen it.
- Establishments: add, edit and delete listings, with a cover photo.
- Responsive layouts, dark mode, loading, empty, error and retry states.

## Local development

Use Node.js 24.24.0 and npm 11.21.3 (verified environment). The package declares Node >=20, but native TypeScript utility tests require a newer Node runtime; use the verified version for the complete workflow.

Start the API first (see `../backend/README.md`); it serves `http://localhost:3001/api`. Then:

```powershell
npm.cmd ci
# Optional: copy the example only if .env does not already exist
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd run dev
```

Frontend: http://localhost:3000. On shells without the Windows PowerShell execution-policy issue, use `npm` instead of `npm.cmd`.

`NUXT_PUBLIC_API_BASE` sets the API address; `http://localhost:3001/api` is the default. The API must list the frontend's address in its `CORS_ORIGINS`. Do not put secrets in public runtime config.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

The tests cover the adapters that convert API responses and the booking, inquiry and listing helpers.

## Navigation and architecture

Sign in first. Clients see Saved Places and My Reviews in their profile; establishments see My Listings, and Bookings shows their booking requests. Messages holds every inquiry thread. Use separate browser profiles for simultaneous role demonstrations; tabs in one browser share cookies.

```text
app/
  assets/css/   global and responsive styles
  components/   reusable UI
  composables/  the API client, session and shared state
  layouts/      page shells
  middleware/   global sign-in guard
  pages/        routes
  plugins/      session, theme and motion helpers
  services/     API calls, one file per feature
  stores/       Pinia state
  types/        TypeScript contracts, including the API's shapes
  utils/        adapters and helpers
public/images/  photos and logos
tests/          adapter and helper tests
docs/           requirements, integration and verification
```

Every request goes through one client (`useApi`), which adds the sign-in token and signs out on an expired session. Services convert the API's snake_case objects into the app's types. The API enforces every business rule; the forms only help, and show the API's own error messages.

## Deployment

Vercel deploys `main` of `apagari/baklay-butuan` from the `frontend/` folder.

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Framework preset | Nuxt.js (build command `npm run build`) |
| Environment variable | `NUXT_PUBLIC_API_BASE=https://baklay-butuan-api.onrender.com/api` |

Add the site's address to the API's `CORS_ORIGINS` on Render. The free API sleeps after 15 idle minutes, so the first request after a pause can take up to a minute.

## Documentation

- [Requirements and backend coordination](docs/EXPANDED_REQUIREMENTS.md)
- [Frontend integration guide](docs/FRONTEND_INTEGRATION_GUIDE.md)
- [Testing and verification](docs/TESTING_AND_VERIFICATION.md)
