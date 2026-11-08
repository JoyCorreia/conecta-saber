function paginaNaoEncontrada(req, res) {
  res.status(404).render('erro', {
    titulo: 'Página não encontrada',
    mensagem: 'A página que você procura não existe ou foi movida.',
  });
}

function acessoNegado(req, res) {
  res.status(403).render('erro', {
    titulo: 'Acesso negado',
    mensagem: 'Esta área não está disponível para o seu perfil.',
  });
}

// O Express só reconhece um tratador de erros com quatro parâmetros.
// eslint-disable-next-line no-unused-vars
function erroInterno(erro, req, res, next) {
  console.error(erro);
  res.status(500).render('erro', {
    titulo: 'Algo deu errado',
    mensagem: 'Não foi possível concluir a operação. Tente novamente em alguns instantes.',
  });
}

module.exports = { paginaNaoEncontrada, acessoNegado, erroInterno };
