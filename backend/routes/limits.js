const express = require('express');
const router = express.Router();
const db = require('../models/db');

const VALID_SCOPES = ['total', 'necessita', 'discrezionale', 'investimenti'];

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM limits').all();
  const result = {};
  for (const r of rows) result[r.scope] = r.amount;
  res.json(result);
});

router.post('/', (req, res) => {
  const { scope, amount } = req.body;
  if (!VALID_SCOPES.includes(scope)) {
    return res.status(400).json({ error: 'Scope non valido' });
  }
  if (!amount || parseFloat(amount) <= 0) {
    return res.status(400).json({ error: 'Amount deve essere un numero positivo' });
  }

  db.prepare(`
    INSERT INTO limits (scope, amount, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(scope) DO UPDATE SET amount = excluded.amount, updated_at = excluded.updated_at
  `).run(scope, parseFloat(amount));

  res.json({ scope, amount: parseFloat(amount) });
});

router.delete('/:scope', (req, res) => {
  const result = db.prepare('DELETE FROM limits WHERE scope = ?').run(req.params.scope);
  if (result.changes === 0) return res.status(404).json({ error: 'Limite non trovato' });
  res.json({ success: true });
});

module.exports = router;
