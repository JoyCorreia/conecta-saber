const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');
const request = require('supertest');
const app = require('../src/app');
const { Campanha } = require('../src/models');
const { limparBanco, encerrar } = require('./helpers/banco');
const {
  criarUsuario, criarVoluntario, criarAluno, entrarComo,
} = require('./helpers/sessao');

beforeEach(limparBanco);
after(encerrar);

const VALIDOS = {
  alcanceAtual: '1500', metaVoluntarios: '20', metaAlunos: '50', metaSessoes: '80', metaAlcance: '2000',
};

const valoresAtuais = async () => {
  const c = await Campanha.findByPk(1);
  return [c.alcanceAtual, c.metaVoluntarios, c.metaAlunos, c.metaSessoes, c.metaAlcance];
};

const entrarComoAdmin = async () => entrarComo(await criarUsuario('admin'));

test('RF-11: o administrador vê o formulário com os valores atuais', async () => {
  const admin = await entrarComoAdmin();

  const resposta = await admin.get('/admin/campanha').expect(200);

  assert.match(resposta.text, /Alcance e metas/);
  assert.match(resposta.text, /name="metaAlunos"[^>]*value="40"/s);
  assert.match(resposta.text, /name="metaAlcance"[^>]*value="1000"/s);
  assert.match(resposta.text, /name="alcanceAtual"[^>]*value="0"/s);
});

test('RF-11: salvar atualiza alcance e metas, registra a data e reflete no painel', async () => {
  const antes = (await Campanha.findByPk(1)).atualizadoEm;
  const admin = await entrarComoAdmin();

  await admin.post('/admin/campanha').type('form').send(VALIDOS)
    .expect(302).expect('Location', '/admin/campanha');

  assert.deepEqual(await valoresAtuais(), [1500, 20, 50, 80, 2000]);
  assert.ok((await Campanha.findByPk(1)).atualizadoEm > antes);

  const tela = await admin.get('/admin/campanha').expect(200);
  assert.match(tela.text, /Alcance e metas atualizados/);

  const painel = await request(app).get('/').expect(200);
  assert.match(painel.text, />1\.500</);
  assert.match(painel.text, /Meta: 2\.000/);
  assert.match(painel.text, /Meta: 80/);
});

test('RF-11: número negativo é recusado e nada é alterado', async () => {
  const admin = await entrarComoAdmin();

  const resposta = await admin.post('/admin/campanha').type('form')
    .send({ ...VALIDOS, alcanceAtual: '-10', metaSessoes: '-1' })
    .expect(422);

  assert.match(resposta.text, /Nada foi alterado/);
  assert.match(resposta.text, /id="erro-alcanceAtual"/);
  assert.match(resposta.text, /id="erro-metaSessoes"/);
  assert.doesNotMatch(resposta.text, /id="erro-metaAlunos"/);
  assert.match(resposta.text, /name="alcanceAtual"[^>]*value="-10"/s);
  assert.deepEqual(await valoresAtuais(), [0, 15, 40, 60, 1000]);
});

test('RF-11: decimal, vazio, texto e valor acima do limite são recusados', async () => {
  const admin = await entrarComoAdmin();
  const invalidos = ['1.5', '2,5', '', '   ', 'mil', '1000000001'];

  for (const valor of invalidos) {
    const resposta = await admin.post('/admin/campanha').type('form')
      .send({ ...VALIDOS, metaVoluntarios: valor })
      .expect(422);
    assert.match(resposta.text, /id="erro-metaVoluntarios"/, `valor "${valor}" deveria ser recusado`);
  }

  assert.deepEqual(await valoresAtuais(), [0, 15, 40, 60, 1000]);
});

test('RF-11: zero e o limite máximo são aceitos', async () => {
  const admin = await entrarComoAdmin();

  await admin.post('/admin/campanha').type('form')
    .send({ ...VALIDOS, alcanceAtual: '0', metaAlcance: '1000000000' })
    .expect(302);

  const [alcance, , , , meta] = await valoresAtuais();
  assert.equal(alcance, 0);
  assert.equal(meta, 1000000000);
});

test('RF-11: aluno e voluntário recebem 403, e quem não está logado vai para o login', async () => {
  const aluno = await entrarComo(await criarAluno());
  const voluntario = await entrarComo(await criarVoluntario({ status: 'aprovado' }));

  for (const agente of [aluno, voluntario]) {
    await agente.get('/admin/campanha').expect(403);
    await agente.post('/admin/campanha').type('form').send(VALIDOS).expect(403);
  }
  await request(app).get('/admin/campanha').expect(302).expect('Location', '/login');
  await request(app).post('/admin/campanha').type('form').send(VALIDOS).expect(302).expect('Location', '/login');

  assert.deepEqual(await valoresAtuais(), [0, 15, 40, 60, 1000]);
});
