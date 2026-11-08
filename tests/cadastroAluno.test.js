const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const bcrypt = require('bcryptjs');
const { DateTime } = require('luxon');
const request = require('supertest');
const app = require('../src/app');
const { Aluno, Usuario } = require('../src/models');
const { calcularIdade } = require('../src/services/cadastroService');
const { limparBanco, encerrar } = require('./helpers/banco');

beforeEach(limparBanco);
after(encerrar);

const hoje = () => DateTime.now().setZone('America/Sao_Paulo');
const nascidoHa = (anos) => hoje().minus({ years: anos }).toISODate();

function dadosAluno(extras = {}) {
  return {
    nome: 'Bruna Lima',
    email: 'bruna@teste.local',
    senha: 'senha-segura',
    confirmacaoSenha: 'senha-segura',
    dataNascimento: nascidoHa(20),
    serie: '3ª série do Ensino Médio',
    disciplinas: ['1', '2'],
    ...extras,
  };
}

const cadastrar = (dados) => request(app).post('/cadastro/aluno').type('form').send(dados);

test('RF-02: o formulário de cadastro de aluno abre sem login e lista as disciplinas', async () => {
  const resposta = await request(app).get('/cadastro/aluno').expect(200);

  assert.match(resposta.text, /Matemática/);
  assert.match(resposta.text, /Português/);
  assert.match(resposta.text, /name="consentimento"/);
});

test('RF-02: adulto se cadastra sem dados do responsável, com a senha guardada como hash', async () => {
  await cadastrar(dadosAluno({ responsavelNome: 'Ignorado' })).expect(302).expect('Location', '/login');

  const usuario = await Usuario.findOne({ where: { email: 'bruna@teste.local' } });
  assert.equal(usuario.perfil, 'aluno');
  assert.notEqual(usuario.senhaHash, 'senha-segura');
  assert.ok(await bcrypt.compare('senha-segura', usuario.senhaHash));

  const aluno = await Aluno.findByPk(usuario.id, { include: 'disciplinas' });
  assert.equal(aluno.responsavelNome, null);
  assert.equal(aluno.consentimentoEm, null);
  assert.deepEqual(aluno.disciplinas.map((d) => d.nome).sort(), ['Matemática', 'Português']);
});

test('RF-02: e-mail repetido é recusado com mensagem clara, mesmo com maiúsculas', async () => {
  await cadastrar(dadosAluno()).expect(302);

  const resposta = await cadastrar(dadosAluno({ email: 'BRUNA@teste.local' })).expect(422);

  assert.match(resposta.text, /Este e-mail já está cadastrado/);
  assert.equal(await Usuario.count(), 1);
});

test('RF-02: menor sem responsável nem consentimento é recusado', async () => {
  const resposta = await cadastrar(dadosAluno({ dataNascimento: nascidoHa(14) })).expect(422);

  assert.match(resposta.text, /informe o nome do responsável/);
  assert.match(resposta.text, /informe o e-mail do responsável/);
  assert.match(resposta.text, /consentimento do responsável é obrigatório/);
  assert.equal(await Usuario.count(), 0);
});

test('RF-02: menor com responsável, mas sem consentimento, é recusado', async () => {
  const resposta = await cadastrar(dadosAluno({
    dataNascimento: nascidoHa(14), responsavelNome: 'Carla Lima', responsavelEmail: 'carla@teste.local',
  })).expect(422);

  assert.match(resposta.text, /consentimento do responsável é obrigatório/);
  assert.equal(await Usuario.count(), 0);
});

test('RF-02: menor com responsável e consentimento é cadastrado, com o aceite registrado', async () => {
  await cadastrar(dadosAluno({
    dataNascimento: nascidoHa(14),
    responsavelNome: 'Carla Lima',
    responsavelEmail: 'carla@teste.local',
    consentimento: 'sim',
  })).expect(302).expect('Location', '/login');

  const aluno = await Aluno.findOne({ include: 'usuario' });
  assert.equal(aluno.usuario.email, 'bruna@teste.local');
  assert.equal(aluno.responsavelNome, 'Carla Lima');
  assert.equal(aluno.responsavelEmail, 'carla@teste.local');
  assert.ok(aluno.consentimentoEm instanceof Date);
});

test('RF-02: quem faz 18 anos hoje já é tratado como adulto', () => {
  const dia = DateTime.fromISO('2026-11-08T10:00', { zone: 'America/Sao_Paulo' });

  assert.equal(calcularIdade('2008-11-08', dia), 18);
  assert.equal(calcularIdade('2008-11-09', dia), 17);
});

test('RF-02: campos inválidos são recusados no servidor e o formulário não devolve a senha', async () => {
  const resposta = await cadastrar(dadosAluno({
    email: 'nao-e-email', senha: 'curta', confirmacaoSenha: 'outra', disciplinas: [], serie: 'Inventada',
  })).expect(422);

  assert.match(resposta.text, /Informe um e-mail válido/);
  assert.match(resposta.text, /entre 8 e 72 caracteres/);
  assert.match(resposta.text, /confirmação não confere/);
  assert.match(resposta.text, /Escolha pelo menos uma disciplina/);
  assert.match(resposta.text, /Escolha a série na lista/);
  assert.match(resposta.text, /value="Bruna Lima"/);
  assert.doesNotMatch(resposta.text, /value="curta"/);
  assert.equal(await Usuario.count(), 0);
});

test('RF-02: disciplina inexistente é recusada', async () => {
  const resposta = await cadastrar(dadosAluno({ disciplinas: ['99'] })).expect(422);

  assert.match(resposta.text, /Escolha disciplinas da lista/);
});
