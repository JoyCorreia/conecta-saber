// Erro de regra de negócio ligado a campos do formulário, no formato { campo: mensagem }.
class ErroValidacao extends Error {
  constructor(erros) {
    super('Dados inválidos.');
    this.name = 'ErroValidacao';
    this.erros = erros;
  }
}

module.exports = { ErroValidacao };
