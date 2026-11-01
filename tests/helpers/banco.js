const { Campanha, Disciplina, sequelize } = require('../../src/models');

async function limparBanco() {
  await sequelize.query(`
    TRUNCATE sessoes, horarios, voluntario_disciplinas, aluno_disciplinas,
      voluntarios, alunos, usuarios, disciplinas, campanha RESTART IDENTITY CASCADE
  `);
  await Campanha.create({ metaVoluntarios: 15, metaAlunos: 40, metaSessoes: 60, metaAlcance: 1000 });
  await Disciplina.bulkCreate([{ nome: 'Matemática' }, { nome: 'Português' }]);
}

module.exports = { limparBanco };
