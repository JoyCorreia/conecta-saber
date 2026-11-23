const { validationResult } = require('express-validator');
const voluntarioService = require('../services/voluntarioService');
const campanhaService = require('../services/campanhaService');
const { CAMPOS } = require('../validators/campanha');
const { Usuario } = require('../models');
const { paginaNaoEncontrada } = require('../middlewares/erros');
const { formatarDataHora } = require('../utils/datas');

async function voluntariosPendentes(req, res) {
  res.render('admin-voluntarios', {
    titulo: 'Voluntários pendentes',
    pendentes: await voluntarioService.listarPendentes(),
    formatarDataHora,
  });
}

function avaliarVoluntario(acao) {
  return async (req, res) => {
    if (!/^\d+$/.test(req.params.id)) return paginaNaoEncontrada(req, res);
    const id = Number(req.params.id);

    const resultado = await voluntarioService.avaliar(id, acao);
    if (resultado === 'inexistente') return paginaNaoEncontrada(req, res);

    const { nome } = await Usuario.findByPk(id, { attributes: ['nome'] });
    if (resultado === 'ja-avaliado') {
      req.session.erro = `O cadastro de ${nome} já tinha sido avaliado e não foi alterado.`;
    } else {
      req.session.sucesso = `Cadastro de ${nome} ${voluntarioService.DECISOES[acao]}.`;
    }
    return res.redirect('/admin/voluntarios');
  };
}

// RF-11: alcance e metas da campanha.
async function renderizarCampanha(req, res, { valores, erros = {} } = {}) {
  const campanha = await campanhaService.obter();
  if (Object.keys(erros).length > 0) {
    res.status(422);
    res.locals.erro = 'Nada foi alterado. Confira os campos destacados.';
  }
  res.render('admin-campanha', {
    titulo: 'Campanha',
    campos: CAMPOS,
    valores: valores ?? campanha.get({ plain: true }),
    atualizadoEm: campanha.atualizadoEm,
    erros,
    formatarDataHora,
  });
}

function campanha(req, res) {
  return renderizarCampanha(req, res);
}

async function atualizarCampanha(req, res) {
  const resultado = validationResult(req);
  if (!resultado.isEmpty()) {
    const erros = Object.fromEntries(Object.entries(resultado.mapped()).map(([campo, e]) => [campo, e.msg]));
    return renderizarCampanha(req, res, { valores: req.body, erros });
  }

  await campanhaService.atualizar(req.body);
  req.session.sucesso = 'Alcance e metas atualizados. O painel da página inicial já mostra os novos valores.';
  return res.redirect('/admin/campanha');
}

module.exports = {
  voluntariosPendentes, avaliarVoluntario, campanha, atualizarCampanha,
};
