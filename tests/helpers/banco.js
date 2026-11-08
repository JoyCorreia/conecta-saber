const { Campanha, Disciplina, sequelize } = require('../../src/models');
const { pool } = require('../../src/config/sessao');

async function limparBanco() {
  await sequelize.query(`
    TRUNCATE session, sessoes, horarios, voluntario_disciplinas, aluno_disciplinas,
      voluntarios, alunos, usuarios, disciplinas, campanha RESTART IDENTITY CASCADE
  `);
  await Campanha.create({ metaVoluntarios: 15, metaAlunos: 40, metaSessoes: 60, metaAlcance: 1000 });
  await Disciplina.bulkCreate([{ nome: 'Matemática' }, { nome: 'Português' }]);
}

// Fecha as conexões do Sequelize e da sessão, para o processo de teste terminar.
async function encerrar() {
  await sequelize.close();
  await pool.end();
}

module.exports = { limparBanco, encerrar };
