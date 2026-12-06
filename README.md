# Doctor-Tracker-Backend

## Vercel deployment

Configure these variables in the Vercel project's Production environment, then redeploy:

- `MONGODB_URI`: a MongoDB connection string reachable from Vercel
- `JWT_SECRET`: a random secret with at least 32 characters
- `CLIENT_URL`: the deployed frontend origin
- `NODE_ENV`: `production`
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: both required to create the initial admin automatically

On startup (or the first request to a serverless instance), the API connects to MongoDB and
creates the configured admin only if that email does not already exist. The process logs
`Admin account created.` on creation; it never logs credentials or resets an existing admin's
password. Check `/api/health` after deployment; it should return
`{"status":"ok","database":"connected"}`.

To change an existing admin's password, run `pnpm reset:admin-password` in an environment
configured with the intended database URI and credentials. Do not expose these values in
source control or frontend environment variables.
