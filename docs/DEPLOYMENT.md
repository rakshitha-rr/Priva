# Deployment Guide

This document describes steps to deploy the PrivaKYC demo:

Overview:
- Frontend: Vercel (recommended)
- Backend: Render (recommended) — or any Docker-compatible host
- Database: MongoDB Atlas (recommended)

Required repository secrets (GitHub):
- `VERCEL_TOKEN` (for automatic frontend deploy via Actions)
- `RENDER_API_KEY` (optional; Render GitHub integration is recommended instead)
- `MONGO_URI` (if not using Render-managed DB)
- `ELEVENLABS_API_KEY` (optional; for voice STT in production)

Quick steps:

1. Prepare MongoDB Atlas
   - Create a free cluster and a database user.
   - Create a connection string and set it as `MONGO_URI` in Render (or GitHub secret for local testing).

   Detailed steps to provision MongoDB Atlas (quick):
   - Sign in to https://cloud.mongodb.com and create a new project.
   - Create a new free cluster (Shared tier).
   - Create a database user (username/password) with readWrite role for the cluster.
   - In Network Access, add your IP or allow access from anywhere (0.0.0.0/0) temporarily for testing.
   - Copy the connection string, replace `<password>` with the DB user's password and set `MONGO_URI` in Render's environment variables.
   - Example URI: `mongodb+srv://privakyc_user:<password>@cluster0.abcd.mongodb.net/privakyc?retryWrites=true&w=majority`

2. Backend on Render
   - Create a new Web Service on Render and connect your GitHub repo (main branch).
   - Set build command: `npm ci && npm run build` (if you add a build step) or leave blank.
   - Set start command: `node src/app.js` (or `npm start`).
   - Set environment variables from `backend/.env.example` in Render's dashboard.
   - If you prefer Docker, configure Render to build from `backend/Dockerfile`.
   Quick Render steps:
   - In Render, click New → Web Service → Connect to GitHub and select the repository.
   - Choose `backend` as the root (if you want to deploy only the backend folder) or deploy monorepo as appropriate.
   - Set `MONGO_URI` in the Environment → Environment Variables section using the Atlas connection string.
   - Set other secrets: `ELEVENLABS_API_KEY`, `SMTP_USER`, `SMTP_PASS`, etc.
   - Optionally add `RENDER_SERVICE_ID` and `RENDER_API_KEY` as GitHub repo secrets to allow CI to trigger deploys.

3. Triggering deploys from GitHub Actions
   - The workflow `.github/workflows/deploy.yml` will call the Render API to trigger a deploy if `RENDER_API_KEY` and `RENDER_SERVICE_ID` are set as GitHub secrets.
   - Alternatively, use Render's GitHub integration which will auto-deploy on push to the selected branch.

3. Frontend on Vercel
   - Import the `frontend` folder as a new project in Vercel.
   - Set the build command: `npm run build` and output directory: `dist` (Vite default).
   - Set environment variable `VITE_API_BASE` or use `process.env` as needed to point to the backend URL.

4. CI/CD
   - The workflow `.github/workflows/deploy.yml` builds the frontend and backend. It uses `VERCEL_TOKEN` to publish the frontend.
   - For Render, use the GitHub integration (recommended) or supply `RENDER_API_KEY` and adapt the deploy step to call the Render API.

5. Post-deploy checks
   - Open the backend health endpoint `/api` and the demo UI `/demo` on the backend URL.
   - Run the E2E smoke script (not included) to exercise register / lookup / revoke / OTP / liveness flows.

Notes:
- Keep secrets out of the repository. Use Render's environment settings and Vercel's environment settings.
- If you want, I can provision the Render service definitions (`render.yaml`) and a polished GitHub Actions deploy step that calls the Render API — tell me and I’ll add them.
