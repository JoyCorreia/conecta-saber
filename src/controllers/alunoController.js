const { Disciplina } = require('../models');
const reservaService = require('../services/reservaService');
const { paginaNaoEncontrada } = require('../middlewares/erros');
const { formatarPeriodo } = require('../utils/datas');

const idValido = (valor) => /^\d+$/.test(valor || '');

async function buscarHorarios(req, res) {
  const disciplinaId = idValido(req.query.disciplina) ? Number(req.query.disciplina) : null;

  res.render('horarios', {
    titulo: 'Buscar horários',
    disciplinas: await Disciplina.findAll({ order: [['nome', 'ASC']] }),
    disciplinaId,
    horarios: await reservaService.listarLivres(disciplinaId),
    formatarPeriodo,
  });
}

async function reservar(req, res) {
  if (!idValido(req.params.id)) return paginaNaoEncontrada(req, res);

  const { resultado } = await reservaService.reservar(req.session.usuario.id, Number(req.params.id));

  if (resultado === 'indisponivel') {
    req.session.erro = 'Este horário não está mais disponível. Escolha outro horário.';
    const filtro = idValido(req.body.disciplina) ? `?disciplina=${req.body.disciplina}` : '';
    return res.redirect(`/horarios${filtro}`);
  }

  req.session.sucesso = 'Sessão reservada! O link da sala está logo abaixo, em "Próximas".';
  return res.redirect('/sessoes');
}

module.exports = { buscarHorarios, reservar };
