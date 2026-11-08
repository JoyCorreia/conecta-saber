const assert = require('node:assert/strict');
const path = require('node:path');
const { after, test } = require('node:test');
const express = require('express');
const request = require('supertest');
const { sequelize } = require('../src/models');
const { sessao } = require('../src/config/sessao');
const { carregarUsuario, exigirLogin, exigirPerfil } = require('../src/middlewares/autenticacao');
const { encerrar } = require('./helpers/banco');

after(encerrar);

// Aplicação mínima com a mesma sessão e os mesmos middlewares da aplicação real.
// A rota /teste/entrar substitui o login, que é implementado na T14.
function criarApp() {
  const app = express();
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'src', 'views'));
  app.use(express.urlencoded({ extended: false }));
  app.use(sessao);
  app.use(carregarUsuario);

  app.post('/teste/entrar', (req, res) => {
    req.session.usuario = { id: 1, nome: 'Teste', perfil: req.body.perfil };
    res.sendStatus(204);
  });
  app.get('/login', (req, res) => res.send(res.locals.erro ?? ''));
  app.get('/restrita', exigirLogin, (req, res) => res.send('ok'));
  app.get('/admin', exigirPerfil('admin'), (req, res) => res.send('area do admin'));
  app.get('/sessoes', exigirPerfil('aluno', 'voluntario'), (req, res) => res.send('minhas sessoes'));
  return app;
}

async function entrarComo(perfil) {
  const agente = request.agent(criarApp());
  await agente.post('/teste/entrar').type('form').send({ perfil }).expect(204);
  return agente;
}

test('RF-04: sem login, a rota restrita redireciona para o login com aviso', async () => {
  const agente = request.agent(criarApp());

  await agente.get('/restrita').expect(302).expect('Location', '/login');
  const login = await agente.get('/login').expect(200);

  assert.match(login.text, /Entre com seu e-mail e senha/);
});

test('RF-04: sem login, a rota de perfil também redireciona para o login', async () => {
  await request(criarApp()).get('/admin').expect(302).expect('Location', '/login');
});

test('RF-04: perfil errado recebe 403', async () => {
  const aluno = await entrarComo('aluno');

  const resposta = await aluno.get('/admin').expect(403);

  assert.match(resposta.text, /Acesso negado/);
});

test('RF-04: perfil certo acessa a área', async () => {
  const admin = await entrarComo('admin');
  const voluntario = await entrarComo('voluntario');

  await admin.get('/admin').expect(200, 'area do admin');
  await voluntario.get('/sessoes').expect(200, 'minhas sessoes');
  await admin.get('/sessoes').expect(403);
});

test('RF-04: a sessão fica guardada no PostgreSQL com cookie protegido', async () => {
  const resposta = await request(criarApp())
    .post('/teste/entrar').type('form').send({ perfil: 'aluno' }).expect(204);

  const cookie = resposta.headers['set-cookie'][0];
  assert.match(cookie, /^conecta\.sid=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);

  const [linhas] = await sequelize.query(
    "SELECT sess FROM session WHERE sess->'usuario'->>'perfil' = 'aluno'",
  );
  assert.ok(linhas.length > 0);
});
