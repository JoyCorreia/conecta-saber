const { Campanha } = require('../models');
const { CAMPOS } = require('../validators/campanha');

function obter() {
  return Campanha.findByPk(1);
}

// RF-11: recebe os valores já validados e registra a data da atualização.
async function atualizar(dados) {
  const valores = Object.fromEntries(CAMPOS.map(({ nome }) => [nome, Number(dados[nome])]));
  const campanha = await obter();
  return campanha.update({ ...valores, atualizadoEm: new Date() });
}

module.exports = { obter, atualizar };
