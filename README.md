# SKKN Manager

> **Hệ thống quản lý đơn hàng Sáng kiến kinh nghiệm (SKKN)** - Internal order management system built with React + Vite + Netlify Functions + PostgreSQL + Cloudinary.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Tailwind CSS, Recharts, React Router |
| Backend | Netlify Functions (TypeScript, serverless) |
| Database | PostgreSQL (Neon or Supabase) via Prisma ORM |
| Auth | JWT (server-side only) + bcrypt |
| Storage | Cloudinary (images) |
| Data Source | Google Sheets CSV export |

## Architecture

```
React + Vite (dist/)
      ↓
   Netlify
   ↙        ↘
Static     Functions (/.netlify/functions/*)
           ↙          ↘           ↘
      PostgreSQL    Cloudinary  Google Sheets CSV
```

## Quick Start (Local Development)

### 1. Prerequisites

- Node.js 18+
- PostgreSQL database (Neon: https://neon.tech or Supabase: https://supabase.com)
- Cloudinary account (free tier works)
- Google Sheet published as CSV

### 2. Install dependencies

```bash
cd "SKKN Manager"
npm install
```

### 3. Set up environment variables

```bash
copy .env.example .env
# Then edit .env with your actual values
```

### 4. Generate password hashes

```bash
npm run generate-hashes
```

Copy the output JSON into your `USERS_CONFIG` environment variable.

### 5. Set up database

```bash
# Generate Prisma client
npm run prisma:generate

# Push schema to your PostgreSQL database
npm run prisma:push
```

### 6. Run development server

```bash
# Install Netlify CLI globally (one-time)
npm install -g netlify-cli

# Start Netlify Dev (serves both Vite + Functions)
netlify dev
```

The app will be available at `http://localhost:8888`

### 7. Build for production

```bash
npm run build
```

---

## Deploying to Netlify

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-username/skkn-manager.git
git push -u origin main
```

### Step 2: Import to Netlify

1. Go to [app.netlify.com](https://app.netlify.com)
2. Click **"Add new site"** → **"Import an existing project"**
3. Connect your GitHub account and select the repository

### Step 3: Configure Build Settings

| Setting | Value |
|---------|-------|
| Build command | `npm run build` |
| Publish directory | `dist` |
| Functions directory | `netlify/functions` |

### Step 4: Configure Environment Variables

In Netlify Dashboard → **Site settings** → **Environment variables**, add:

```
DATABASE_URL        = postgresql://...
DIRECT_URL          = postgresql://...  (Supabase only, same as DATABASE_URL for Neon)
JWT_SECRET          = your-random-secret-min-32-chars
USERS_CONFIG        = [{"username":"admin","passwordHash":"$2b$...","role":"admin","displayName":"Admin System"},...]
GOOGLE_SHEET_URL    = https://docs.google.com/spreadsheets/d/.../export?format=csv&gid=0
CLOUDINARY_CLOUD_NAME = your-cloud-name
CLOUDINARY_API_KEY    = your-api-key
CLOUDINARY_API_SECRET = your-api-secret
GEMINI_API_KEY      = (optional, for future AI features)
```

> **⚠️ IMPORTANT**: Run `npm run generate-hashes` locally to get the correct `USERS_CONFIG` value.

### Step 5: Deploy

Click **"Deploy site"** and wait for the build to complete.

### Step 6: Run Database Migration

After first deploy, run in Netlify CLI or locally:

```bash
npm run prisma:push
```

### Step 7: Verify Everything Works

- [ ] Visit your Netlify URL and see the login page
- [ ] Login with `admin` / `123456`
- [ ] Check Dashboard loads
- [ ] Test Google Sheet sync (Đồng bộ → Đồng bộ ngay)
- [ ] Test image upload on an order
- [ ] Verify staff login with `minh` / `123456`
- [ ] Verify staff cannot access /users or /sync

---

## Project Structure

```
SKKN Manager/
├── src/                    # React frontend
│   ├── components/
│   │   ├── ui/             # Reusable UI components
│   │   └── layout/         # Sidebar, AppLayout
│   ├── hooks/              # useAuth, useToast
│   ├── pages/              # All page components
│   ├── services/api.ts     # API layer (axios)
│   ├── lib/utils.ts        # Utility functions
│   ├── types/index.ts      # TypeScript types
│   └── App.tsx             # Router + providers
│
├── netlify/functions/      # Backend (Netlify Functions)
│   ├── _shared/            # Shared: db, auth, response
│   ├── services/           # cloudinary, google-sheet, gemini
│   ├── auth-login.ts
│   ├── auth-me.ts
│   ├── orders.ts
│   ├── order-detail.ts
│   ├── order-update.ts
│   ├── order-history.ts
│   ├── order-images.ts
│   ├── sync-sheet.ts
│   ├── dashboard.ts
│   └── users.ts
│
├── prisma/schema.prisma    # Database schema
├── scripts/                # Helper scripts
├── netlify.toml            # Netlify configuration
└── .env.example            # Environment variables template
```

---

## User Accounts

| Username | Password | Role | Display Name |
|----------|----------|------|--------------|
| admin | 123456 | Admin | Admin System |
| minh | 123456 | Staff | Minh |
| hieu | 123456 | Staff | Hiếu |

> **⚠️ Change default passwords in production!**

---

## Google Sheet Format

Your Google Sheet should have columns in this order:
| Column A | Column B | Column C |
|----------|----------|----------|
| Mã đơn | Deadline | Link Drive |
| g01 | 10/08/2026 | https://drive.google.com/... |

To publish as CSV:
1. Open Google Sheet
2. **File** → **Share** → **Publish to web**
3. Select **Comma-separated values (.csv)**
4. Click **Publish** and copy the URL
5. Add to `GOOGLE_SHEET_URL` in Netlify environment variables

---

## API Endpoints

All endpoints are at `/.netlify/functions/{name}` (or `/api/{name}` via redirect):

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth-login` | None | Login, returns JWT |
| GET | `/auth-me` | JWT | Verify session |
| GET | `/orders` | JWT | List orders (filter/sort/page) |
| GET | `/order-detail?code=g01` | JWT | Order detail with images & history |
| PATCH | `/order-update` | JWT | Update status/staff/note |
| GET | `/order-history?code=g01` | JWT | Order history |
| POST | `/order-images` | JWT | Upload images to Cloudinary |
| DELETE | `/order-images?id=1` | JWT+Admin | Delete image |
| GET | `/sync-sheet` | JWT | Sync logs |
| POST | `/sync-sheet` | JWT+Admin | Trigger sync |
| GET | `/dashboard` | JWT | Dashboard stats |
| GET | `/users` | JWT | Staff list |

---

## Future Gemini AI Integration

The `netlify/functions/services/gemini.ts` service is already set up. To use it:

1. Set `GEMINI_API_KEY` in Netlify environment variables
2. Call `generateText({ prompt: '...' })` from any Netlify Function
3. The API key never reaches the frontend

---

## Troubleshooting

### "Cannot find module @prisma/client"
Run `npm run prisma:generate` and redeploy.

### Netlify Function returns HTML instead of JSON
Check `netlify.toml` redirect rules - the `/api/*` redirect must come **before** the `/*` catch-all.

### CORS errors
All functions include `Access-Control-Allow-Origin: *` headers and handle OPTIONS preflight.

### Google Sheet sync fails
- Check that `GOOGLE_SHEET_URL` is the CSV export URL (not the edit URL)
- Ensure the sheet is published publicly (File → Share → Publish to web)

### Images not uploading
- Verify all three Cloudinary env vars are set correctly
- Check Netlify Function logs in the Netlify Dashboard
