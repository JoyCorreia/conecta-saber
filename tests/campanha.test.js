const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');
const { sequelize, Usuario, Voluntario } = require('../src/models');
const { limparBanco } = require('./helpers/banco');

beforeEach(limparBanco);
after(() => sequelize.close());

test('RF-01: a página da campanha abre sem login e chama para os cadastros', async () => {
  const resposta = await request(app).get('/').expect(200);

  assert.match(resposta.text, /ODS 4/);
  assert.match(resposta.text, /href="\/cadastro\/aluno"/);
  assert.match(resposta.text, /href="\/cadastro\/voluntario"/);
});

test('RF-01: a página mostra os indicadores vindos do banco', async () => {
  const usuario = await Usuario.create({
    nome: 'Ana', email: 'ana@teste.local', senhaHash: 'x', perfil: 'voluntario',
  });
  await Voluntario.create({ usuarioId: usuario.id, apresentacao: 'Oi', status: 'aprovado' });

  const resposta = await request(app).get('/').expect(200);

  assert.match(resposta.text, /Voluntários aprovados[\s\S]*?>1<[\s\S]*?Meta: 15/);
  assert.match(resposta.text, /Alcance nas redes sociais[\s\S]*?Meta: 1\.000/);
});

test('rota inexistente mostra a página 404', async () => {
  const resposta = await request(app).get('/nao-existe').expect(404);

  assert.match(resposta.text, /Página não encontrada/);
});
