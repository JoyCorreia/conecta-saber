const sessaoService = require('../services/sessaoService');
const { formatarPeriodo } = require('../utils/datas');

async function minhasSessoes(req, res) {
  const { proximas, historico } = await sessaoService.listarDoUsuario(req.session.usuario);

  res.render('sessoes', {
    titulo: 'Minhas sessões',
    perfil: req.session.usuario.perfil,
    proximas,
    historico,
    rotulos: sessaoService.ROTULOS,
    formatarPeriodo,
  });
}

module.exports = { minhasSessoes };
