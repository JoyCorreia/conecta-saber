const {
  Aluno, Disciplina, Horario, Sessao, Usuario, Voluntario,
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

module.exports = { listarDoUsuario, situacao, ROTULOS };
