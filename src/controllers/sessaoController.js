const sessaoService = require('../services/sessaoService');
const { paginaNaoEncontrada } = require('../middlewares/erros');
const { formatarPeriodo } = require('../utils/datas');

async function minhasSessoes(req, res) {
  const { proximas, aguardando, historico } = await sessaoService.listarDoUsuario(req.session.usuario);

  res.render('sessoes', {
    titulo: 'Minhas sessões',
    perfil: req.session.usuario.perfil,
    proximas,
    aguardando,
    historico,
    rotulos: sessaoService.ROTULOS,
    formatarPeriodo,
  });
}

const MENSAGENS_CANCELAMENTO = {
  aluno: 'Sessão cancelada. O horário voltou a ficar disponível para outros alunos.',
  voluntario: 'Sessão cancelada. O horário deixou de ser oferecido.',
};

async function cancelar(req, res) {
  if (!/^\d+$/.test(req.params.id)) return paginaNaoEncontrada(req, res);

  const { usuario } = req.session;
  const resultado = await sessaoService.cancelar(usuario, Number(req.params.id));

  if (resultado === 'inexistente') return paginaNaoEncontrada(req, res);
  if (resultado === 'cancelada') req.session.sucesso = MENSAGENS_CANCELAMENTO[usuario.perfil];
  else if (resultado === 'passada') req.session.erro = 'Esta sessão já começou ou terminou e não pode mais ser cancelada.';
  else req.session.erro = 'Esta sessão não está mais agendada, por isso não pode ser cancelada.';

  return res.redirect('/sessoes');
}

const MENSAGENS_REGISTRO = {
  'antes-do-fim': 'O registro só pode ser feito depois do fim do horário da sessão.',
  'nao-agendada': 'Esta sessão já foi registrada ou cancelada e não pode ser alterada.',
  'resultado-invalido': 'Escolha se a sessão foi realizada ou se o aluno faltou.',
};

async function registrar(req, res) {
  if (!/^\d+$/.test(req.params.id)) return paginaNaoEncontrada(req, res);

  const { resultado } = req.body;
  const situacao = await sessaoService.registrar(req.session.usuario, Number(req.params.id), resultado);

  if (situacao === 'inexistente') return paginaNaoEncontrada(req, res);
  if (situacao === 'registrada') {
    req.session.sucesso = resultado === 'realizada'
      ? 'Sessão registrada como realizada. Obrigado por ajudar!'
      : 'Falta do aluno registrada.';
  } else {
    req.session.erro = MENSAGENS_REGISTRO[situacao];
  }
  return res.redirect('/sessoes');
}

module.exports = { minhasSessoes, cancelar, registrar };
