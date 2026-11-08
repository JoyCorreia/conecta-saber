const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');
const { Horario, Sessao } = require('../src/models');
const { obterIndicadores } = require('../src/services/indicadoresService');
const { limparBanco, encerrar } = require('./helpers/banco');
const {
  criarUsuario, criarVoluntario, criarAluno, entrarComo,
} = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

const MINUTO = 60000;
let voluntario;
let aluno;

beforeEach(async () => {
  voluntario = await criarVoluntario({ nome: 'Laura', email: 'laura@teste.local', status: 'aprovado', disciplinas: [1] });
  aluno = await criarAluno({ nome: 'Nina', email: 'nina@teste.local' });
});

// Sessão cujo horário começa `minutosAtras` minutos antes de agora e dura 60 minutos.
async function sessao({ minutosAtras = 120, status = 'agendada', dono = voluntario } = {}) {
  const horario = await Horario.create({
    voluntarioId: dono.id,
    disciplinaId: 1,
    inicio: new Date(Date.now() - minutosAtras * MINUTO),
    duracaoMin: 60,
    linkSala: 'https://meet.google.com/sala',
  });
  return Sessao.create({ horarioId: horario.id, alunoId: aluno.id, status });
}

const registrar = (agente, alvo, resultado) => agente
  .post(`/sessoes/${alvo.id}/registrar`).type('form').send({ resultado });

const sessoesRealizadas = async () => (await obterIndicadores())
  .find((i) => i.nome === 'Sessões realizadas').valor;

test('RF-09: o voluntário registra a sessão como realizada, e ela passa a contar nos indicadores', async () => {
  const alvo = await sessao();
  const agente = await entrarComo(voluntario);

  await registrar(agente, alvo, 'realizada').expect(302).expect('Location', '/sessoes');

  await alvo.reload();
  assert.equal(alvo.status, 'realizada');
  assert.equal(await sessoesRealizadas(), 1);

  const pagina = await agente.get('/sessoes');
  assert.match(pagina.text, /registrada como realizada/);
  assert.match(pagina.text, /Histórico[\s\S]*Realizada/);
});

test('RF-09: falta do aluno é registrada e não conta nos indicadores', async () => {
  const alvo = await sessao();

  await registrar(await entrarComo(voluntario), alvo, 'falta').expect(302);

  await alvo.reload();
  assert.equal(alvo.status, 'falta');
  assert.equal(await sessoesRealizadas(), 0);
});

test('RF-09: o registro é recusado antes do fim do horário', async () => {
  const futura = await sessao({ minutosAtras: -60 * 24 });
  const emAndamento = await sessao({ minutosAtras: 30 });
  const agente = await entrarComo(voluntario);

  for (const alvo of [futura, emAndamento]) {
    await registrar(agente, alvo, 'realizada').expect(302);
    await alvo.reload();
    assert.equal(alvo.status, 'agendada');
  }

  const pagina = await agente.get('/sessoes');
  assert.match(pagina.text, /só pode ser feito depois do fim do horário/);
});

test('RF-09: outro voluntário não registra a sessão', async () => {
  const alvo = await sessao();
  const marcos = await criarVoluntario({ email: 'marcos@teste.local', status: 'aprovado', disciplinas: [1] });

  await registrar(await entrarComo(marcos), alvo, 'realizada').expect(404);

  await alvo.reload();
  assert.equal(alvo.status, 'agendada');
});

test('RF-09: aluno e administrador não registram sessões', async () => {
  const alvo = await sessao();

  for (const usuario of [aluno, await criarUsuario('admin')]) {
    await registrar(await entrarComo(usuario), alvo, 'realizada').expect(403);
  }
  await registrar(request(app), alvo, 'realizada').expect(302).expect('Location', '/login');

  await alvo.reload();
  assert.equal(alvo.status, 'agendada');
});

test('RF-09: sessão já registrada ou cancelada não muda', async () => {
  const realizada = await sessao({ status: 'realizada' });
  const cancelada = await sessao({ minutosAtras: 300, status: 'cancelada' });
  const agente = await entrarComo(voluntario);

  await registrar(agente, realizada, 'falta').expect(302);
  await registrar(agente, cancelada, 'realizada').expect(302);

  await realizada.reload();
  await cancelada.reload();
  assert.equal(realizada.status, 'realizada');
  assert.equal(cancelada.status, 'cancelada');
  const pagina = await agente.get('/sessoes');
  assert.match(pagina.text, /já foi registrada ou cancelada/);
});

test('RF-09: resultado diferente de realizada ou falta é recusado', async () => {
  const alvo = await sessao();
  const agente = await entrarComo(voluntario);

  for (const resultado of ['cancelada', 'agendada', '']) {
    await registrar(agente, alvo, resultado).expect(302);
  }

  await alvo.reload();
  assert.equal(alvo.status, 'agendada');
  const pagina = await agente.get('/sessoes');
  assert.match(pagina.text, /Escolha se a sessão foi realizada/);
});

test('RF-09: os botões de registro aparecem só para o voluntário, nas sessões que terminaram', async () => {
  await sessao(); // terminou
  await sessao({ minutosAtras: -60 * 24 }); // futura

  const doVoluntario = await (await entrarComo(voluntario)).get('/sessoes');
  const doAluno = await (await entrarComo(aluno)).get('/sessoes');

  assert.match(doVoluntario.text, /Aguardando seu registro/);
  assert.equal((doVoluntario.text.match(/\/registrar"/g) || []).length, 1);
  assert.doesNotMatch(doAluno.text, /\/registrar"/);
  assert.match(doAluno.text, /Histórico[\s\S]*Aguardando registro/);
});
