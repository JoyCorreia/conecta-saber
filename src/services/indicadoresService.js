const { Campanha, Sessao, Voluntario } = require('../models');

function indicador(nome, valor, meta) {
  const percentual = meta > 0 ? Math.min(Math.round((valor / meta) * 100), 100) : 0;
  return { nome, valor, meta, percentual };
}

async function obterIndicadores() {
  const [campanha, voluntarios, alunos, sessoes] = await Promise.all([
    Campanha.findByPk(1),
    Voluntario.count({ where: { status: 'aprovado' } }),
    Sessao.count({ where: { status: 'realizada' }, distinct: true, col: 'aluno_id' }),
    Sessao.count({ where: { status: 'realizada' } }),
  ]);

  return [
    indicador('Voluntários aprovados', voluntarios, campanha.metaVoluntarios),
    indicador('Alunos atendidos', alunos, campanha.metaAlunos),
    indicador('Sessões realizadas', sessoes, campanha.metaSessoes),
    indicador('Alcance nas redes sociais', campanha.alcanceAtual, campanha.metaAlcance),
  ];
}

module.exports = { obterIndicadores };
