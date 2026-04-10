# Budget Tracker

Dashboard personale per il tracciamento di spese ed entrate, accessibile via browser su rete VPN.

## Stack

- **Backend**: Node.js + Express
- **Database**: SQLite (file locale in `./data/`)
- **Frontend**: HTML/CSS/JS vanilla (nessun framework)
- **Reverse proxy**: Nginx
- **Container**: Docker + Docker Compose

## Struttura del progetto

```
budget-tracker/
├── backend/
│   ├── routes/
│   │   ├── transactions.js
│   │   └── limits.js
│   ├── models/
│   │   └── db.js
│   ├── middleware/
│   │   └── auth.js
│   ├── server.js
│   └── package.json
├── frontend/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── index.html
├── nginx/
│   └── nginx.conf
├── data/              ← volume Docker, ignorato da git
├── docker-compose.yml
├── .env.example
└── .gitignore
```

## Avvio rapido

### 1. Clona il repository sul server

```bash
git clone <repo-url> budget-tracker
cd budget-tracker
```

### 2. Crea il file `.env`

```bash
cp .env.example .env
# Modifica JWT_SECRET con una stringa casuale lunga
nano .env
```

### 3. Avvia i container

```bash
docker compose up -d
```

La dashboard sarà raggiungibile su `http://10.0.0.1` (porta 80).

## Aggiornamenti

```bash
git pull
docker compose up -d --build
```

## Categorie di spesa

| Categoria     | Descrizione                          |
|---------------|--------------------------------------|
| `necessita`   | Affitto, utenze, spesa alimentare    |
| `discrezionale` | Ristoranti, abbigliamento, hobby   |
| `investimenti`| Libri, corsi, strumenti professionali|

## Backup database

Il database SQLite si trova in `./data/budget.db`. Eseguire un backup periodico:

```bash
cp data/budget.db data/budget_$(date +%Y%m%d).db
```
