const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const {
  Aluno, Disciplina, Horario, Sessao, Usuario, Voluntario, sequelize,
} = require('../src/models');
const { limparBanco } = require('./helpers/banco');

const INICIO = new Date('2030-03-04T14:00:00Z');

async function criarVoluntario(email = 'vol@teste.local') {
  const usuario = await Usuario.create({
    nome: 'Vol', email, senhaHash: 'x', perfil: 'voluntario',
  });
  return Voluntario.create({ usuarioId: usuario.id, apresentacao: 'Oi', status: 'aprovado' });
}

async function criarAluno(email) {
  const usuario = await Usuario.create({
    nome: 'Aluno', email, senhaHash: 'x', perfil: 'aluno',
  });
  return Aluno.create({ usuarioId: usuario.id, dataNascimento: '2000-01-01', serie: '9º ano' });
}

async function criarHorario(voluntario, inicio = INICIO) {
  const disciplina = await Disciplina.findOne();
  return Horario.create({
    voluntarioId: voluntario.usuarioId,
    disciplinaId: disciplina.id,
    inicio,
    duracaoMin: 60,
    linkSala: 'https://meet.google.com/abc',
  });
}

beforeEach(limparBanco);
after(() => sequelize.close());

test('modelos: associações um-para-um, muitos-para-muitos e um-para-muitos', async () => {
  const voluntario = await criarVoluntario();
  await voluntario.addDisciplina(await Disciplina.findOne());
  const horario = await criarHorario(voluntario);

  const carregado = await Voluntario.findByPk(voluntario.usuarioId, {
    include: ['usuario', 'disciplinas', 'horarios'],
  });

  assert.equal(carregado.usuario.nome, 'Vol');
  assert.equal(carregado.disciplinas.length, 1);
  assert.equal(carregado.horarios[0].id, horario.id);
});

test('modelos: o fim do horário é calculado pela duração', async () => {
  const horario = await criarHorario(await criarVoluntario());

  assert.equal(horario.fim.toISOString(), '2030-03-04T15:00:00.000Z');
});

test('RF-06: o banco recusa horários sobrepostos do mesmo voluntário', async () => {
  const voluntario = await criarVoluntario();
  await criarHorario(voluntario);

  await assert.rejects(
    criarHorario(voluntario, new Date('2030-03-04T14:30:00Z')),
    /horarios_sem_sobreposicao|exclusion/i,
  );
});

test('RF-06: horário removido libera o intervalo, e horário encostado é aceito', async () => {
  const voluntario = await criarVoluntario();
  const horario = await criarHorario(voluntario);

  await criarHorario(voluntario, new Date('2030-03-04T15:00:00Z'));
  await horario.update({ ativo: false });
  await criarHorario(voluntario, INICIO);
});

test('RF-07: reservas simultâneas confirmam apenas uma sessão', async () => {
  const horario = await criarHorario(await criarVoluntario());
  const alunos = await Promise.all([criarAluno('a@teste.local'), criarAluno('b@teste.local')]);

  const resultados = await Promise.allSettled(
    alunos.map((aluno) => Sessao.create({ horarioId: horario.id, alunoId: aluno.usuarioId })),
  );

  assert.equal(resultados.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(await Sessao.count(), 1);
});

test('RF-08: sessão cancelada libera o horário para outra reserva', async () => {
  const horario = await criarHorario(await criarVoluntario());
  const aluno = await criarAluno('a@teste.local');
  const sessao = await Sessao.create({ horarioId: horario.id, alunoId: aluno.usuarioId });

  await sessao.update({ status: 'cancelada' });
  await Sessao.create({ horarioId: horario.id, alunoId: aluno.usuarioId });

  assert.equal(await Sessao.count(), 2);
});
