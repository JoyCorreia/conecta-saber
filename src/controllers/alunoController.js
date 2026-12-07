const { Aluno, Disciplina } = require('../models');
const reservaService = require('../services/reservaService');
const { paginaNaoEncontrada } = require('../middlewares/erros');
const { formatarPeriodo } = require('../utils/datas');

const idValido = (valor) => /^\d+$/.test(valor || '');

// RF-07 (correção L4): sem filtro, os horários das disciplinas de interesse do aluno
// vêm primeiro, em uma seção própria; os demais aparecem depois.
async function idsDeInteresse(alunoId) {
  const aluno = await Aluno.findByPk(alunoId, {
    include: [{ model: Disciplina, as: 'disciplinas', attributes: ['id'], through: { attributes: [] } }],
  });
  return new Set((aluno ? aluno.disciplinas : []).map((d) => d.id));
}

async function buscarHorarios(req, res) {
  const disciplinaId = idValido(req.query.disciplina) ? Number(req.query.disciplina) : null;
  const [disciplinas, horarios, interesse] = await Promise.all([
    Disciplina.findAll({ order: [['nome', 'ASC']] }),
    reservaService.listarLivres(disciplinaId),
    idsDeInteresse(req.session.usuario.id),
  ]);

  const separar = !disciplinaId && interesse.size > 0;
  res.render('horarios', {
    titulo: 'Buscar horários',
    disciplinas,
    disciplinaId,
    horarios,
    separar,
    deInteresse: separar ? horarios.filter((h) => interesse.has(h.disciplinaId)) : [],
    outros: separar ? horarios.filter((h) => !interesse.has(h.disciplinaId)) : [],
    nomesInteresse: disciplinas.filter((d) => interesse.has(d.id)).map((d) => d.nome),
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
