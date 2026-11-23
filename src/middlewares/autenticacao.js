const { acessoNegado } = require('./erros');

// Disponibiliza o usuário logado e as mensagens guardadas na sessão para as views.
// A mensagem é apagada depois de lida, para aparecer uma única vez.
function carregarUsuario(req, res, next) {
  res.locals.usuario = req.session.usuario ?? null;
  res.locals.caminhoAtual = req.path;
  res.locals.sucesso = req.session.sucesso ?? null;
  res.locals.erro = req.session.erro ?? null;
  delete req.session.sucesso;
  delete req.session.erro;
  next();
}

// RF-04: rotas restritas exigem login.
function exigirLogin(req, res, next) {
  if (req.session.usuario) return next();
  req.session.erro = 'Entre com seu e-mail e senha para continuar.';
  return res.redirect('/login');
}

// RF-04: cada perfil só acessa as próprias áreas.
function exigirPerfil(...perfis) {
  return [
    exigirLogin,
    (req, res, next) => (perfis.includes(req.session.usuario.perfil) ? next() : acessoNegado(req, res)),
  ];
}

module.exports = { carregarUsuario, exigirLogin, exigirPerfil };
