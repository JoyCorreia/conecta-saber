const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');
const { Disciplina, Usuario, Voluntario } = require('../src/models');
const { limparBanco, encerrar } = require('./helpers/banco');

beforeEach(limparBanco);
after(encerrar);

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

test('RF-01 (L6, L11): a página destaca o formato online e gratuito e lista as disciplinas do banco', async () => {
  await Disciplina.create({ nome: 'Geografia' });

  const resposta = await request(app).get('/').expect(200);

  assert.match(resposta.text, /100% online e gratuito/);
  assert.match(resposta.text, /Disciplinas oferecidas/);
  for (const nome of ['Matemática', 'Português', 'Geografia']) {
    assert.match(resposta.text, new RegExp(`<li[^>]*>${nome}</li>`), `${nome} deveria estar na lista`);
  }
});

test('RF-01 (L7, L8, L12): a seção de segurança explica a proteção dos alunos e o rodapé leva até ela', async () => {
  const inicio = await request(app).get('/').expect(200);

  assert.match(inicio.text, /id="seguranca"/);
  for (const trecho of [/aprovado pela equipe/, /consentimento/, /LGPD/, /link da sala aparece apenas/, /Não pedimos\s+documentos/]) {
    assert.match(inicio.text, trecho);
  }

  const outraPagina = await request(app).get('/login').expect(200);
  assert.match(outraPagina.text, /href="\/#seguranca"/);
});

test('rota inexistente mostra a página 404', async () => {
  const resposta = await request(app).get('/nao-existe').expect(404);

  assert.match(resposta.text, /Página não encontrada/);
});
