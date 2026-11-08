// Erro de regra de negócio ligado a campos do formulário, no formato { campo: mensagem }.
class ErroValidacao extends Error {
  constructor(erros) {
    super('Dados inválidos.');
    this.name = 'ErroValidacao';
    this.erros = erros;
  }
}

// A ação existe para o perfil, mas não está liberada para este usuário (por exemplo, voluntário não aprovado).
class ErroAcesso extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroAcesso';
  }
}

module.exports = { ErroValidacao, ErroAcesso };
