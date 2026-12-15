# Baklay Butuan

A travel directory, review, and booking platform for Butuan City (ITE 18, CSU CCIS). Clients browse categorized listings of tourist spots, hotels, cafes, and restaurants, save and visit places, book, send inquiries, and write reviews with photos. Establishment accounts manage their own listings, answer inquiries, and handle bookings.

```
frontend/ (Nuxt 4, Vercel) ──HTTPS + JWT──▶ backend/ (NestJS 11, Render) ──Prisma──▶ Supabase PostgreSQL
                                                                  └──────────▶ Supabase Storage (images)
```

| Folder | What it is | Deploys to |
|---|---|---|
| [`backend/`](backend/README.md) | NestJS 11 REST API, Prisma 7, Supabase PostgreSQL and Storage | Render (root directory `backend`) |
| [`frontend/`](frontend/README.md) | Nuxt 4 client-rendered app, Vue 3, Pinia | Vercel (root directory `frontend`) |

- API: https://baklay-butuan-api.onrender.com/api (Swagger docs at `/api/docs`)

## Running locally

1. Backend: follow [`backend/README.md`](backend/README.md), then `npm run start:dev` in `backend/` → `http://localhost:3001/api`.
2. Frontend: in `frontend/`, `npm ci` and `npm run dev` → `http://localhost:3000`. It calls the API at `http://localhost:3001/api` unless `NUXT_PUBLIC_API_BASE` says otherwise.

Each folder is its own npm project with its own tests: `npm test` in both, plus `npm run test:e2e` in `backend/`.
