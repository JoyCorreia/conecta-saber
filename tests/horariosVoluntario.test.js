const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const { DateTime } = require('luxon');
const { Horario, Sessao } = require('../src/models');
const { FUSO } = require('../src/utils/datas');
const { limparBanco, encerrar } = require('./helpers/banco');
const {
  criarUsuario, criarVoluntario, criarAluno, entrarComo,
} = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

// Disciplinas criadas pelo helper do banco: 1 = Matemática, 2 = Português.
const MATEMATICA = '1';
const PORTUGUES = '2';
const daquiA = (dias) => DateTime.now().setZone(FUSO).plus({ days: dias }).toISODate();

function dadosHorario(extras = {}) {
  return {
    disciplinaId: MATEMATICA,
    data: daquiA(3),
    hora: '14:00',
    duracaoMin: '60',
    linkSala: 'https://meet.google.com/abc-defg-hij',
    ...extras,
  };
}

async function voluntarioAprovado(email = 'vol@teste.local') {
  const usuario = await criarVoluntario({ email, status: 'aprovado', disciplinas: [1] });
  return { usuario, agente: await entrarComo(usuario) };
}

const publicar = (agente, dados) => agente.post('/voluntario/horarios').type('form').send(dados);

test('RF-06: voluntário aprovado publica um horário, que aparece como livre', async () => {
  const { usuario, agente } = await voluntarioAprovado();

  await publicar(agente, dadosHorario()).expect(302).expect('Location', '/voluntario/horarios');

  const horario = await Horario.findOne();
  assert.equal(horario.voluntarioId, usuario.id);
  assert.equal(horario.inicio.toISOString(), `${daquiA(3)}T17:00:00.000Z`);
  assert.equal(horario.duracaoMin, 60);
  assert.equal(horario.ativo, true);

  const pagina = await agente.get('/voluntario/horarios').expect(200);
  assert.match(pagina.text, /Horário publicado:/);
  assert.match(pagina.text, /das 14:00 às 15:00/);
  assert.match(pagina.text, />Livre</);
});

test('RF-06: voluntário pendente ou recusado não publica horários', async () => {
  for (const status of ['pendente', 'recusado']) {
    const usuario = await criarVoluntario({ email: `${status}@teste.local`, status, disciplinas: [1] });
    const agente = await entrarComo(usuario);

    const pagina = await agente.get('/voluntario/horarios').expect(200);
    assert.doesNotMatch(pagina.text, /Publicar horário/);

    const resposta = await publicar(agente, dadosHorario()).expect(403);
    assert.match(resposta.text, status === 'pendente' ? /em análise/ : /não foi aprovado/);
  }

  assert.equal(await Horario.count(), 0);
});

test('RF-06: data passada é recusada', async () => {
  const { agente } = await voluntarioAprovado();

  const ontem = await publicar(agente, dadosHorario({ data: daquiA(-1) })).expect(422);
  const horaJaPassada = await publicar(agente, dadosHorario({ data: daquiA(0), hora: '00:00' })).expect(422);

  for (const resposta of [ontem, horaJaPassada]) {
    assert.match(resposta.text, /ainda não passaram/);
  }
  assert.equal(await Horario.count(), 0);
});

test('RF-06: horário sobreposto é recusado, e horário encostado é aceito', async () => {
  const { agente } = await voluntarioAprovado();
  await publicar(agente, dadosHorario()).expect(302);

  const sobreposto = await publicar(agente, dadosHorario({ hora: '14:30' })).expect(422);
  assert.match(sobreposto.text, /se sobrepõe a outro horário seu/);

  await publicar(agente, dadosHorario({ hora: '15:00' })).expect(302);
  assert.equal(await Horario.count(), 2);
});

test('RF-06: outro voluntário pode publicar no mesmo horário', async () => {
  const primeiro = await voluntarioAprovado('a@teste.local');
  const segundo = await voluntarioAprovado('b@teste.local');

  await publicar(primeiro.agente, dadosHorario()).expect(302);
  await publicar(segundo.agente, dadosHorario()).expect(302);

  assert.equal(await Horario.count(), 2);
});

test('RF-06: link sem https:// é recusado', async () => {
  const { agente } = await voluntarioAprovado();

  for (const linkSala of ['http://meet.google.com/abc', 'meet.google.com/abc', 'javascript:alert(1)', '']) {
    const resposta = await publicar(agente, dadosHorario({ linkSala })).expect(422);
    assert.match(resposta.text, /começando com https:\/\//);
  }
  assert.equal(await Horario.count(), 0);
});

test('RF-06: disciplina que o voluntário não ensina é recusada', async () => {
  const { agente } = await voluntarioAprovado();

  const resposta = await publicar(agente, dadosHorario({ disciplinaId: PORTUGUES })).expect(422);

  assert.match(resposta.text, /disciplinas que você ensina/);
});

test('RF-06: duração fora da lista é recusada', async () => {
  const { agente } = await voluntarioAprovado();

  const resposta = await publicar(agente, dadosHorario({ duracaoMin: '600' })).expect(422);

  assert.match(resposta.text, /Escolha a duração na lista/);
});

test('RF-06: o voluntário remove um horário livre', async () => {
  const { agente } = await voluntarioAprovado();
  await publicar(agente, dadosHorario()).expect(302);
  const horario = await Horario.findOne();

  await agente.post(`/voluntario/horarios/${horario.id}/remover`).expect(302);

  await horario.reload();
  assert.equal(horario.ativo, false);
  const pagina = await agente.get('/voluntario/horarios');
  assert.match(pagina.text, /Horário removido/);
  assert.match(pagina.text, /ainda não tem horários publicados/);
});

test('RF-06: horário reservado não pode ser removido', async () => {
  const { agente } = await voluntarioAprovado();
  await publicar(agente, dadosHorario()).expect(302);
  const horario = await Horario.findOne();
  const aluno = await criarAluno();
  await Sessao.create({ horarioId: horario.id, alunoId: aluno.id });

  await agente.post(`/voluntario/horarios/${horario.id}/remover`).expect(302);

  await horario.reload();
  assert.equal(horario.ativo, true);
  const pagina = await agente.get('/voluntario/horarios');
  assert.match(pagina.text, /já foi reservado por um aluno/);
  assert.match(pagina.text, />Reservado</);
});

test('RF-06: horário de outro voluntário não aparece e não pode ser removido', async () => {
  const dono = await voluntarioAprovado('dono@teste.local');
  const outro = await voluntarioAprovado('outro@teste.local');
  await publicar(dono.agente, dadosHorario()).expect(302);
  const horario = await Horario.findOne();

  const pagina = await outro.agente.get('/voluntario/horarios').expect(200);
  assert.doesNotMatch(pagina.text, /das 14:00 às 15:00/);

  await outro.agente.post(`/voluntario/horarios/${horario.id}/remover`).expect(404);
  await horario.reload();
  assert.equal(horario.ativo, true);
});

test('RF-06: aluno e administrador recebem 403 na área de horários do voluntário', async () => {
  for (const usuario of [await criarAluno(), await criarUsuario('admin')]) {
    const agente = await entrarComo(usuario);
    await agente.get('/voluntario/horarios').expect(403);
    await publicar(agente, dadosHorario()).expect(403);
  }
  assert.equal(await Horario.count(), 0);
});
