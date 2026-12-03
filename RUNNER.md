# Runner: how to run IDURAR ERP/CRM locally

Three processes: **MongoDB** (Docker, :27017) → **backend** (Express, :8888) → **frontend** (Vite, :3000).
Start them in that order, because each one depends on the one before it.

---

## Daily run (already set up)

```bash
# 1. Start Docker Desktop (the whale icon has to be steady, not animating)
open -a Docker

# 2. Start MongoDB
docker start idurar-mongo

# 3. Backend: terminal tab #1
cd backend
node -v            # must print v20.x (see "Node version" below)
npm run dev        # wait for the "Express running" / Mongo connected log

# 4. Frontend: terminal tab #2
cd frontend
npm run dev
```

Open http://localhost:3000 and log in with `admin@admin.com` / `admin123`.

**Stopping:** press `Ctrl+C` in both terminal tabs, then optionally run `docker stop idurar-mongo`.
Don't leave the backend running in the background. A leftover process on :8888 causes `EADDRINUSE` the next time you start it.

---

## First-time setup (new machine or fresh clone)

### 1. Prerequisites
- **Node 20.** Node 24+ crashes when the backend loads its dependencies (`SlowBuffer` was removed, and `jsonwebtoken` still uses it).
  ```bash
  brew install fnm node@20
  # ~/.zshrc needs:  eval "$(fnm env --use-on-cd)"
  ```
  `backend/.nvmrc` and `frontend/.nvmrc` both pin `20`, so fnm switches to it when you `cd` into either folder.
- **Docker Desktop**, which runs MongoDB.

### 2. Create the MongoDB container (one time only)
```bash
docker run -d --name idurar-mongo -p 27017:27017 -v idurar-mongo-data:/data/db mongo:7
```
Your data lives in the named volume `idurar-mongo-data`, so it is kept when the container is removed.

### 3. Backend config
Create `backend/.env.local`. It is gitignored and its values override the tracked `.env`:
```
DATABASE="mongodb://localhost:27017/idurar-erp-crm"
JWT_SECRET="<any long random string>"
NODE_ENV="development"
PUBLIC_SERVER_FILE="http://localhost:8888/"
OPENSSL_CONF='/dev/null'
```
Leave the tracked `backend/.env` alone so no secret gets committed.

### 4. Install dependencies and seed the database
```bash
cd backend  && npm install && npm run setup   # creates the admin user and default settings
cd ../frontend && npm install
```

Then follow **Daily run** above.

---

## Useful commands

| Command (in `backend/`) | What it does |
|---|---|
| `npm run dev` | Backend with auto-restart (nodemon) |
| `npm run setup` | Seeds the admin user and settings |
| `npm run reset && npm run setup` | Wipes the database and reseeds it from scratch |

| Command (in `frontend/`) | What it does |
|---|---|
| `npm run dev` | Vite dev server on :3000, which proxies API calls to :8888 |
| `npm run build` | Production build into `dist/` |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `failed to connect to the docker API ... docker.sock` | Docker Desktop isn't running | `open -a Docker`, wait for it to start, then try again |
| `node -v` shows 26 inside the project | The shell was opened before the fnm hook was loaded | `exec zsh`. As a fallback, run `PATH="/usr/local/opt/node@20/bin:$PATH" npm run dev` |
| `SlowBuffer is not a constructor` / the backend crashes as soon as it starts | Wrong Node version | Same fix as the previous row |
| `EADDRINUSE :8888` or `:3000` | An old server is still running | `lsof -ti :8888 \| xargs kill` |
| `MongooseServerSelectionError` | The Mongo container is stopped | `docker start idurar-mongo` |
| Login fails with a valid password | The database was never seeded | `cd backend && npm run setup` |
