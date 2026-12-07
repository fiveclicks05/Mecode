# MeCode
npm install && npm start  →  http://localhost:3000
Node 18+. SQLite (mecode.db) stores users, drafts, and published copies; uploads go to ./uploads.
Production: serve behind HTTPS, add `Secure` to the session cookie in server.js, and put a rate limiter on /api/login.
