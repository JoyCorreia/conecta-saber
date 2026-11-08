const { validationResult } = require('express-validator');
const { Disciplina } = require('../models');
const cadastroService = require('../services/cadastroService');
const { ErroValidacao } = require('../services/erros');
const { SERIES } = require('../validators/cadastro');

async function renderizarAluno(res, { valores = {}, erros = {} } = {}) {
  if (Object.keys(erros).length > 0) {
    res.status(422);
    res.locals.erro = 'Não foi possível concluir o cadastro. Confira os campos destacados.';
  }
  res.render('cadastro-aluno', {
    titulo: 'Cadastro de aluno',
    disciplinas: await Disciplina.findAll({ order: [['nome', 'ASC']] }),
    series: SERIES,
    hoje: new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }),
    valores,
    erros,
  });
}

// Devolve ao formulário o que foi digitado, menos as senhas.
function valoresDigitados(body) {
  const { senha, confirmacaoSenha, ...valores } = body;
  return valores;
}

function formularioAluno(req, res) {
  return renderizarAluno(res);
}

async function cadastrarAluno(req, res) {
  const resultado = validationResult(req);
  const valores = valoresDigitados(req.body);

  if (!resultado.isEmpty()) {
    const erros = Object.fromEntries(Object.entries(resultado.mapped()).map(([campo, e]) => [campo, e.msg]));
    return renderizarAluno(res, { valores, erros });
  }

  try {
    await cadastroService.cadastrarAluno(req.body);
  } catch (erro) {
    if (erro instanceof ErroValidacao) return renderizarAluno(res, { valores, erros: erro.erros });
    throw erro;
  }

  req.session.sucesso = 'Cadastro concluído! Agora entre com seu e-mail e senha.';
  return res.redirect('/login');
}

module.exports = { formularioAluno, cadastrarAluno };
