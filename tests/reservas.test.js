const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const { DateTime } = require('luxon');
const request = require('supertest');
const app = require('../src/app');
const { Aluno, Horario, Sessao } = require('../src/models');
const { FUSO, interpretarFormulario } = require('../src/utils/datas');
const { limparBanco, encerrar } = require('./helpers/banco');
const {
  criarUsuario, criarVoluntario, criarAluno, entrarComo,
} = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

// Disciplinas criadas pelo helper do banco: 1 = Matemática, 2 = Português.
const MATEMATICA = 1;
const PORTUGUES = 2;
const LINK = 'https://meet.google.com/sala-secreta';
const daquiA = (dias) => DateTime.now().setZone(FUSO).plus({ days: dias }).toISODate();

let voluntario;

beforeEach(async () => {
  voluntario = await criarVoluntario({
    nome: 'Laura Voluntária', email: 'laura@teste.local', status: 'aprovado', disciplinas: [MATEMATICA, PORTUGUES],
  });
});

function criarHorario({
  hora = '14:00', dias = 3, disciplinaId = MATEMATICA, ativo = true,
} = {}) {
  return Horario.create({
    voluntarioId: voluntario.id,
    disciplinaId,
    inicio: interpretarFormulario(daquiA(dias), hora),
    duracaoMin: 60,
    linkSala: LINK,
    ativo,
  });
}

test('RF-07: a busca mostra só os horários livres da disciplina escolhida', async () => {
  await criarHorario({ hora: '08:00' }); // livre
  await criarHorario({ hora: '09:00', disciplinaId: PORTUGUES }); // outra disciplina
  await criarHorario({ hora: '10:00', ativo: false }); // removido
  await criarHorario({ hora: '11:00', dias: -1 }); // já passou
  const reservado = await criarHorario({ hora: '12:00' });
  const cancelado = await criarHorario({ hora: '13:00' });
  const outroAluno = await criarAluno({ email: 'outro@teste.local' });
  await Sessao.create({ horarioId: reservado.id, alunoId: outroAluno.id });
  await Sessao.create({ horarioId: cancelado.id, alunoId: outroAluno.id, status: 'cancelada' });

  const aluno = await entrarComo(await criarAluno());
  const resposta = await aluno.get(`/horarios?disciplina=${MATEMATICA}`).expect(200);

  assert.match(resposta.text, /das 08:00 às 09:00/);
  assert.match(resposta.text, /das 13:00 às 14:00/, 'sessão cancelada libera o horário');
  assert.match(resposta.text, /Com Laura Voluntária/);
  for (const hora of ['09:00', '10:00', '11:00', '12:00']) {
    assert.doesNotMatch(resposta.text, new RegExp(`das ${hora} às`), `o horário das ${hora} não deveria aparecer`);
  }
  assert.match(resposta.text, /2 horários livres/);
});

test('RF-07: sem filtro, a busca mostra os horários livres de todas as disciplinas', async () => {
  await criarHorario({ hora: '08:00' });
  await criarHorario({ hora: '09:00', disciplinaId: PORTUGUES });
  const aluno = await entrarComo(await criarAluno());

  const resposta = await aluno.get('/horarios').expect(200);

  assert.match(resposta.text, /2 horários livres/);
});

async function alunoComInteresse(disciplinas) {
  const usuario = await criarAluno();
  await (await Aluno.findByPk(usuario.id)).setDisciplinas(disciplinas);
  return entrarComo(usuario);
}

test('RF-07 (L4): sem filtro, as disciplinas de interesse do aluno aparecem primeiro', async () => {
  await criarHorario({ hora: '08:00' }); // Matemática, mais cedo
  await criarHorario({ hora: '09:00', disciplinaId: PORTUGUES });
  const aluno = await alunoComInteresse([PORTUGUES]);

  const { text } = await aluno.get('/horarios').expect(200);

  const secaoInteresse = text.indexOf('Nas suas disciplinas de interesse');
  const portugues = text.indexOf('das 09:00 às 10:00');
  const secaoOutras = text.indexOf('Outras disciplinas');
  const matematica = text.indexOf('das 08:00 às 09:00');
  assert.ok(secaoInteresse > -1 && secaoInteresse < portugues, 'Português fica na seção de interesse');
  assert.ok(portugues < secaoOutras && secaoOutras < matematica, 'Matemática fica em "Outras disciplinas"');
  assert.match(text, /2 horários livres/);
});

