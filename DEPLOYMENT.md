# CollegeMax — Production Deployment Guide

This guide covers step-by-step instructions to deploy **CollegeMax** to the cloud so real students and faculty can access it.

---

## 📋 Pre-Deployment Checklist

1. **Database**: A hosted PostgreSQL database (e.g., [Supabase](https://supabase.com), [Neon](https://neon.tech), or [Render PostgreSQL](https://render.com)).
2. **Backend Runtime**: A Node.js host that supports persistent WebSockets (e.g., [Render](https://render.com), [Railway](https://railway.app), [Fly.io](https://fly.io), or a VPS like DigitalOcean/AWS).
3. **Environment Variables**:
   - `DATABASE_URL`: Connection string to PostgreSQL
   - `JWT_SECRET`: Random 32+ character secret string
   - `NODE_ENV`: `production`
   - `PORT`: (Provided automatically by hosts like Render/Railway, defaults to `5000`)
   - `FRONTEND_URL`: URL of your frontend (if deployed separately)
   - `GEMINI_API_KEY`: (Optional) Your Google Gemini API Key for AI Campus Assistant

---

## 🌟 Method 1: The Recommended Free Cloud Setup (Render + Supabase)

### Step 1: Create Free PostgreSQL Database on Supabase

1. Go to [supabase.com](https://supabase.com) and create a free account.
2. Click **New Project**, name it `collegemax`, and set a strong database password.
3. Go to **Project Settings** -> **Database**.
4. Under **Connection String**, choose **URI** (Session Mode or Transaction Mode) and copy the URL:
   ```text
   postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
   ```

### Step 2: Switch Prisma to PostgreSQL

In `backend/prisma/schema.prisma`, update the datasource provider:

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

Push schema to your new Supabase database:
```bash
cd backend
npx prisma db push
npm run seed  # Optional: populates MBU initial college & test accounts
```

---

### Step 3: Deploy Backend on Render (Free Tier with WebSockets)

1. Push your code to GitHub.
2. Go to [render.com](https://render.com) and sign in with GitHub.
3. Click **New +** -> **Web Service**.
4. Connect your GitHub repository.
5. Configure the service:
   - **Name**: `collegemax-api`
   - **Root Directory**: `backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npx prisma generate && npm run build`
   - **Start Command**: `npm start`
   - **Plan**: Free
6. Under **Environment Variables**, add:
   - `DATABASE_URL` = *(Your Supabase connection string from Step 1)*
   - `JWT_SECRET` = *(A secure random string, e.g. `mbu_collegemax_prod_secret_2026`)*
   - `NODE_ENV` = `production`
   - `GEMINI_API_KEY` = *(Optional: your Gemini API key)*
7. Click **Create Web Service**. Render will build and launch your backend at:
   `https://collegemax-api.onrender.com`

---

### Step 4: Deploy Frontend on Vercel (Free Tier)

1. Go to [vercel.com](https://vercel.com) and sign in.
2. Click **Add New Project** and import your GitHub repository.
3. Configure the project:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. In `frontend/vite.config.ts`, or via environment variables, point `/api` and `/socket.io` to your deployed backend URL.
5. Click **Deploy**. Vercel will give you a live production URL:
   `https://collegemax.vercel.app`
6. Back on Render, add `FRONTEND_URL = https://collegemax.vercel.app` to the backend environment variables.

---

## 🐳 Method 2: All-in-One Docker Deployment (Render, Railway, or VPS)

If you want **both frontend and backend served on a single domain** with **0 CORS issues**:

We have included a production multi-stage `Dockerfile` and `docker-compose.yml` in the project root.

### Deploying with Docker Compose on any VPS (DigitalOcean / AWS EC2 / Hetzner):

1. SSH into your VPS:
   ```bash
   ssh root@your_server_ip
   ```
2. Clone your repository:
   ```bash
   git clone https://github.com/yourusername/CollegeMax_Project.git
   cd CollegeMax_Project
   ```
3. Run with Docker Compose:
   ```bash
   docker compose up -d --build
   ```
4. Run the seed script inside the container (optional):
   ```bash
   docker compose exec app npm run seed
   ```
5. Your application is now live on `http://your_server_ip:5000`!

---

## 🔒 Production Security Checklist

- [x] Passwords are encrypted using salted bcrypt hashes.
- [x] JWT tokens protect all sensitive API routes.
- [x] Frontend never has access to database credentials or AI secret keys.
- [x] WebRTC media devices explicitly ask browser permissions before activation.
- [x] File uploads restrict file size (< 5MB) and mime-types (JPEG, PNG, WEBP).
