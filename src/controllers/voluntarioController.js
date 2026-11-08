const { validationResult } = require('express-validator');
const horarioService = require('../services/horarioService');
const { ErroAcesso, ErroValidacao } = require('../services/erros');
const { paginaNaoEncontrada } = require('../middlewares/erros');
const { DURACOES } = require('../validators/horario');
const { formatarPeriodo, hojeNoFormulario } = require('../utils/datas');

async function renderizar(req, res, { valores = {}, erros = {}, status } = {}) {
  const voluntarioId = req.session.usuario.id;
  const voluntario = await horarioService.carregarVoluntario(voluntarioId);

  if (status) res.status(status);
  else if (Object.keys(erros).length > 0) {
    res.status(422);
    res.locals.erro = 'Não foi possível publicar o horário. Confira os campos destacados.';
  }

  res.render('voluntario-horarios', {
    titulo: 'Meus horários',
    voluntario,
    avisoStatus: horarioService.MENSAGENS_STATUS[voluntario.status],
    horarios: voluntario.status === 'aprovado' ? await horarioService.listarDoVoluntario(voluntarioId) : [],
    duracoes: DURACOES,
    hoje: hojeNoFormulario(),
    formatarPeriodo,
    valores,
    erros,
  });
}

function pagina(req, res) {
  return renderizar(req, res);
}

function negarPublicacao(req, res, mensagem) {
  res.locals.erro = mensagem;
  return renderizar(req, res, { status: 403 });
}

async function publicar(req, res) {
  // Voluntário não aprovado recebe 403 antes de qualquer validação de campos.
  const { status } = await horarioService.carregarVoluntario(req.session.usuario.id);
  if (status !== 'aprovado') return negarPublicacao(req, res, horarioService.MENSAGENS_STATUS[status]);

  const resultado = validationResult(req);
  const valores = req.body;

  if (!resultado.isEmpty()) {
    const erros = Object.fromEntries(Object.entries(resultado.mapped()).map(([campo, e]) => [campo, e.msg]));
    return renderizar(req, res, { valores, erros });
  }

  let horario;
  try {
    horario = await horarioService.publicar(req.session.usuario.id, req.body);
  } catch (erro) {
    if (erro instanceof ErroValidacao) return renderizar(req, res, { valores, erros: erro.erros });
    if (erro instanceof ErroAcesso) return negarPublicacao(req, res, erro.message);
    throw erro;
  }

  req.session.sucesso = `Horário publicado: ${formatarPeriodo(horario.inicio, horario.fim)}.`;
  return res.redirect('/voluntario/horarios');
}

async function remover(req, res) {
  if (!/^\d+$/.test(req.params.id)) return paginaNaoEncontrada(req, res);

  const resultado = await horarioService.remover(req.session.usuario.id, Number(req.params.id));
  // Horário de outro voluntário é tratado como inexistente, sem revelar que ele existe.
  if (resultado === 'inexistente') return paginaNaoEncontrada(req, res);

  if (resultado === 'reservado') {
    req.session.erro = 'Este horário já foi reservado por um aluno e não pode ser removido. '
      + 'Para desmarcar, cancele a sessão em "Minhas sessões".';
  } else {
    req.session.sucesso = 'Horário removido.';
  }
  return res.redirect('/voluntario/horarios');
}

module.exports = { pagina, publicar, remover };
