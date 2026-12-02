const $ = (id) => document.getElementById(id);
const fmt = (n) =>
  Number(n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' RON';
const today = () => new Date().toLocaleDateString('en-CA');

function addCell(tr, text) {
  const td = document.createElement('td');
  td.textContent = text; 
  tr.appendChild(td);
}


async function loadSummary() {
  const res = await fetch('/api/summary');
  if (!res.ok) throw new Error('Could not load summary');
  const summary = await res.json(); 

  $('earnings').textContent = fmt(summary.income);
  $('spendings').textContent = fmt(summary.expense);
  $('balance').textContent = fmt(summary.balance);
}



async function loadTransactions() {
  const res = await fetch('/api/transactions');
  if (!res.ok) throw new Error('Could not load transactions');
  const transactions = await res.json(); 

  showTable(transactions);
  showCategories(transactions);
}

function showTable(transactions) {
  const tbody = $('rows');
  tbody.innerHTML = ''; 

  for (const t of transactions) {
    const tr = document.createElement('tr');

    addCell(tr, new Date(t.date).toLocaleDateString('ro-RO'));
    addCell(tr, t.category);
    addCell(tr, t.description || '');
    addCell(tr, (t.type === 'income' ? '+' : '-') + fmt(t.amount));

    const receiptCell = document.createElement('td');
    if (t.receipt) {
      const link = document.createElement('a');
      link.href = `/api/transactions/${t.id}/receipt`;
      link.target = '_blank';
      link.textContent = 'View';
      receiptCell.appendChild(link);
    }
    tr.appendChild(receiptCell);

    const deleteCell = document.createElement('td');
    const button = document.createElement('button');
    button.textContent = 'Delete';
    button.onclick = () => deleteTransaction(t.id);
    deleteCell.appendChild(button);
    tr.appendChild(deleteCell);

    tbody.appendChild(tr);
  }
}

function showCategories(transactions) {

  const totals = {};
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    totals[t.category] = (totals[t.category] || 0) + Number(t.amount);
  }

  const box = $('categories');
  box.innerHTML = '';

  const names = Object.keys(totals);
  if (names.length === 0) {
    box.textContent = 'No expenses yet.';
    return;
  }

  for (const name of names) {
    const p = document.createElement('p');
    p.textContent = `${name}: ${fmt(totals[name])}`;
    box.appendChild(p);
  }
}

async function loadUser() {
  try {
    const response = await fetch("/.auth/me");
    if (!response.ok) return;             
    const [cont] = await response.json();
    if (!cont) return;
    $('userName').textContent = cont.user_id;
    $('user').hidden = false;
  } catch {
  }
}

async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  await fetch(`/api/transactions/${id}`, { method: 'DELETE' });
  refresh();
}


$('form').addEventListener('submit', async (e) => {
  e.preventDefault(); // stop the browser from reloading the page
  $('msg').textContent = '';

  const form = e.target;
  // FormData packs every field of the form, including the file
  const res = await fetch('/api/transactions', { method: 'POST', body: new FormData(form) });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    $('msg').textContent = err.error || 'Could not save';
    return;
  }

  form.reset();
  form.elements.date.value = today();
  refresh();
  loadUser();
});


function refresh() {
  loadSummary();
  loadTransactions();
}

$('form').elements.date.value = today();
refresh();