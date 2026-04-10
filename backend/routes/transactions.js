const express = require('express');
const router = express.Router();
const db = require('../models/db');

router.get('/', (req, res) => {
  const { month, year } = req.query;
  let query = 'SELECT * FROM transactions';
  const params = [];

  if (month && year) {
    query += ` WHERE strftime('%Y', date) = ? AND strftime('%m', date) = ?`;
    params.push(String(year), String(month).padStart(2, '0'));
  } else if (year) {
    query += ` WHERE strftime('%Y', date) = ?`;
    params.push(String(year));
  }

  query += ' ORDER BY date DESC, created_at DESC';
  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

router.post('/', (req, res) => {
  const { type, amount, category, description, date } = req.body;

  if (!type || !amount || !description) {
    return res.status(400).json({ error: 'Campi obbligatori: type, amount, description' });
  }
  if (!['expense', 'income'].includes(type)) {
    return res.status(400).json({ error: 'type deve essere "expense" o "income"' });
  }
  if (type === 'expense' && !['necessita', 'discrezionale', 'investimenti'].includes(category)) {
    return res.status(400).json({ error: 'Categoria non valida per una spesa' });
  }

  const stmt = db.prepare(
    `INSERT INTO transactions (type, amount, category, description, date)
     VALUES (?, ?, ?, ?, ?)`
  );
  const result = stmt.run(
    type,
    parseFloat(amount),
    type === 'income' ? null : category,
    description,
    date || new Date().toISOString().split('T')[0]
  );

  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(row);
});

router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Transazione non trovata' });
  res.json({ success: true });
});

router.get('/summary', (req, res) => {
  const { month, year } = req.query;
  const y = year  || new Date().getFullYear();
  const m = month || String(new Date().getMonth() + 1).padStart(2, '0');

  const pad = String(m).padStart(2, '0');

  const rows = db.prepare(`
    SELECT type, category, SUM(amount) as total
    FROM transactions
    WHERE strftime('%Y', date) = ? AND strftime('%m', date) = ?
    GROUP BY type, category
  `).all(String(y), pad);

  const summary = { income: 0, necessita: 0, discrezionale: 0, investimenti: 0, total_expenses: 0 };
  for (const r of rows) {
    if (r.type === 'income') summary.income += r.total;
    else if (r.category) {
      summary[r.category] = (summary[r.category] || 0) + r.total;
      summary.total_expenses += r.total;
    }
  }
  summary.balance = summary.income - summary.total_expenses;
  res.json(summary);
});

module.exports = router;
