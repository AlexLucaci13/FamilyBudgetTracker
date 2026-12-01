const { Pool } = require("pg");

const  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnathorized: true},
    max: 5,
});

async function createDB(){
    await pool.query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      type        TEXT NOT NULL CHECK (type IN ('income','expense')),
      amount      NUMERIC(12,2) NOT NULL CHECK (amount > 0),
      category    TEXT NOT NULL,
      description TEXT,
      date        DATE NOT NULL DEFAULT CURRENT_DATE,
      receipt     TEXT
    )
  `);
  
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions (date)`);
}

module.exports = { pool, createDB} ;