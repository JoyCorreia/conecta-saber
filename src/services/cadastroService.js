const bcrypt = require('bcryptjs');
const { DateTime } = require('luxon');
const { UniqueConstraintError } = require('sequelize');
const {
  sequelize, Usuario, Aluno, Voluntario, Disciplina,
} = require('../models');
const { ErroValidacao } = require('./erros');
const { FUSO } = require('../utils/datas');

const CUSTO_HASH = 12;
const EMAIL_REPETIDO = 'Este e-mail já está cadastrado. Entre com sua senha ou use outro e-mail.';

function calcularIdade(dataNascimento, hoje = DateTime.now().setZone(FUSO)) {
  const nascimento = DateTime.fromISO(dataNascimento, { zone: FUSO });
  return Math.floor(hoje.diff(nascimento, 'years').years);
}

async function conferirEmailEDisciplinas(email, disciplinaIds, erros) {
  if (await Usuario.findOne({ where: { email } })) erros.email = EMAIL_REPETIDO;

  const encontradas = await Disciplina.count({ where: { id: disciplinaIds } });
  if (encontradas !== new Set(disciplinaIds).size) erros.disciplinas = 'Escolha disciplinas da lista.';
}

// Cria o usuário e o registro do perfil na mesma transação.
// `criarPerfil` recebe o usuário criado e a transação, e devolve o registro com setDisciplinas.
async function criarConta(dados, perfil, erros, criarPerfil) {
  const disciplinaIds = dados.disciplinas.map(Number);
  await conferirEmailEDisciplinas(dados.email, disciplinaIds, erros);
  if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);

  const senhaHash = await bcrypt.hash(dados.senha, CUSTO_HASH);

  try {
    return await sequelize.transaction(async (transaction) => {
      const usuario = await Usuario.create({
        nome: dados.nome, email: dados.email, senhaHash, perfil,
      }, { transaction });
      const registro = await criarPerfil(usuario, transaction);
      await registro.setDisciplinas(disciplinaIds, { transaction });
      return usuario;
    });
  } catch (erro) {
    // Dois cadastros simultâneos com o mesmo e-mail: o índice único do banco recusa o segundo.
    if (erro instanceof UniqueConstraintError) throw new ErroValidacao({ email: EMAIL_REPETIDO });
    throw erro;
  }
}

// RF-02: cadastro de aluno, com consentimento do responsável para menores de 18 anos (LGPD, art. 14).
async function cadastrarAluno(dados) {
  const erros = {};
  const menor = calcularIdade(dados.dataNascimento) < 18;

  if (menor) {
    if (!dados.responsavelNome) erros.responsavelNome = 'Para menores de 18 anos, informe o nome do responsável.';
    if (!dados.responsavelEmail) erros.responsavelEmail = 'Para menores de 18 anos, informe o e-mail do responsável.';
    if (dados.consentimento !== 'sim') erros.consentimento = 'Para menores de 18 anos, o consentimento do responsável é obrigatório.';
  }

  // Dados do responsável só são guardados quando exigidos, para coletar o mínimo.
  return criarConta(dados, 'aluno', erros, (usuario, transaction) => Aluno.create({
    usuarioId: usuario.id,
    dataNascimento: dados.dataNascimento,
    serie: dados.serie,
    responsavelNome: menor ? dados.responsavelNome : null,
    responsavelEmail: menor ? dados.responsavelEmail : null,
    consentimentoEm: menor ? new Date() : null,
  }, { transaction }));
}

// RF-03: o voluntário começa pendente e só publica horários depois de aprovado (RF-05).
async function cadastrarVoluntario(dados) {
  return criarConta(dados, 'voluntario', {}, (usuario, transaction) => Voluntario.create({
    usuarioId: usuario.id,
    apresentacao: dados.apresentacao,
    status: 'pendente',
  }, { transaction }));
}

module.exports = {
  calcularIdade, cadastrarAluno, cadastrarVoluntario, CUSTO_HASH, EMAIL_REPETIDO,
};
