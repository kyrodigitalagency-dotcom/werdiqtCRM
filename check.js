const { Pool } = require('pg');
require('dotenv').config({ path: '.env.local' });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
pool.query('SELECT title, "articleId" FROM "SuggestedMarket" ORDER BY "createdAt" DESC LIMIT 10')
  .then(res => console.log(res.rows))
  .catch(console.error)
  .finally(() => pool.end());
