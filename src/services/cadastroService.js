const bcrypt = require('bcryptjs');
const { DateTime } = require('luxon');
const { UniqueConstraintError } = require('sequelize');
const {
  sequelize, Usuario, Aluno, Disciplina,
} = require('../models');
const { ErroValidacao } = require('./erros');

const FUSO = 'America/Sao_Paulo';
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

// RF-02: cadastro de aluno, com consentimento do responsável para menores de 18 anos (LGPD, art. 14).
async function cadastrarAluno(dados) {
  const erros = {};
  const menor = calcularIdade(dados.dataNascimento) < 18;

  if (menor) {
    if (!dados.responsavelNome) erros.responsavelNome = 'Para menores de 18 anos, informe o nome do responsável.';
    if (!dados.responsavelEmail) erros.responsavelEmail = 'Para menores de 18 anos, informe o e-mail do responsável.';
    if (dados.consentimento !== 'sim') erros.consentimento = 'Para menores de 18 anos, o consentimento do responsável é obrigatório.';
  }

  const disciplinaIds = dados.disciplinas.map(Number);
  await conferirEmailEDisciplinas(dados.email, disciplinaIds, erros);
  if (Object.keys(erros).length > 0) throw new ErroValidacao(erros);

  const senhaHash = await bcrypt.hash(dados.senha, CUSTO_HASH);

  try {
    return await sequelize.transaction(async (transaction) => {
      const usuario = await Usuario.create({
        nome: dados.nome, email: dados.email, senhaHash, perfil: 'aluno',
      }, { transaction });

      // Dados do responsável só são guardados quando exigidos, para coletar o mínimo.
      const aluno = await Aluno.create({
        usuarioId: usuario.id,
        dataNascimento: dados.dataNascimento,
        serie: dados.serie,
        responsavelNome: menor ? dados.responsavelNome : null,
        responsavelEmail: menor ? dados.responsavelEmail : null,
        consentimentoEm: menor ? new Date() : null,
      }, { transaction });

      await aluno.setDisciplinas(disciplinaIds, { transaction });
      return usuario;
    });
  } catch (erro) {
    // Dois cadastros simultâneos com o mesmo e-mail: o índice único do banco recusa o segundo.
    if (erro instanceof UniqueConstraintError) throw new ErroValidacao({ email: EMAIL_REPETIDO });
    throw erro;
  }
}

module.exports = {
  calcularIdade, cadastrarAluno, conferirEmailEDisciplinas, CUSTO_HASH, EMAIL_REPETIDO,
};
