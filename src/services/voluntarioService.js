const { Disciplina, Usuario, Voluntario } = require('../models');

const DECISOES = { aprovar: 'aprovado', recusar: 'recusado' };

// RF-05: voluntários aguardando aprovação, do cadastro mais antigo ao mais recente.
function listarPendentes() {
  return Voluntario.findAll({
    where: { status: 'pendente' },
    include: [
      { model: Usuario, as: 'usuario', attributes: ['nome', 'email', 'criadoEm'] },
      { model: Disciplina, as: 'disciplinas', attributes: ['nome'], through: { attributes: [] } },
    ],
    order: [
      [{ model: Usuario, as: 'usuario' }, 'criadoEm', 'ASC'],
      [{ model: Disciplina, as: 'disciplinas' }, 'nome', 'ASC'],
    ],
  });
}

// RF-05: aprova ou recusa um voluntário pendente.
// A condição `status = 'pendente'` fica no próprio UPDATE, então duas decisões
// simultâneas sobre o mesmo voluntário não se sobrepõem.
// Devolve 'avaliado', 'ja-avaliado' ou 'inexistente'.
async function avaliar(usuarioId, acao) {
  const [alterados] = await Voluntario.update(
    { status: DECISOES[acao], avaliadoEm: new Date() },
    { where: { usuarioId, status: 'pendente' } },
  );
  if (alterados === 1) return 'avaliado';
  return (await Voluntario.findByPk(usuarioId)) ? 'ja-avaliado' : 'inexistente';
}

module.exports = { listarPendentes, avaliar, DECISOES };
