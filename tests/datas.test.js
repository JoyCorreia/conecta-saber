const assert = require('node:assert/strict');
const { after, afterEach, beforeEach, test } = require('node:test');
const { Disciplina, Horario } = require('../src/models');
const {
  interpretarFormulario, paraFormulario, formatarDataHora, formatarPeriodo,
} = require('../src/utils/datas');
const { limparBanco, encerrar } = require('./helpers/banco');
const { criarVoluntario } = require('./helpers/sessao');

const fusoOriginal = process.env.TZ;

beforeEach(limparBanco);
afterEach(() => {
  if (fusoOriginal === undefined) delete process.env.TZ;
  else process.env.TZ = fusoOriginal;
});
after(encerrar);

test('RNF-03: o horário digitado é interpretado no fuso de Brasília', () => {
  const inicio = interpretarFormulario('2026-11-10', '14:00');

  assert.equal(inicio.toISOString(), '2026-11-10T17:00:00.000Z');
});

test('RNF-03: ida e volta entre o formulário, o banco e a exibição', async () => {
  const voluntario = await criarVoluntario({ status: 'aprovado' });
  const disciplina = await Disciplina.findOne();

  const criado = await Horario.create({
    voluntarioId: voluntario.id,
    disciplinaId: disciplina.id,
    inicio: interpretarFormulario('2026-11-10', '14:00'),
    duracaoMin: 60,
    linkSala: 'https://meet.google.com/abc-defg-hij',
  });
  const lido = await Horario.findByPk(criado.id);

  assert.deepEqual(paraFormulario(lido.inicio), { data: '2026-11-10', hora: '14:00' });
  assert.equal(formatarDataHora(lido.inicio), '10/11/2026 14:00');
  assert.equal(formatarPeriodo(lido.inicio, lido.fim), 'terça-feira, 10/11/2026, das 14:00 às 15:00');
});

test('RNF-03: o resultado não depende do fuso configurado no servidor', () => {
  // O Render roda em UTC, e o computador de desenvolvimento, no horário de Brasília.
  for (const fuso of ['UTC', 'Asia/Tokyo', 'America/Sao_Paulo']) {
    process.env.TZ = fuso;
    const inicio = interpretarFormulario('2026-11-10', '14:00');

    assert.equal(inicio.toISOString(), '2026-11-10T17:00:00.000Z', fuso);
    assert.equal(formatarDataHora(inicio), '10/11/2026 14:00', fuso);
  }
});

test('RNF-03: horário perto da meia-noite continua no dia certo', () => {
  const inicio = interpretarFormulario('2026-11-10', '23:30');

  assert.equal(inicio.toISOString(), '2026-11-11T02:30:00.000Z');
  assert.deepEqual(paraFormulario(inicio), { data: '2026-11-10', hora: '23:30' });
});

test('RNF-03: data ou hora inválidas resultam em null', () => {
  assert.equal(interpretarFormulario('2026-02-30', '14:00'), null);
  assert.equal(interpretarFormulario('2026-11-10', '25:00'), null);
  assert.equal(interpretarFormulario('10/11/2026', '14:00'), null);
  assert.equal(interpretarFormulario('', ''), null);
  assert.equal(interpretarFormulario(undefined, undefined), null);
});
