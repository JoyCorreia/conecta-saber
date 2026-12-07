const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const { sequelize, Usuario } = require('../src/models');
const { armazenamento, MAXIMO_FALHAS } = require('../src/middlewares/limiteLogin');
const { limparBanco, encerrar } = require('./helpers/banco');

beforeEach(async () => {
  await limparBanco();
  armazenamento.resetAll();
});
after(encerrar);

async function criarUsuario(perfil, email = `${perfil}@teste.local`) {
  // Custo baixo só para o teste ficar rápido; a comparação funciona com qualquer custo.
  return Usuario.create({
    nome: 'Elisa', email, senhaHash: await bcrypt.hash('senha-correta', 4), perfil,
  });
}

const entrar = (agente, email, senha) => agente.post('/login').type('form').send({ email, senha });
const BOTAO_SAIR = /action="\/logout"/;

test('RF-04: a tela de login abre sem login', async () => {
  const resposta = await request(app).get('/login').expect(200);

  assert.match(resposta.text, /name="email"/);
  assert.match(resposta.text, /name="senha"/);
});

test('RF-04: login com sucesso leva cada perfil à sua área', async () => {
  const destinos = { aluno: '/horarios', voluntario: '/voluntario/horarios', admin: '/admin/voluntarios' };

  for (const [perfil, destino] of Object.entries(destinos)) {
    await criarUsuario(perfil);
    const agente = request.agent(app);

    await entrar(agente, `${perfil}@teste.local`, 'senha-correta').expect(302).expect('Location', destino);
    const inicio = await agente.get('/').expect(200);
    assert.match(inicio.text, BOTAO_SAIR);
  }
});

test('RF-04: POST sem corpo recebe a mensagem genérica, sem erro interno', async () => {
  await request(app).post('/login').expect(401);
  await request(app).post('/cadastro/aluno').expect(422);
});

test('RF-04: o e-mail não diferencia maiúsculas e minúsculas', async () => {
  await criarUsuario('aluno');

  await entrar(request.agent(app), '  ALUNO@teste.local ', 'senha-correta').expect(302);
});

test('RF-04: senha errada e e-mail inexistente recebem a mesma mensagem genérica', async () => {
  await criarUsuario('aluno');

  const senhaErrada = await entrar(request(app), 'aluno@teste.local', 'errada').expect(401);
  const emailInexistente = await entrar(request(app), 'ninguem@teste.local', 'senha-correta').expect(401);

  for (const resposta of [senhaErrada, emailInexistente]) {
    assert.match(resposta.text, /E-mail ou senha incorretos\./);
    assert.doesNotMatch(resposta.text, BOTAO_SAIR);
  }
});

test('RF-04: o login troca o identificador da sessão criada antes dele', async () => {
  const agente = request.agent(app);

  // O cadastro de aluno concluído cria uma sessão anônima, que guarda a mensagem de sucesso.
  const cadastro = await agente.post('/cadastro/aluno').type('form').send({
    nome: 'Gabi Nunes',
    email: 'gabi@teste.local',
    senha: 'senha-segura',
    confirmacaoSenha: 'senha-segura',
    dataNascimento: '2000-01-01',
    serie: '3ª série do Ensino Médio',
    disciplinas: ['1'],
  }).expect(302);
  const sidAntes = cadastro.headers['set-cookie'][0].split(';')[0];

  const login = await entrar(agente, 'gabi@teste.local', 'senha-segura').expect(302);
  const sidDepois = login.headers['set-cookie'][0].split(';')[0];

  assert.notEqual(sidAntes, sidDepois);
});

test('RF-04: logout encerra a sessão e o cookie antigo deixa de valer', async () => {
  await criarUsuario('aluno');
  const agente = request.agent(app);
  const login = await entrar(agente, 'aluno@teste.local', 'senha-correta').expect(302);
  const cookieAntigo = login.headers['set-cookie'][0].split(';')[0];

  await agente.post('/logout').expect(302).expect('Location', '/');
  const inicio = await agente.get('/').expect(200);
  assert.match(inicio.text, /Você saiu da sua conta/);
  assert.doesNotMatch(inicio.text, BOTAO_SAIR);

  const comCookieAntigo = await request(app).get('/').set('Cookie', cookieAntigo).expect(200);
  assert.doesNotMatch(comCookieAntigo.text, BOTAO_SAIR);
  const [linhas] = await sequelize.query("SELECT 1 FROM session WHERE sess->'usuario' IS NOT NULL");
  assert.equal(linhas.length, 0);
});

test(`RF-04: depois de ${MAXIMO_FALHAS} falhas, o login fica bloqueado até mesmo com a senha certa`, async () => {
  await criarUsuario('aluno');

  for (let i = 0; i < MAXIMO_FALHAS; i += 1) {
    await entrar(request(app), 'aluno@teste.local', 'errada').expect(401);
  }

  const bloqueado = await entrar(request(app), 'aluno@teste.local', 'senha-correta').expect(429);
  assert.match(bloqueado.text, /Muitas tentativas de login/);
});

test('RF-04: logins com sucesso não contam para o limite', async () => {
  await criarUsuario('aluno');

  for (let i = 0; i < MAXIMO_FALHAS + 2; i += 1) {
    await entrar(request(app), 'aluno@teste.local', 'senha-correta').expect(302);
  }
});

// O cadastro de voluntário leva à página de cadastro recebido (RF-03, correção L1),
// testada em cadastroVoluntario.test.js.
test('RF-04: o cadastro de aluno leva à tela de login com a mensagem de sucesso', async () => {
  const agente = request.agent(app);
  await agente.post('/cadastro/aluno').type('form').send({
    nome: 'Fábio Reis',
    email: 'fabio@teste.local',
    senha: 'senha-segura',
    confirmacaoSenha: 'senha-segura',
    dataNascimento: '2000-01-01',
    serie: '3ª série do Ensino Médio',
    disciplinas: ['1'],
  }).expect(302).expect('Location', '/login');

  const login = await agente.get('/login').expect(200);
  assert.match(login.text, /Cadastro concluído!/);
});
