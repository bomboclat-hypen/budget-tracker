const express = require('express');
const cors    = require('cors');

const transactionsRouter = require('./routes/transactions');
const limitsRouter       = require('./routes/limits');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/transactions', transactionsRouter);
app.use('/limits',       limitsRouter);

app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`Budget Tracker API running on port ${PORT}`));
