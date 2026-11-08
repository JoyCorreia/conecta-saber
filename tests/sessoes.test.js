const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const { DateTime } = require('luxon');
const request = require('supertest');
const app = require('../src/app');
const { Horario, Sessao } = require('../src/models');
const { FUSO, interpretarFormulario } = require('../src/utils/datas');
const { limparBanco, encerrar } = require('./helpers/banco');
const {
  criarUsuario, criarVoluntario, criarAluno, entrarComo,
} = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

const daquiA = (dias) => DateTime.now().setZone(FUSO).plus({ days: dias }).toISODate();

// Cada horário tem um link próprio, para conferir exatamente quem vê qual link.
function criarHorario(voluntario, { hora = '14:00', dias = 3, sala = `sala-${hora}` } = {}) {
  return Horario.create({
    voluntarioId: voluntario.id,
    disciplinaId: 1,
    inicio: interpretarFormulario(daquiA(dias), hora),
    duracaoMin: 60,
    linkSala: `https://meet.google.com/${sala}`,
  });
}

async function cenario() {
  const laura = await criarVoluntario({ nome: 'Laura', email: 'laura@teste.local', status: 'aprovado', disciplinas: [1] });
  const marcos = await criarVoluntario({ nome: 'Marcos', email: 'marcos@teste.local', status: 'aprovado', disciplinas: [1] });
  const nina = await criarAluno({ nome: 'Nina', email: 'nina@teste.local' });
  const otavio = await criarAluno({ nome: 'Otávio', email: 'otavio@teste.local' });

  const daNina = await criarHorario(laura, { hora: '08:00', sala: 'sala-da-nina' });
  const doOtavio = await criarHorario(marcos, { hora: '09:00', sala: 'sala-do-otavio' });
  await Sessao.create({ horarioId: daNina.id, alunoId: nina.id });
  await Sessao.create({ horarioId: doOtavio.id, alunoId: otavio.id });

  return {
    laura, marcos, nina, otavio,
  };
}

test('RF-07: o aluno vê as próprias sessões, com o link da sala', async () => {
  const { nina } = await cenario();

  const resposta = await (await entrarComo(nina)).get('/sessoes').expect(200);

  assert.match(resposta.text, /https:\/\/meet\.google\.com\/sala-da-nina/);
  assert.match(resposta.text, /Com Laura/);
  assert.match(resposta.text, /das 08:00 às 09:00/);
});

test('RF-07: cada aluno vê apenas as próprias sessões', async () => {
  const { nina, otavio } = await cenario();

  const daNina = await (await entrarComo(nina)).get('/sessoes');
  const doOtavio = await (await entrarComo(otavio)).get('/sessoes');

  assert.doesNotMatch(daNina.text, /sala-do-otavio|Marcos|09:00 às/);
  assert.doesNotMatch(doOtavio.text, /sala-da-nina|Laura|08:00 às/);
});

test('RF-07: o voluntário vê apenas as sessões dos próprios horários, com aluno e link', async () => {
  const { laura, marcos } = await cenario();

  const daLaura = await (await entrarComo(laura)).get('/sessoes').expect(200);
  const doMarcos = await (await entrarComo(marcos)).get('/sessoes').expect(200);

  assert.match(daLaura.text, /Aluno: Nina/);
  assert.match(daLaura.text, /sala-da-nina/);
  assert.doesNotMatch(daLaura.text, /sala-do-otavio|Otávio/);
  assert.match(doMarcos.text, /Aluno: Otávio/);
  assert.doesNotMatch(doMarcos.text, /sala-da-nina|Nina/);
});

test('RF-07: o aluno que não participa não vê o link nem pela busca', async () => {
  await cenario();
  const intruso = await entrarComo(await criarAluno({ email: 'intruso@teste.local' }));

  const sessoes = await intruso.get('/sessoes').expect(200);
  const busca = await intruso.get('/horarios').expect(200);

  for (const resposta of [sessoes, busca]) {
    assert.doesNotMatch(resposta.text, /sala-da-nina|sala-do-otavio/);
  }
  assert.match(sessoes.text, /Nenhuma sessão agendada/);
});

test('RF-08: sessão cancelada vai para o histórico, sem o link', async () => {
  const { nina } = await cenario();
  await Sessao.update({ status: 'cancelada' }, { where: { alunoId: nina.id } });

  const resposta = await (await entrarComo(nina)).get('/sessoes');

  assert.match(resposta.text, /Histórico[\s\S]*Cancelada/);
  assert.doesNotMatch(resposta.text, /sala-da-nina/);
  assert.match(resposta.text, /Nenhuma sessão agendada/);
});

test('RF-09: sessões passadas aparecem no histórico com a situação', async () => {
  const laura = await criarVoluntario({ nome: 'Laura', email: 'laura@teste.local', status: 'aprovado', disciplinas: [1] });
  const nina = await criarAluno({ nome: 'Nina', email: 'nina@teste.local' });
  const situacoes = { '08:00': 'agendada', '10:00': 'realizada', '12:00': 'falta' };
  for (const [hora, status] of Object.entries(situacoes)) {
    const horario = await criarHorario(laura, { hora, dias: -1 });
    await Sessao.create({ horarioId: horario.id, alunoId: nina.id, status });
  }

  const resposta = await (await entrarComo(laura)).get('/sessoes');

  assert.match(resposta.text, /Aguardando registro/);
  assert.match(resposta.text, /Realizada/);
  assert.match(resposta.text, /Falta do aluno/);
  assert.doesNotMatch(resposta.text, /sala-/, 'sessões passadas não mostram o link');
});

test('RF-07: depois de reservar, o aluno chega às sessões e vê o link', async () => {
  const laura = await criarVoluntario({ nome: 'Laura', email: 'laura@teste.local', status: 'aprovado', disciplinas: [1] });
  const horario = await criarHorario(laura, { sala: 'sala-reservada' });
  const aluno = await entrarComo(await criarAluno());

  await aluno.post(`/horarios/${horario.id}/reservar`).expect(302).expect('Location', '/sessoes');
  const resposta = await aluno.get('/sessoes').expect(200);

  assert.match(resposta.text, /Sessão reservada!/);
  assert.match(resposta.text, /sala-reservada/);
});

test('RF-07: administrador recebe 403, e quem não está logado vai para o login', async () => {
  await (await entrarComo(await criarUsuario('admin'))).get('/sessoes').expect(403);
  await request(app).get('/sessoes').expect(302).expect('Location', '/login');
});
