const session = require('express-session');
const { Pool } = require('pg');
const PgStore = require('connect-pg-simple')(session);

const producao = process.env.NODE_ENV === 'production';

if (!process.env.SESSION_SECRET) {
  throw new Error('A variável SESSION_SECRET não foi definida.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: producao ? { rejectUnauthorized: true } : false,
});

const sessao = session({
  name: 'conecta.sid',
  store: new PgStore({
    pool,
    tableName: 'session',
    // Nos testes, a limpeza periódica deixaria o processo aberto.
    pruneSessionInterval: process.env.NODE_ENV === 'test' ? false : 60 * 15,
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: producao,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
  },
});

module.exports = { sessao, pool };
