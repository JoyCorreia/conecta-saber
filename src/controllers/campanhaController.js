const { obterIndicadores } = require('../services/indicadoresService');

async function pagina(req, res) {
  res.render('campanha', { titulo: 'Início', indicadores: await obterIndicadores() });
}

module.exports = { pagina };
