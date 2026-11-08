const { body } = require('express-validator');
const { DateTime } = require('luxon');
const { FUSO } = require('../utils/datas');

const SERIES = [
  '1º ano do Ensino Fundamental',
  '2º ano do Ensino Fundamental',
  '3º ano do Ensino Fundamental',
  '4º ano do Ensino Fundamental',
  '5º ano do Ensino Fundamental',
  '6º ano do Ensino Fundamental',
  '7º ano do Ensino Fundamental',
  '8º ano do Ensino Fundamental',
  '9º ano do Ensino Fundamental',
  '1ª série do Ensino Médio',
  '2ª série do Ensino Médio',
  '3ª série do Ensino Médio',
  'EJA (Educação de Jovens e Adultos)',
];

// Campos comuns aos cadastros de aluno e de voluntário.
const camposConta = [
  body('nome').trim()
    .isLength({ min: 2, max: 120 }).withMessage('Informe o nome completo, com 2 a 120 caracteres.'),
  body('email').trim().toLowerCase()
    .isEmail().withMessage('Informe um e-mail válido.')
    .isLength({ max: 160 }).withMessage('O e-mail pode ter no máximo 160 caracteres.'),
  // O bcrypt considera apenas os primeiros 72 bytes da senha.
  body('senha')
    .isLength({ min: 8, max: 72 }).withMessage('A senha deve ter entre 8 e 72 caracteres.'),
  body('confirmacaoSenha')
    .custom((valor, { req }) => valor === req.body.senha).withMessage('A confirmação não confere com a senha.'),
  body('disciplinas')
    .customSanitizer((valor) => [].concat(valor ?? []))
    .custom((ids) => ids.length > 0 && ids.every((id) => /^\d+$/.test(id)))
    .withMessage('Escolha pelo menos uma disciplina.'),
];

// RF-02. A obrigatoriedade dos dados do responsável depende da idade e fica no service.
const regrasAluno = [
  ...camposConta,
  body('dataNascimento')
    .isISO8601({ strict: true }).withMessage('Informe a data de nascimento.')
    .bail()
    .custom((valor) => {
      const data = DateTime.fromISO(valor, { zone: FUSO });
      return data.year >= 1900 && data <= DateTime.now().setZone(FUSO);
    }).withMessage('Informe uma data de nascimento válida.'),
  body('serie').isIn(SERIES).withMessage('Escolha a série na lista.'),
  body('responsavelNome').trim()
    .optional({ values: 'falsy' })
    .isLength({ min: 2, max: 120 }).withMessage('Informe o nome do responsável, com 2 a 120 caracteres.'),
  body('responsavelEmail').trim().toLowerCase()
    .optional({ values: 'falsy' })
    .isEmail().withMessage('Informe um e-mail válido para o responsável.')
    .isLength({ max: 160 }).withMessage('O e-mail pode ter no máximo 160 caracteres.'),
];

// RF-03.
const regrasVoluntario = [
  ...camposConta,
  body('apresentacao').trim()
    .isLength({ min: 30, max: 1000 })
    .withMessage('Escreva uma apresentação de 30 a 1.000 caracteres.'),
];

module.exports = {
  SERIES, camposConta, regrasAluno, regrasVoluntario,
};
