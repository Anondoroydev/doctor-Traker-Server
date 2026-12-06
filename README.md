# Doctor-Tracker-Backend

## Vercel deployment

Configure these variables in the Vercel project's Production environment, then redeploy:

- `MONGODB_URI`: a MongoDB connection string reachable from Vercel
- `JWT_SECRET`: a random secret with at least 32 characters
- `CLIENT_URL`: the deployed frontend origin
- `NODE_ENV`: `production`
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: required only when creating or resetting the admin

The API connects to MongoDB on the first request in each serverless instance. Check
`/api/health` after deployment; it should return `{"status":"ok","database":"connected"}`.

Admin creation is intentionally not part of deployment or server startup. To create it,
run `pnpm seed:admin` once in an environment configured with the intended database URI,
`ADMIN_EMAIL`, and `ADMIN_PASSWORD`. Run `pnpm reset:admin-password` only when a reset is
needed. Do not expose these values in source control or frontend environment variables.
