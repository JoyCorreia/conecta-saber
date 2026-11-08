const { Op, UniqueConstraintError } = require('sequelize');
const {
  sequelize, Disciplina, Horario, Sessao, Usuario, Voluntario,
} = require('../models');

// Um horário está livre quando está ativo, ainda não começou e não tem sessão
// diferente de "cancelada" (plano, seção "Estado do horário").
const semReservaAtiva = sequelize.literal(
  "NOT EXISTS (SELECT 1 FROM sessoes s WHERE s.horario_id = \"Horario\".\"id\" AND s.status <> 'cancelada')",
);

// RF-07: horários livres, opcionalmente de uma disciplina, do mais próximo ao mais distante.
// O link da sala não é carregado: ele só aparece para os participantes da sessão.
function listarLivres(disciplinaId) {
  const where = {
    ativo: true,
    inicio: { [Op.gt]: new Date() },
    [Op.and]: [semReservaAtiva],
  };
  if (disciplinaId) where.disciplinaId = disciplinaId;

  return Horario.findAll({
    where,
    attributes: { exclude: ['linkSala'] },
    include: [
      { model: Disciplina, as: 'disciplina' },
      {
        model: Voluntario,
        as: 'voluntario',
        attributes: ['usuarioId'],
        include: [{ model: Usuario, as: 'usuario', attributes: ['nome'] }],
      },
    ],
    order: [['inicio', 'ASC']],
  });
}

// RF-07: reserva um horário livre para o aluno.
// A linha do horário fica travada (FOR UPDATE) até o fim da transação: de duas
// reservas simultâneas, a segunda espera e encontra o horário já reservado.
// O índice único parcial de `sessoes` é a última garantia, caso a trava falhe.
// Devolve { resultado: 'reservado', sessao } ou { resultado: 'indisponivel' }.
async function reservar(alunoId, horarioId) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const horario = await Horario.findOne({
        where: { id: horarioId, ativo: true, inicio: { [Op.gt]: new Date() } },
        lock: transaction.LOCK.UPDATE,
        transaction,
      });
      if (!horario) return { resultado: 'indisponivel' };

      const reservas = await Sessao.count({
        where: { horarioId, status: { [Op.ne]: 'cancelada' } },
        transaction,
      });
      if (reservas > 0) return { resultado: 'indisponivel' };

      const sessao = await Sessao.create({ horarioId, alunoId, status: 'agendada' }, { transaction });
      return { resultado: 'reservado', sessao };
    });
  } catch (erro) {
    if (erro instanceof UniqueConstraintError) return { resultado: 'indisponivel' };
    throw erro;
  }
}

module.exports = { listarLivres, reservar };
