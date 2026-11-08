const { MemoryStore, rateLimit } = require('express-rate-limit');

const JANELA_MINUTOS = 15;
const MAXIMO_FALHAS = 10;

// Exportado para os testes zerarem a contagem entre um caso e outro.
const armazenamento = new MemoryStore();

// RF-04: limita as tentativas de login que falham, por endereço IP.
const limiteLogin = rateLimit({
  windowMs: JANELA_MINUTOS * 60 * 1000,
  limit: MAXIMO_FALHAS,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  store: armazenamento,
  handler(req, res) {
    res.status(429).render('login', {
      titulo: 'Entrar',
      valores: { email: req.body.email },
      erro: `Muitas tentativas de login. Aguarde ${JANELA_MINUTOS} minutos e tente novamente.`,
    });
  },
});

module.exports = {
  limiteLogin, armazenamento, JANELA_MINUTOS, MAXIMO_FALHAS,
};
