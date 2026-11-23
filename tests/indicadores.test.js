const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');
const { Campanha, Horario, Sessao } = require('../src/models');
const { obterIndicadores } = require('../src/services/indicadoresService');
const { limparBanco, encerrar } = require('./helpers/banco');
const { criarVoluntario, criarAluno } = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

const HORA = 3600000;
let horasAtras = 0;

beforeEach(() => { horasAtras = 0; });

// Cada sessão usa um horário próprio, duas horas antes do anterior, para não haver sobreposição.
async function sessao(voluntario, aluno, status) {
  horasAtras += 2;
  const horario = await Horario.create({
    voluntarioId: voluntario.id,
    disciplinaId: 1,
    inicio: new Date(Date.now() - horasAtras * HORA),
    duracaoMin: 60,
    linkSala: 'https://meet.google.com/sala',
  });
  return Sessao.create({ horarioId: horario.id, alunoId: aluno.id, status });
}

const porNome = (indicadores) => Object.fromEntries(indicadores.map((i) => [i.nome, i]));

test('RF-10: sem dados, o painel mostra zero em tudo e as metas iniciais', async () => {
  const indicadores = porNome(await obterIndicadores());

  assert.deepEqual(
    Object.values(indicadores).map(({ valor, meta }) => [valor, meta]),
    [[0, 15], [0, 40], [0, 60], [0, 1000]],
  );
});

test('RF-10: só voluntários aprovados contam', async () => {
  await criarVoluntario({ email: 'aprovado@teste.local', status: 'aprovado' });
  await criarVoluntario({ email: 'pendente@teste.local', status: 'pendente' });
  await criarVoluntario({ email: 'recusado@teste.local', status: 'recusado' });

  const indicadores = porNome(await obterIndicadores());

  assert.equal(indicadores['Voluntários aprovados'].valor, 1);
});

test('RF-10: aluno com várias sessões realizadas conta uma vez; falta, cancelada e agendada não contam', async () => {
  const voluntario = await criarVoluntario({ email: 'laura@teste.local', status: 'aprovado' });
  const nina = await criarAluno({ email: 'nina@teste.local' });
  const theo = await criarAluno({ email: 'theo@teste.local' });
  const bia = await criarAluno({ email: 'bia@teste.local' });

  await sessao(voluntario, nina, 'realizada');
  await sessao(voluntario, nina, 'realizada');
  await sessao(voluntario, nina, 'realizada');
  await sessao(voluntario, theo, 'realizada');
  await sessao(voluntario, theo, 'falta');
  await sessao(voluntario, bia, 'falta');
  await sessao(voluntario, bia, 'cancelada');
  await sessao(voluntario, bia, 'agendada');

  const indicadores = porNome(await obterIndicadores());

  assert.equal(indicadores['Alunos atendidos'].valor, 2);
  assert.equal(indicadores['Sessões realizadas'].valor, 4);
});

test('RF-10: o alcance e as metas vêm da campanha, e o percentual para em 100%', async () => {
  await Campanha.update({ alcanceAtual: 2500, metaAlcance: 1000, metaVoluntarios: 4 }, { where: { id: 1 } });
  await criarVoluntario({ email: 'aprovado@teste.local', status: 'aprovado' });

  const indicadores = porNome(await obterIndicadores());

  assert.deepEqual(indicadores['Alcance nas redes sociais'], {
    nome: 'Alcance nas redes sociais', valor: 2500, meta: 1000, percentual: 100,
  });
  assert.equal(indicadores['Voluntários aprovados'].percentual, 25);
});

test('RF-10: o painel público mostra apenas números agregados, sem nomes nem e-mails', async () => {
  const voluntario = await criarVoluntario({ nome: 'Laura Voluntária', email: 'laura@teste.local', status: 'aprovado' });
  const aluno = await criarAluno({ nome: 'Nina Aluna', email: 'nina@teste.local' });
  await sessao(voluntario, aluno, 'realizada');

  const resposta = await request(app).get('/').expect(200);

  assert.match(resposta.text, /Alunos atendidos[\s\S]*?>1<[\s\S]*?Meta: 40/);
  assert.match(resposta.text, /Sessões realizadas[\s\S]*?>1<[\s\S]*?Meta: 60/);
  assert.doesNotMatch(resposta.text, /Laura Voluntária|Nina Aluna|laura@teste|nina@teste/);
});
