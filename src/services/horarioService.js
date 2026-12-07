const { Op } = require('sequelize');
const {
  sequelize, Disciplina, Horario, Sessao, Voluntario,
} = require('../models');
const { ErroAcesso, ErroValidacao } = require('./erros');
const { interpretarFormulario } = require('../utils/datas');

const VIOLACAO_DE_EXCLUSAO = '23P01';

const MENSAGENS_STATUS = {
  pendente: 'Seu cadastro ainda está em análise pela equipe. Assim que for aprovado, o formulário para publicar horários aparece nesta página.',
  recusado: 'Seu cadastro não foi aprovado, por isso não é possível publicar horários.',
};

// O status é lido do banco a cada ação, não da sessão, para valer logo após a aprovação ou recusa.
function carregarVoluntario(usuarioId) {
  return Voluntario.findByPk(usuarioId, {
    include: [{ model: Disciplina, as: 'disciplinas', through: { attributes: [] } }],
    order: [[{ model: Disciplina, as: 'disciplinas' }, 'nome', 'ASC']],
  });
}

// Horários ativos que ainda não terminaram, com a indicação de reserva.
function listarDoVoluntario(voluntarioId) {
  return Horario.findAll({
    where: { voluntarioId, ativo: true, fim: { [Op.gt]: new Date() } },
    include: [
      { model: Disciplina, as: 'disciplina' },
      {
        model: Sessao, as: 'sessoes', required: false, where: { status: { [Op.ne]: 'cancelada' } },
      },
    ],
    order: [['inicio', 'ASC']],
  });
}

// RF-06: publica um horário. Só voluntários aprovados publicam (RF-03, RF-05).
async function publicar(voluntarioId, dados) {
  const voluntario = await carregarVoluntario(voluntarioId);
  if (voluntario.status !== 'aprovado') throw new ErroAcesso(MENSAGENS_STATUS[voluntario.status]);

  const erros = {};
  const disciplinaId = Number(dados.disciplinaId);
  if (!voluntario.disciplinas.some((d) => d.id === disciplinaId)) {
    erros.disciplinaId = 'Escolha uma das disciplinas que você ensina.';
  }

  const inicio = interpretarFormulario(dados.data, dados.hora);
  if (!inicio) erros.data = 'Informe uma data e uma hora válidas.';
  else if (inicio <= new Date()) erros.data = 'Escolha uma data e uma hora que ainda não passaram.';

  if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);

  try {
    return await Horario.create({
      voluntarioId, disciplinaId, inicio, duracaoMin: Number(dados.duracaoMin), linkSala: dados.linkSala,
    });
  } catch (erro) {
    // A restrição EXCLUDE do banco impede dois horários ativos sobrepostos do mesmo voluntário.
    if (erro.parent?.code === VIOLACAO_DE_EXCLUSAO) {
      throw new ErroValidacao({ data: 'Este horário se sobrepõe a outro horário seu. Escolha outro início ou duração.' });
    }
    throw erro;
  }
}

// RF-06: remove um horário do próprio voluntário que ainda não foi reservado.
// A linha do horário fica travada durante a transação, para que uma reserva
// feita no mesmo instante espere e encontre o horário já inativo.
// Devolve 'removido', 'reservado' ou 'inexistente'.
function remover(voluntarioId, horarioId) {
  return sequelize.transaction(async (transaction) => {
    const horario = await Horario.findOne({
      where: { id: horarioId, voluntarioId, ativo: true },
      lock: transaction.LOCK.UPDATE,
      transaction,
    });
    if (!horario) return 'inexistente';

    const reservas = await Sessao.count({
      where: { horarioId, status: { [Op.ne]: 'cancelada' } },
      transaction,
    });
    if (reservas > 0) return 'reservado';

    await horario.update({ ativo: false }, { transaction });
    return 'removido';
  });
}

module.exports = {
  carregarVoluntario, listarDoVoluntario, publicar, remover, MENSAGENS_STATUS,
};
