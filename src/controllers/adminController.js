const voluntarioService = require('../services/voluntarioService');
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

module.exports = { voluntariosPendentes, avaliarVoluntario };