test('RF-07 (L4): sem horário nas disciplinas de interesse, a tela avisa e mostra as outras', async () => {
  await criarHorario({ hora: '08:00' }); // Matemática
  const aluno = await alunoComInteresse([PORTUGUES]);

  const { text } = await aluno.get('/horarios').expect(200);

  assert.match(text, /Ainda não há horário livre nas suas disciplinas de interesse/);
  assert.match(text, /Outras disciplinas/);
  assert.match(text, /das 08:00 às 09:00/);
});

test('RF-07 (L4): com uma disciplina escolhida, a busca não separa em seções', async () => {
  await criarHorario({ hora: '08:00' });
  const aluno = await alunoComInteresse([PORTUGUES]);

  const { text } = await aluno.get(`/horarios?disciplina=${MATEMATICA}`).expect(200);

  assert.doesNotMatch(text, /Nas suas disciplinas de interesse/);
  assert.match(text, /das 08:00 às 09:00/);
});

test('RF-07: o link da sala não aparece na busca', async () => {
  await criarHorario();
  const aluno = await entrarComo(await criarAluno());

  const resposta = await aluno.get('/horarios').expect(200);

  assert.doesNotMatch(resposta.text, /sala-secreta/);
});

test('RF-07: o aluno reserva um horário livre, que sai da busca', async () => {
  const horario = await criarHorario();
  const usuario = await criarAluno();
  const aluno = await entrarComo(usuario);

  await aluno.post(`/horarios/${horario.id}/reservar`).expect(302).expect('Location', '/sessoes');

  const sessao = await Sessao.findOne();
  assert.equal(sessao.horarioId, horario.id);
  assert.equal(sessao.alunoId, usuario.id);
  assert.equal(sessao.status, 'agendada');

  const busca = await aluno.get('/horarios').expect(200);
  assert.match(busca.text, /Nenhum horário livre/);
});

test('RF-07: duas reservas simultâneas confirmam apenas uma', async () => {
  const horario = await criarHorario();
  const agentes = await Promise.all([
    criarAluno({ email: 'a@teste.local' }).then(entrarComo),
    criarAluno({ email: 'b@teste.local' }).then(entrarComo),
  ]);

  const respostas = await Promise.all(agentes.map((agente) => agente.post(`/horarios/${horario.id}/reservar`)));

  const destinos = respostas.map((r) => r.headers.location).sort();
  assert.deepEqual(destinos, ['/horarios', '/sessoes']);
  assert.equal(await Sessao.count(), 1);
});

test('RF-07: horário já reservado, removido ou passado não pode ser reservado', async () => {
  const reservado = await criarHorario({ hora: '08:00' });
  const removido = await criarHorario({ hora: '09:00', ativo: false });
  const passado = await criarHorario({ hora: '10:00', dias: -1 });
  const outroAluno = await criarAluno({ email: 'outro@teste.local' });
  await Sessao.create({ horarioId: reservado.id, alunoId: outroAluno.id });
  const aluno = await entrarComo(await criarAluno());

  for (const horario of [reservado, removido, passado]) {
    await aluno.post(`/horarios/${horario.id}/reservar`).type('form').send({ disciplina: String(MATEMATICA) })
      .expect(302).expect('Location', `/horarios?disciplina=${MATEMATICA}`);
  }

  assert.equal(await Sessao.count(), 1);
  const busca = await aluno.get('/horarios');
  assert.match(busca.text, /não está mais disponível/);
});

test('RF-07: identificador inválido ou inexistente', async () => {
  const aluno = await entrarComo(await criarAluno());

  await aluno.post('/horarios/abc/reservar').expect(404);
  await aluno.post('/horarios/999/reservar').expect(302).expect('Location', '/horarios');
});

test('RF-07: voluntário e administrador não buscam nem reservam horários', async () => {
  const horario = await criarHorario();

  for (const usuario of [voluntario, await criarUsuario('admin')]) {
    const agente = await entrarComo(usuario);
    await agente.get('/horarios').expect(403);
    await agente.post(`/horarios/${horario.id}/reservar`).expect(403);
  }
  await request(app).get('/horarios').expect(302).expect('Location', '/login');
  assert.equal(await Sessao.count(), 0);
});
