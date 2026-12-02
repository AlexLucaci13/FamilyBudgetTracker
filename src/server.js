//modules load:
require("dotenv").config();

const express = require("express");
const path = require("path");
const multer = require("multer");
const { pool, createDB } = require("./db");
const { createBlob, uploadReceipt, downloadReceipt, deleteReceipt, verifyBlob } = require("./blob");

//creating a server and assign a port
const app = express();
const PORT = process.env.PORT || 3000;

//upload function
const upload = multer({
  storage: multer.memoryStorage()
});

//function to take in consideration all the errors
const wrap = (fn) =>(req, res, next) => fn(req, res, next).catch(next);

const allowedUsers = (process.env.ALLOWED_USERS || "").toLowerCase().split(',').map((e) => e.trim()).filter(Boolean);
app.use((req, res, next) => {
  const email = (req.get("x-ms-client-principal-name") || "").toLowerCase();
  if (allowedUsers.includes(email)) return next();
  res.status(403).send(`You don't have access to this app.<a href="/.auth/logout">LogOut</a>`);
});


//let the read date from browser in json format
app.use(express.json());
//send all the data from public to browser
app.use(express.static(path.join(__dirname, '..', 'public')));

//check status of the app
app.get('/api/health', wrap(async (req, res)=>
{
  await pool.query("SELECT 1");
  await verifyBlob();
  res.json({status: "ok"});
}
));

//getting transactions list
app.get('/api/transactions', wrap(async (req, res) => {
  const month = req.query.month || null;

  const { rows } = await pool.query(
    `SELECT id, type, amount, category, description, date, receipt
     FROM transactions
     WHERE ($1::text IS NULL OR TO_CHAR(date, 'YYYY-MM') = $1)
     ORDER BY date DESC`,
    [month]
  );

  res.json(rows);
}));


app.post("/api/transactions", upload.single("receipt"), wrap(async (req, res) => {
  const { type, amount, category, description, date } = req.body;
  const receiptName = req.file ? await uploadReceipt(req.file) : null;

  const { rows } = await pool.query(
    `INSERT INTO transactions (type, amount, category, description, date, receipt)
     VALUES ($1, $2, $3, $4, COALESCE($5::date, CURRENT_DATE), $6)
     RETURNING id`,
    [type, amount, category, description || null, date || null, receiptName]
  );
  res.status(201).json({ id: rows[0].id });
}));

app.get("/api/transactions/:id/receipt", wrap(async (req, res) => {
  const { rows } = await pool.query("SELECT receipt FROM transactions WHERE id = $1", [req.params.id]);
  if (!rows[0]?.receipt) return res.status(404).send("Receipt not found");

  const receipt = await downloadReceipt(rows[0].receipt);
  res.type(receipt.contentType || "application/octet-stream");
  receipt.stream.pipe(res);
}));

app.delete("/api/transactions/:id", wrap(async (req, res) => {
  const { rows } = await pool.query(
    "DELETE FROM transactions WHERE id = $1 RETURNING receipt",
    [req.params.id]
  );
  if (rows[0]?.receipt) await deleteReceipt(rows[0].receipt);
  res.status(204).end();
}));

app.get("/api/summary", wrap(async (req, res) => {
  const { rows } = await pool.query(`
    SELECT COALESCE(SUM(amount) FILTER (WHERE type = 'income'), 0)  AS income,
           COALESCE(SUM(amount) FILTER (WHERE type = 'expense'), 0) AS expense
    FROM transactions
    WHERE date_trunc('month', date) = date_trunc('month', CURRENT_DATE)
  `);
  const { income, expense } = rows[0];
  res.json({ income, expense, balance: (income - expense).toFixed(2) });
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

async function start() {
  await createDB();
  await createBlob();
  app.listen(PORT, () => console.log(`Server pornit pe http://localhost:${PORT}`));
}

start();
