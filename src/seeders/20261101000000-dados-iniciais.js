'use strict';

const bcrypt = require('bcryptjs');

const DISCIPLINAS = ['Matemática', 'Português', 'Ciências', 'História', 'Geografia', 'Inglês'];

module.exports = {
  async up(queryInterface) {
    const { ADMIN_EMAIL, ADMIN_SENHA } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_SENHA) {
      throw new Error('Defina ADMIN_EMAIL e ADMIN_SENHA antes de rodar o seed.');
    }

    const sequelize = queryInterface.sequelize;

    for (const nome of DISCIPLINAS) {
      await sequelize.query(
        'INSERT INTO disciplinas (nome) VALUES (:nome) ON CONFLICT (nome) DO NOTHING',
        { replacements: { nome } },
      );
    }

    await sequelize.query(`
      INSERT INTO campanha (meta_voluntarios, meta_alunos, meta_sessoes, meta_alcance)
      VALUES (15, 40, 60, 1000)
      ON CONFLICT (id) DO NOTHING
    `);

    await sequelize.query(
      `INSERT INTO usuarios (nome, email, senha_hash, perfil)
       VALUES ('Administrador', :email, :senhaHash, 'admin')
       ON CONFLICT (email) DO NOTHING`,
      {
        replacements: {
          email: ADMIN_EMAIL.toLowerCase(),
          senhaHash: await bcrypt.hash(ADMIN_SENHA, 12),
        },
      },
    );
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      DELETE FROM usuarios WHERE perfil = 'admin';
      DELETE FROM campanha;
      DELETE FROM disciplinas;
    `);
  },
};
