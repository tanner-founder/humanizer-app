# Humanizer

Paste an AI draft, pick a tone and strength, then get a humanized version. Uses OpenAI (e.g. `gpt-4o-mini`) behind the scenes.

## Run locally

1. **Clone and install**

   ```bash
   cd humanizer-app
   npm install
   ```

2. **Set your OpenAI API key**

   Create a `.env.local` in the project root:

   ```env
   OPENAI_API_KEY=sk-your-key-here
   ```

   Optional: set `OPENAI_MODEL` (default: `gpt-4o-mini`).

3. **Start dev server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Deploy on Vercel (with GitHub)

### 1. Push to GitHub

From the project root (`humanizer-app`):

```bash
git init
git add .
git commit -m "Initial commit: Humanizer app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/humanizer-app.git
git push -u origin main
```

(Replace `YOUR_USERNAME` with your GitHub username; create the repo on GitHub first if needed.)

### 2. Import and deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and sign in (GitHub is easiest).
2. Click **Add New…** → **Project**.
3. **Import** the `humanizer-app` repo (or the repo you pushed to).
4. Leave **Framework Preset** as **Next.js** and **Root Directory** as `.` (or the folder that contains `package.json`).
5. Under **Environment Variables**, add:
   - **Name:** `OPENAI_API_KEY`  
   - **Value:** your OpenAI API key  
   (Optional: `OPENAI_MODEL`, e.g. `gpt-4o-mini`.)
6. Click **Deploy**.

Vercel will build and deploy. Every push to `main` (or your production branch) will trigger a new production deployment; other branches get preview URLs.

### 3. Optional: production domain

In the Vercel project: **Settings → Domains** to add a custom domain or use the default `*.vercel.app` URL.

## Env reference

| Variable         | Required | Default        | Description                    |
|------------------|----------|----------------|--------------------------------|
| `OPENAI_API_KEY`| Yes      | —              | OpenAI API key                 |
| `OPENAI_MODEL`  | No       | `gpt-4o-mini`  | Model used for humanizing      |
