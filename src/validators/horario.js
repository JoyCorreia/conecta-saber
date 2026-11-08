const { body } = require('express-validator');

// Durações oferecidas no formulário, em minutos.
const DURACOES = [
  { minutos: 30, rotulo: '30 minutos' },
  { minutos: 45, rotulo: '45 minutos' },
  { minutos: 60, rotulo: '1 hora' },
  { minutos: 90, rotulo: '1 hora e 30 minutos' },
  { minutos: 120, rotulo: '2 horas' },
];

// RF-06. Data passada, sobreposição e disciplina são conferidas no service.
const regrasHorario = [
  body('disciplinaId').matches(/^\d+$/).withMessage('Escolha a disciplina.'),
  body('data').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Informe a data.'),
  body('hora').matches(/^\d{2}:\d{2}$/).withMessage('Informe a hora de início.'),
  body('duracaoMin')
    .isIn(DURACOES.map((d) => String(d.minutos))).withMessage('Escolha a duração na lista.'),
  body('linkSala').trim()
    .isURL({ protocols: ['https'], require_protocol: true, require_valid_protocol: true })
    .withMessage('Informe o link da sala começando com https://, por exemplo, um link do Google Meet.')
    .isLength({ max: 500 }).withMessage('O link pode ter no máximo 500 caracteres.'),
];

module.exports = { DURACOES, regrasHorario };
