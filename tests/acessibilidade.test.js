const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');
const { limparBanco, encerrar } = require('./helpers/banco');
const { criarUsuario, criarVoluntario, entrarComo } = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

// Correções da revisão do T24 (RNF-01, RNF-02).

test('RNF-01: o menu marca a página atual com aria-current', async () => {
  const admin = await entrarComo(await criarUsuario('admin'));

  const resposta = await admin.get('/admin/campanha').expect(200);

  assert.match(resposta.text, /href="\/admin\/campanha" aria-current="page"/);
  assert.doesNotMatch(resposta.text, /href="\/admin\/voluntarios" aria-current/);
});

test('RNF-02: o menu usa o mesmo texto do restante do site para o cadastro de voluntário', async () => {
  const resposta = await request(app).get('/login').expect(200);

  assert.match(resposta.text, /class="nav-link" href="\/cadastro\/voluntario">Quero ser voluntário</);
  assert.doesNotMatch(resposta.text, /Quero ajudar/);
});

test('RNF-01: os campos de data e hora apontam para o aviso do fuso, também com erro', async () => {
  const voluntario = await entrarComo(await criarVoluntario({ status: 'aprovado', disciplinas: [1] }));

  const pagina = await voluntario.get('/voluntario/horarios').expect(200);
  assert.match(pagina.text, /id="data"[^>]*aria-describedby="ajuda-fuso"/s);
  assert.match(pagina.text, /id="hora"[^>]*aria-describedby="ajuda-fuso"/s);
  assert.match(pagina.text, /id="ajuda-fuso"/);

  const comErro = await voluntario.post('/voluntario/horarios').type('form').send({}).expect(422);
  assert.match(comErro.text, /id="data"[^>]*aria-describedby="erro-data ajuda-fuso"/s);
});

test('RNF-01: todas as páginas carregam o script que leva o foco ao campo com erro', async () => {
  const resposta = await request(app).get('/cadastro/aluno').expect(200);

  assert.match(resposta.text, /<script src="\/js\/foco-erro\.js"><\/script>/);
  await request(app).get('/js/foco-erro.js').expect(200).expect('Content-Type', /javascript/);
});
