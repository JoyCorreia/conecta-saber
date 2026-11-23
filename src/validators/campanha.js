const { body } = require('express-validator');

const MAXIMO = 1000000000;

// Campos do formulário da campanha, na ordem em que aparecem na tela.
const CAMPOS = [
  { nome: 'alcanceAtual', rotulo: 'Alcance atual nas redes sociais' },
  { nome: 'metaVoluntarios', rotulo: 'Meta de voluntários aprovados' },
  { nome: 'metaAlunos', rotulo: 'Meta de alunos atendidos' },
  { nome: 'metaSessoes', rotulo: 'Meta de sessões realizadas' },
  { nome: 'metaAlcance', rotulo: 'Meta de alcance nas redes sociais' },
];

// RF-11. Só dígitos: recusa negativo, decimal, vazio e números com separador de milhar.
const regrasCampanha = CAMPOS.map(({ nome }) => body(nome)
  .trim()
  .notEmpty().withMessage('Informe um número.')
  .bail()
  .matches(/^\d+$/).withMessage('Informe um número inteiro, sem sinal, pontos ou vírgulas.')
  .bail()
  .isInt({ max: MAXIMO }).withMessage('O valor pode ser no máximo 1.000.000.000.'));

module.exports = { CAMPOS, MAXIMO, regrasCampanha };
