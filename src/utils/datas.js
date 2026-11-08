const { DateTime } = require('luxon');

// RNF-03: o banco guarda instantes (timestamptz). O formulário é interpretado e a
// exibição é feita sempre neste fuso, qualquer que seja o fuso do servidor.
const FUSO = 'America/Sao_Paulo';
const LOCALE = 'pt-BR';

const emBrasilia = (data) => DateTime.fromJSDate(data, { zone: FUSO }).setLocale(LOCALE);

// Converte data ("2026-11-10") e hora ("14:00") digitadas no formulário em um Date.
// Devolve null se a data ou a hora forem inválidas.
function interpretarFormulario(data, hora) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data || '') || !/^\d{2}:\d{2}$/.test(hora || '')) return null;
  const instante = DateTime.fromISO(`${data}T${hora}`, { zone: FUSO });
  return instante.isValid ? instante.toJSDate() : null;
}

// Caminho inverso: os valores que um formulário mostraria para um Date.
function paraFormulario(data) {
  const local = emBrasilia(data);
  return { data: local.toISODate(), hora: local.toFormat('HH:mm') };
}

// Data de hoje em Brasília, no formato do campo de data do HTML.
function hojeNoFormulario() {
  return DateTime.now().setZone(FUSO).toISODate();
}

// "08/11/2026 17:39"
function formatarDataHora(data) {
  return emBrasilia(data).toFormat('dd/LL/yyyy HH:mm');
}

// "terça-feira, 10/11/2026, das 14:00 às 15:00"
function formatarPeriodo(inicio, fim) {
  const de = emBrasilia(inicio);
  return `${de.toFormat('cccc, dd/LL/yyyy')}, das ${de.toFormat('HH:mm')} às ${emBrasilia(fim).toFormat('HH:mm')}`;
}

module.exports = {
  FUSO, interpretarFormulario, paraFormulario, hojeNoFormulario, formatarDataHora, formatarPeriodo,
};
