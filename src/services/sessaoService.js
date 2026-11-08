const {
  sequelize, Aluno, Disciplina, Horario, Sessao, Usuario, Voluntario,
} = require('../models');

const ROTULOS = {
  agendada: 'Agendada',
  aguardando: 'Aguardando registro',
  realizada: 'Realizada',
  falta: 'Falta do aluno',
  cancelada: 'Cancelada',
};

// Situação exibida: uma sessão agendada cujo horário já terminou aguarda o registro do voluntário (RF-09).
function situacao(sessao, agora = new Date()) {
  if (sessao.status === 'agendada' && sessao.horario.fim <= agora) return 'aguardando';
  return sessao.status;
}

// RF-07, RF-08, RF-09: sessões do usuário logado, separadas em próximas e histórico.
// O aluno vê as sessões que reservou; o voluntário, as sessões dos próprios horários.
async function listarDoUsuario(usuario) {
  const filtroHorario = usuario.perfil === 'voluntario' ? { voluntarioId: usuario.id } : undefined;
  const filtroSessao = usuario.perfil === 'aluno' ? { alunoId: usuario.id } : undefined;

  const sessoes = await Sessao.findAll({
    where: filtroSessao,
    include: [
      {
        model: Horario,
        as: 'horario',
        required: true,
        where: filtroHorario,
        include: [
          { model: Disciplina, as: 'disciplina' },
          {
            model: Voluntario,
            as: 'voluntario',
            attributes: ['usuarioId'],
            include: [{ model: Usuario, as: 'usuario', attributes: ['nome'] }],
          },
        ],
      },
      {
        model: Aluno,
        as: 'aluno',
        attributes: ['usuarioId'],
        include: [{ model: Usuario, as: 'usuario', attributes: ['nome'] }],
      },
    ],
    order: [[{ model: Horario, as: 'horario' }, 'inicio', 'ASC']],
  });

  const agora = new Date();
  const comSituacao = sessoes.map((sessao) => ({ sessao, situacao: situacao(sessao, agora) }));

  return {
    proximas: comSituacao.filter((s) => s.situacao === 'agendada'),
    // O histórico começa pelas mais recentes.
    historico: comSituacao.filter((s) => s.situacao !== 'agendada').reverse(),
  };
}

// RF-08: cancela uma sessão agendada que ainda não começou.
// Se o aluno cancela, o horário volta a ficar livre; se o voluntário cancela,
// o horário deixa de ser oferecido, na mesma transação.
// O horário é travado antes da sessão, na mesma ordem usada pela reserva e pela
// remoção de horários, para evitar impasse entre transações.
// Devolve 'cancelada', 'passada', 'nao-agendada' ou 'inexistente'.
function cancelar(usuario, sessaoId) {
  return sequelize.transaction(async (transaction) => {
    const encontrada = await Sessao.findByPk(sessaoId, { transaction });
    if (!encontrada) return 'inexistente';

    const horario = await Horario.findByPk(encontrada.horarioId, { lock: transaction.LOCK.UPDATE, transaction });
    const sessao = await Sessao.findByPk(sessaoId, { lock: transaction.LOCK.UPDATE, transaction });

    const participa = usuario.perfil === 'aluno'
      ? sessao.alunoId === usuario.id
      : horario.voluntarioId === usuario.id;
    // Sessão de outra pessoa é tratada como inexistente, sem revelar que ela existe.
    if (!participa) return 'inexistente';

    if (sessao.status !== 'agendada') return 'nao-agendada';
    if (horario.inicio <= new Date()) return 'passada';

    await sessao.update({ status: 'cancelada' }, { transaction });
    if (usuario.perfil === 'voluntario') await horario.update({ ativo: false }, { transaction });
    return 'cancelada';
  });
}

module.exports = {
  listarDoUsuario, situacao, cancelar, ROTULOS,
};
