const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const rotas = require('./routes');
const { erroInterno, paginaNaoEncontrada } = require('./middlewares/erros');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
    },
  },
}));

app.use('/vendor/bootstrap', express.static(path.join(__dirname, '..', 'node_modules', 'bootstrap', 'dist')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  res.locals.usuario = null;
  res.locals.sucesso = null;
  res.locals.erro = null;
  next();
});

app.use(rotas);
app.use(paginaNaoEncontrada);
app.use(erroInterno);

module.exports = app;
