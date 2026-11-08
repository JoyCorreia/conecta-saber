const { DateTime } = require('luxon');

const FUSO = 'America/Sao_Paulo';

// RNF-03: exibe data e hora no fuso de Brasília, por exemplo "08/11/2026 17:39".
function formatarDataHora(data) {
  return DateTime.fromJSDate(data, { zone: FUSO }).toFormat('dd/LL/yyyy HH:mm');
}

module.exports = { FUSO, formatarDataHora };
