# Notes Postgres

## Setup
1. Put your Supabase/Postgres URLs in BOTH `.env` and `.env.local`
   - DATABASE_URL = pooled, port 6543, ?pgbouncer=true
   - DIRECT_URL = direct, port 5432
2. npm install
3. npx prisma generate
4. npx prisma db push
5. npm run dev

Open http://localhost:3000
