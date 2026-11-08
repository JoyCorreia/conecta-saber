const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');
const { Voluntario } = require('../src/models');
const { limparBanco, encerrar } = require('./helpers/banco');
const { criarUsuario, criarVoluntario, entrarComo } = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

const statusDe = async (usuario) => (await Voluntario.findByPk(usuario.id)).status;

test('RF-05: o administrador vê apenas os voluntários pendentes', async () => {
  await criarVoluntario({ nome: 'Helena Pendente', email: 'helena@teste.local' });
  await criarVoluntario({ nome: 'Igor Aprovado', email: 'igor@teste.local', status: 'aprovado' });
  const admin = await entrarComo(await criarUsuario('admin'));

  const resposta = await admin.get('/admin/voluntarios').expect(200);

  assert.match(resposta.text, /Helena Pendente/);
  assert.match(resposta.text, /Apresentação de Helena Pendente/);
  assert.doesNotMatch(resposta.text, /Igor Aprovado/);
});

test('RF-05: sem pendentes, a lista avisa que não há ninguém aguardando', async () => {
  const admin = await entrarComo(await criarUsuario('admin'));

  const resposta = await admin.get('/admin/voluntarios').expect(200);

  assert.match(resposta.text, /Nenhum voluntário aguardando aprovação/);
});

test('RF-05: aprovar muda o status, registra a data e tira o voluntário da lista', async () => {
  const helena = await criarVoluntario({ nome: 'Helena', email: 'helena@teste.local' });
  const admin = await entrarComo(await criarUsuario('admin'));

  await admin.post(`/admin/voluntarios/${helena.id}/aprovar`).expect(302).expect('Location', '/admin/voluntarios');

  const voluntario = await Voluntario.findByPk(helena.id);
  assert.equal(voluntario.status, 'aprovado');
  assert.ok(voluntario.avaliadoEm instanceof Date);

  const lista = await admin.get('/admin/voluntarios').expect(200);
  assert.match(lista.text, /Cadastro de Helena aprovado/);
  assert.match(lista.text, /Nenhum voluntário aguardando aprovação/);
});

test('RF-05: recusar muda o status para recusado', async () => {
  const helena = await criarVoluntario({ nome: 'Helena', email: 'helena@teste.local' });
  const admin = await entrarComo(await criarUsuario('admin'));

  await admin.post(`/admin/voluntarios/${helena.id}/recusar`).expect(302);

  assert.equal(await statusDe(helena), 'recusado');
});

test('RF-05: um voluntário já avaliado não muda de status', async () => {
  const helena = await criarVoluntario({ nome: 'Helena', email: 'helena@teste.local', status: 'recusado' });
  const admin = await entrarComo(await criarUsuario('admin'));

  await admin.post(`/admin/voluntarios/${helena.id}/aprovar`).expect(302);

  assert.equal(await statusDe(helena), 'recusado');
  const lista = await admin.get('/admin/voluntarios');
  assert.match(lista.text, /já tinha sido avaliado/);
});

test('RF-05: voluntário inexistente ou identificador inválido mostram 404', async () => {
  const aluno = await criarUsuario('aluno');
  const admin = await entrarComo(await criarUsuario('admin'));

  await admin.post('/admin/voluntarios/999/aprovar').expect(404);
  await admin.post('/admin/voluntarios/abc/aprovar').expect(404);
  await admin.post(`/admin/voluntarios/${aluno.id}/aprovar`).expect(404);
});

test('RF-05: aluno e voluntário recebem 403 e não alteram o status', async () => {
  const helena = await criarVoluntario({ nome: 'Helena', email: 'helena@teste.local' });
  const outroVoluntario = await criarVoluntario({ nome: 'João', email: 'joao@teste.local', status: 'aprovado' });
  const aluno = await criarUsuario('aluno');

  for (const usuario of [aluno, outroVoluntario]) {
    const agente = await entrarComo(usuario);
    await agente.get('/admin/voluntarios').expect(403);
    await agente.post(`/admin/voluntarios/${helena.id}/aprovar`).expect(403);
    await agente.post(`/admin/voluntarios/${helena.id}/recusar`).expect(403);
  }

  assert.equal(await statusDe(helena), 'pendente');
});

test('RF-05: sem login, a área de aprovação redireciona para o login', async () => {
  const helena = await criarVoluntario({ nome: 'Helena', email: 'helena@teste.local' });

  await request(app).get('/admin/voluntarios').expect(302).expect('Location', '/login');
  await request(app).post(`/admin/voluntarios/${helena.id}/aprovar`).expect(302).expect('Location', '/login');

  assert.equal(await statusDe(helena), 'pendente');
});
