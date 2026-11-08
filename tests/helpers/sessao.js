const bcrypt = require('bcryptjs');
const request = require('supertest');
const app = require('../../src/app');
const { Usuario, Voluntario } = require('../../src/models');

const SENHA = 'senha-de-teste';

// Custo baixo só para os testes ficarem rápidos; a comparação funciona com qualquer custo.
async function criarUsuario(perfil, { nome = 'Usuária de Teste', email = `${perfil}@teste.local` } = {}) {
  return Usuario.create({
    nome, email, senhaHash: await bcrypt.hash(SENHA, 4), perfil,
  });
}

async function criarVoluntario({ nome, email, status = 'pendente' } = {}) {
  const usuario = await criarUsuario('voluntario', { nome, email });
  await Voluntario.create({ usuarioId: usuario.id, apresentacao: `Apresentação de ${usuario.nome}.`, status });
  return usuario;
}

// Faz login pela rota real e devolve um agente que mantém o cookie de sessão.
async function entrarComo(usuario) {
  const agente = request.agent(app);
  await agente.post('/login').type('form').send({ email: usuario.email, senha: SENHA }).expect(302);
  return agente;
}

module.exports = { criarUsuario, criarVoluntario, entrarComo };
