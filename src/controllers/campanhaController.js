const { Disciplina } = require('../models');
const { obterIndicadores } = require('../services/indicadoresService');

async function pagina(req, res) {
  const [indicadores, disciplinas] = await Promise.all([
    obterIndicadores(),
    // RF-01 (correção L11): a página lista as disciplinas reais, não só exemplos.
    Disciplina.findAll({ attributes: ['nome'], order: [['nome', 'ASC']] }),
  ]);
  res.render('campanha', { titulo: 'Início', indicadores, disciplinas });
}

module.exports = { pagina };
