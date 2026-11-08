const { validationResult } = require('express-validator');
const { Disciplina } = require('../models');
const cadastroService = require('../services/cadastroService');
const { ErroValidacao } = require('../services/erros');
const { SERIES } = require('../validators/cadastro');
const { hojeNoFormulario } = require('../utils/datas');

const FORMULARIOS = {
  aluno: {
    view: 'cadastro-aluno',
    titulo: 'Cadastro de aluno',
    cadastrar: cadastroService.cadastrarAluno,
    sucesso: 'Cadastro concluído! Agora entre com seu e-mail e senha.',
  },
  voluntario: {
    view: 'cadastro-voluntario',
    titulo: 'Cadastro de voluntário',
    cadastrar: cadastroService.cadastrarVoluntario,
    sucesso: 'Cadastro recebido! A equipe vai analisar seu perfil antes de você publicar horários. '
      + 'Enquanto isso, você já pode entrar com seu e-mail e senha.',
  },
};

async function renderizar(res, tipo, { valores = {}, erros = {} } = {}) {
  if (Object.keys(erros).length > 0) {
    res.status(422);
    res.locals.erro = 'Não foi possível concluir o cadastro. Confira os campos destacados.';
  }
  res.render(FORMULARIOS[tipo].view, {
    titulo: FORMULARIOS[tipo].titulo,
    disciplinas: await Disciplina.findAll({ order: [['nome', 'ASC']] }),
    series: SERIES,
    hoje: hojeNoFormulario(),
    valores,
    erros,
  });
}

// Devolve ao formulário o que foi digitado, menos as senhas.
function valoresDigitados(body) {
  const { senha, confirmacaoSenha, ...valores } = body;
  return valores;
}

function formulario(tipo) {
  return (req, res) => renderizar(res, tipo);
}

function cadastrar(tipo) {
  return async (req, res) => {
    const resultado = validationResult(req);
    const valores = valoresDigitados(req.body);

    if (!resultado.isEmpty()) {
      const erros = Object.fromEntries(Object.entries(resultado.mapped()).map(([campo, e]) => [campo, e.msg]));
      return renderizar(res, tipo, { valores, erros });
    }

    try {
      await FORMULARIOS[tipo].cadastrar(req.body);
    } catch (erro) {
      if (erro instanceof ErroValidacao) return renderizar(res, tipo, { valores, erros: erro.erros });
      throw erro;
    }

    req.session.sucesso = FORMULARIOS[tipo].sucesso;
    return res.redirect('/login');
  };
}

module.exports = { formulario, cadastrar };
