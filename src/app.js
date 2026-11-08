const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const rotas = require('./routes');
const { sessao } = require('./config/sessao');
const { carregarUsuario } = require('./middlewares/autenticacao');
const { erroInterno, paginaNaoEncontrada } = require('./middlewares/erros');

const app = express();

// No Render, o HTTPS termina no proxy; sem isso o cookie `secure` não seria enviado.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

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
// No Express 5, um POST sem corpo deixa req.body indefinido; os controllers esperam um objeto.
app.use((req, res, next) => {
  req.body ??= {};
  next();
});

app.use(sessao);
app.use(carregarUsuario);

app.use(rotas);
app.use(paginaNaoEncontrada);
app.use(erroInterno);

module.exports = app;
