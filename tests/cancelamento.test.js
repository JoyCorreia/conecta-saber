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

let voluntario;
let aluno;

beforeEach(async () => {
  voluntario = await criarVoluntario({ nome: 'Laura', email: 'laura@teste.local', status: 'aprovado', disciplinas: [1] });
  aluno = await criarAluno({ nome: 'Nina', email: 'nina@teste.local' });
});

async function sessaoAgendada({ dias = 3, hora = '14:00', dono = voluntario } = {}) {
  const horario = await Horario.create({
    voluntarioId: dono.id,
    disciplinaId: 1,
    inicio: interpretarFormulario(daquiA(dias), hora),
    duracaoMin: 60,
    linkSala: 'https://meet.google.com/sala',
  });
  const sessao = await Sessao.create({ horarioId: horario.id, alunoId: aluno.id });
  return { horario, sessao };
}

const cancelar = (agente, sessao) => agente.post(`/sessoes/${sessao.id}/cancelar`);

test('RF-08: o aluno cancela, e o horário volta a ficar livre para outro aluno', async () => {
  const { horario, sessao } = await sessaoAgendada();
  const agente = await entrarComo(aluno);

  await cancelar(agente, sessao).expect(302).expect('Location', '/sessoes');

  await sessao.reload();
  await horario.reload();
  assert.equal(sessao.status, 'cancelada');
  assert.equal(horario.ativo, true);

  const pagina = await agente.get('/sessoes');
  assert.match(pagina.text, /O horário voltou a ficar disponível/);

  const outro = await entrarComo(await criarAluno({ email: 'outro@teste.local' }));
  const busca = await outro.get('/horarios');
  assert.match(busca.text, /das 14:00 às 15:00/);
  await outro.post(`/horarios/${horario.id}/reservar`).expect(302).expect('Location', '/sessoes');
});

test('RF-08: o voluntário cancela, e o horário deixa de ser oferecido', async () => {
  const { horario, sessao } = await sessaoAgendada();
  const agente = await entrarComo(voluntario);

  await cancelar(agente, sessao).expect(302).expect('Location', '/sessoes');

  await sessao.reload();
  await horario.reload();
  assert.equal(sessao.status, 'cancelada');
  assert.equal(horario.ativo, false);

  const pagina = await agente.get('/sessoes');
  assert.match(pagina.text, /O horário deixou de ser oferecido/);

  const busca = await (await entrarComo(await criarAluno({ email: 'outro@teste.local' }))).get('/horarios');
  assert.match(busca.text, /Nenhum horário livre/);
});

test('RF-08: sessão que já começou ou passou não é cancelada', async () => {
  const { horario: ontem, sessao: deOntem } = await sessaoAgendada({ dias: -1 });
  // Começou há 10 minutos e ainda não terminou.
  const emAndamento = await Horario.create({
    voluntarioId: voluntario.id,
    disciplinaId: 1,
    inicio: new Date(Date.now() - 10 * 60000),
    duracaoMin: 60,
    linkSala: 'https://meet.google.com/sala',
  });
  const agora = await Sessao.create({ horarioId: emAndamento.id, alunoId: aluno.id });

  for (const agente of [await entrarComo(aluno), await entrarComo(voluntario)]) {
    for (const sessao of [deOntem, agora]) {
      await cancelar(agente, sessao).expect(302);
    }
    const pagina = await agente.get('/sessoes');
    assert.match(pagina.text, /já começou ou terminou/);
  }

  for (const sessao of [deOntem, agora]) {
    await sessao.reload();
    assert.equal(sessao.status, 'agendada');
  }
  await ontem.reload();
  assert.equal(ontem.ativo, true);
});

test('RF-08: sessão já cancelada ou registrada não é cancelada de novo', async () => {
  const { sessao } = await sessaoAgendada();
  await sessao.update({ status: 'cancelada' });
  const agente = await entrarComo(aluno);

  await cancelar(agente, sessao).expect(302);

  const pagina = await agente.get('/sessoes');
  assert.match(pagina.text, /não está mais agendada/);
});

test('RF-08: quem não participa da sessão recebe 404 e nada muda', async () => {
  const { horario, sessao } = await sessaoAgendada();
  const outroAluno = await criarAluno({ email: 'outro@teste.local' });
  const outroVoluntario = await criarVoluntario({ email: 'marcos@teste.local', status: 'aprovado', disciplinas: [1] });

  for (const usuario of [outroAluno, outroVoluntario]) {
    await cancelar(await entrarComo(usuario), sessao).expect(404);
  }

  await sessao.reload();
  await horario.reload();
  assert.equal(sessao.status, 'agendada');
  assert.equal(horario.ativo, true);
});

test('RF-08: administrador recebe 403, sem login vai para o login, e id inválido dá 404', async () => {
  const { sessao } = await sessaoAgendada();

  await cancelar(await entrarComo(await criarUsuario('admin')), sessao).expect(403);
  await cancelar(request(app), sessao).expect(302).expect('Location', '/login');
  await (await entrarComo(aluno)).post('/sessoes/abc/cancelar').expect(404);
  await (await entrarComo(aluno)).post('/sessoes/999/cancelar').expect(404);

  await sessao.reload();
  assert.equal(sessao.status, 'agendada');
});

test('RF-08: o botão de cancelar aparece só nas sessões futuras agendadas', async () => {
  await sessaoAgendada({ hora: '08:00' });
  const { sessao: cancelada } = await sessaoAgendada({ hora: '10:00' });
  await cancelada.update({ status: 'cancelada' });
  await sessaoAgendada({ dias: -1, hora: '12:00' });

  const pagina = await (await entrarComo(aluno)).get('/sessoes');

  assert.equal((pagina.text.match(/\/cancelar"/g) || []).length, 1);
  assert.match(pagina.text, /data-confirmar="Cancelar esta sessão\? O horário ficará livre/);
});
