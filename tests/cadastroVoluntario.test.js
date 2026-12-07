const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../src/app');
const { Usuario, Voluntario } = require('../src/models');
const { limparBanco, encerrar } = require('./helpers/banco');

beforeEach(limparBanco);
after(encerrar);

function dadosVoluntario(extras = {}) {
  return {
    nome: 'Diego Souza',
    email: 'diego@teste.local',
    senha: 'senha-segura',
    confirmacaoSenha: 'senha-segura',
    disciplinas: ['1'],
    apresentacao: 'Sou estudante de licenciatura em Matemática e quero ajudar alunos da rede pública.',
    ...extras,
  };
}

const cadastrar = (dados) => request(app).post('/cadastro/voluntario').type('form').send(dados);

test('RF-03: o formulário de cadastro de voluntário abre sem login', async () => {
  const resposta = await request(app).get('/cadastro/voluntario').expect(200);

  assert.match(resposta.text, /name="apresentacao"/);
  assert.match(resposta.text, /Matemática/);
});

test('RF-03 (L1): depois do cadastro, a página avisa que falta a aprovação e explica os próximos passos', async () => {
  const agente = request.agent(app);
  await agente.post('/cadastro/voluntario').type('form').send(dadosVoluntario())
    .expect(302).expect('Location', '/cadastro/voluntario/recebido');

  const resposta = await agente.get('/cadastro/voluntario/recebido').expect(200);

  assert.match(resposta.text, /aguardando a aprovação do administrador/);
  assert.match(resposta.text, /Próximos passos/);
  assert.match(resposta.text, /href="\/login"/);
});

test('RF-03: o voluntário começa pendente, com a senha guardada como hash', async () => {
  await cadastrar(dadosVoluntario()).expect(302).expect('Location', '/cadastro/voluntario/recebido');

  const usuario = await Usuario.findOne({ where: { email: 'diego@teste.local' } });
  assert.equal(usuario.perfil, 'voluntario');
  assert.notEqual(usuario.senhaHash, 'senha-segura');
  assert.ok(await bcrypt.compare('senha-segura', usuario.senhaHash));

  const voluntario = await Voluntario.findByPk(usuario.id, { include: 'disciplinas' });
  assert.equal(voluntario.status, 'pendente');
  assert.equal(voluntario.avaliadoEm, null);
  assert.deepEqual(voluntario.disciplinas.map((d) => d.nome), ['Matemática']);
});

test('RF-03: o status enviado no formulário é ignorado', async () => {
  await cadastrar(dadosVoluntario({ status: 'aprovado' })).expect(302);

  const voluntario = await Voluntario.findOne();
  assert.equal(voluntario.status, 'pendente');
});

test('RF-03: e-mail já usado por um aluno é recusado', async () => {
  await Usuario.create({
    nome: 'Aluno', email: 'diego@teste.local', senhaHash: 'x', perfil: 'aluno',
  });

  const resposta = await cadastrar(dadosVoluntario()).expect(422);

  assert.match(resposta.text, /Este e-mail já está cadastrado/);
  assert.equal(await Voluntario.count(), 0);
});

test('RF-03: apresentação curta e falta de disciplina são recusadas no servidor', async () => {
  const resposta = await cadastrar(dadosVoluntario({ apresentacao: 'Oi', disciplinas: [] })).expect(422);

  assert.match(resposta.text, /apresentação de 30 a 1\.000 caracteres/);
  assert.match(resposta.text, /Escolha pelo menos uma disciplina/);
  assert.match(resposta.text, /Oi<\/textarea>/);
  assert.equal(await Usuario.count(), 0);
});
