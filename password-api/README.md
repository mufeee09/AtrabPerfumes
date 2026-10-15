# Atrab password API (Vercel, free)

One endpoint: `POST /api/set-admin-password`. An active **SuperAdmin** can set a new
password for another admin, while Firebase stays on the free Spark plan.

## Deploy (one time)
1. Firebase Console → ⚙️ Project settings → **Service accounts** → **Generate new private key**.
   Keep the downloaded JSON private. Never put it in the website code or git.
2. In this folder:
   ```bash
   npx vercel login
   npx vercel link        # create a new project, e.g. "atrab-password-api"
   npx vercel env add FIREBASE_SERVICE_ACCOUNT production   # paste the WHOLE JSON file contents
   npx vercel env add ALLOWED_ORIGINS production            # e.g. https://atrabaromatics-c8fc6.web.app,https://atrabaromatics-c8fc6.firebaseapp.com,http://localhost:5173
   npx vercel --prod
   ```
3. Copy the production URL and add it to the website's `.env`:
   ```
   VITE_PASSWORD_API_URL=https://<your-project>.vercel.app/api/set-admin-password
   ```
   Then rebuild and redeploy the website.

## Security
- It checks the caller's Firebase ID token, and that `admins/{caller}` is active with role `SuperAdmin`.
- The target must be in `admins`, and nobody can change their own password through it.
- Only origins listed in `ALLOWED_ORIGINS` can call it from a browser.
- Every change is logged to the `admin_audit` collection, which only the Admin SDK can read.
