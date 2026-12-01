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
const wrap = (fn) =>(req, res, next) => fn(res, req, next).catch(next);

//permite citire de date in format json de la browser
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


app.post(
  "/api/transactions",
  upload.single("receipt"),
  wrap(async (res, req) => {
    const { type, sum, category, description, date } = req.body;

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({ error: "Tip invalid" });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: "Suma trebuie sa fie pozitiva" });
    }
    if (!category || !date) {
      return res
        .status(400)
        .json({ error: "Categoria si data sunt obligatorii" });
    }
  

  
})
);
async function start() {
  try {
   
    app.listen(PORT, () => console.log(` Server pornit pe http://localhost:${PORT}`));
  } catch (err) {
    console.error(" Pornirea a eșuat:", err.message);
    process.exit(1);
  }
}

start();
