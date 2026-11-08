const bcrypt = require('bcryptjs');
const { Usuario } = require('../models');
const { CUSTO_HASH } = require('./cadastroService');

// Comparado quando o e-mail não existe, para a resposta levar o mesmo tempo
// e não revelar quais e-mails estão cadastrados.
const HASH_FICTICIO = bcrypt.hashSync('senha-que-ninguem-usa', CUSTO_HASH);

// Página inicial de cada perfil depois do login.
const DESTINOS = {
  aluno: '/horarios',
  voluntario: '/voluntario/horarios',
  admin: '/admin/voluntarios',
};

// RF-04: devolve os dados guardados na sessão, ou null se as credenciais forem inválidas.
async function autenticar(email, senha) {
  const usuario = email ? await Usuario.findOne({ where: { email } }) : null;
  const senhaConfere = await bcrypt.compare(senha || '', usuario ? usuario.senhaHash : HASH_FICTICIO);

  if (!usuario || !senhaConfere) return null;
  return { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil };
}

module.exports = { autenticar, DESTINOS };
