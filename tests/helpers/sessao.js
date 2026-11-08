const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../../src/app');
const { Aluno, Usuario, Voluntario } = require('../../src/models');

const SENHA = 'senha-de-teste';

// Custo baixo só para os testes ficarem rápidos; a comparação funciona com qualquer custo.
async function criarUsuario(perfil, { nome = 'Usuária de Teste', email = `${perfil}@teste.local` } = {}) {
  return Usuario.create({
    nome, email, senhaHash: await bcrypt.hash(SENHA, 4), perfil,
  });
}

async function criarVoluntario({
  nome, email, status = 'pendente', disciplinas = [],
} = {}) {
  const usuario = await criarUsuario('voluntario', { nome, email });
  const voluntario = await Voluntario.create({
    usuarioId: usuario.id, apresentacao: `Apresentação de ${usuario.nome}.`, status,
  });
  if (disciplinas.length > 0) await voluntario.setDisciplinas(disciplinas);
  return usuario;
}

async function criarAluno({ nome, email } = {}) {
  const usuario = await criarUsuario('aluno', { nome, email });
  await Aluno.create({ usuarioId: usuario.id, dataNascimento: '2000-01-01', serie: 'EJA (Educação de Jovens e Adultos)' });
  return usuario;
}

// Faz login pela rota real e devolve um agente que mantém o cookie de sessão.
async function entrarComo(usuario) {
  const agente = request.agent(app);
  await agente.post('/login').type('form').send({ email: usuario.email, senha: SENHA }).expect(302);
  return agente;
}

module.exports = {
  criarUsuario, criarVoluntario, criarAluno, entrarComo,
};
