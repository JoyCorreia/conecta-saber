const { autenticar, DESTINOS } = require('../services/autenticacaoService');

const CREDENCIAIS_INVALIDAS = 'E-mail ou senha incorretos.';

function formulario(req, res) {
  if (req.session.usuario) return res.redirect(DESTINOS[req.session.usuario.perfil]);
  return res.render('login', { titulo: 'Entrar', valores: {} });
}

// Troca o identificador da sessão antes de guardar dados nela, para que um
// identificador obtido antes do login não sirva depois (fixação de sessão).
function regenerar(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((erro) => (erro ? reject(erro) : resolve()));
  });
}

async function entrar(req, res) {
  const email = (req.body.email || '').trim().toLowerCase();
  const usuario = await autenticar(email, req.body.senha);

  // RF-04: a mesma mensagem para e-mail inexistente e senha errada.
  if (!usuario) {
    return res.status(401).render('login', {
      titulo: 'Entrar', valores: { email }, erro: CREDENCIAIS_INVALIDAS,
    });
  }

  await regenerar(req);
  req.session.usuario = usuario;
  req.session.sucesso = `Olá, ${usuario.nome}!`;
  return res.redirect(DESTINOS[usuario.perfil]);
}

async function sair(req, res) {
  await regenerar(req);
  req.session.sucesso = 'Você saiu da sua conta.';
  res.redirect('/');
}

module.exports = {
  formulario, entrar, sair, CREDENCIAIS_INVALIDAS,
};
