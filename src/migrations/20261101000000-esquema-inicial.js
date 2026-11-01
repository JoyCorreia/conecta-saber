'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query(`
      CREATE EXTENSION IF NOT EXISTS btree_gist;

      CREATE TABLE usuarios (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(120) NOT NULL,
        email VARCHAR(160) NOT NULL UNIQUE,
        senha_hash VARCHAR(100) NOT NULL,
        perfil VARCHAR(12) NOT NULL CHECK (perfil IN ('aluno', 'voluntario', 'admin')),
        criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
      );

      CREATE TABLE alunos (
        usuario_id INTEGER PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
        data_nascimento DATE NOT NULL,
        serie VARCHAR(40) NOT NULL,
        responsavel_nome VARCHAR(120),
        responsavel_email VARCHAR(160),
        consentimento_em TIMESTAMPTZ
      );

      CREATE TABLE voluntarios (
        usuario_id INTEGER PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
        apresentacao TEXT NOT NULL,
        status VARCHAR(10) NOT NULL DEFAULT 'pendente'
          CHECK (status IN ('pendente', 'aprovado', 'recusado')),
        avaliado_em TIMESTAMPTZ
      );

      CREATE TABLE disciplinas (
        id SERIAL PRIMARY KEY,
        nome VARCHAR(60) NOT NULL UNIQUE
      );

      CREATE TABLE aluno_disciplinas (
        aluno_id INTEGER NOT NULL REFERENCES alunos (usuario_id) ON DELETE CASCADE,
        disciplina_id INTEGER NOT NULL REFERENCES disciplinas (id),
        PRIMARY KEY (aluno_id, disciplina_id)
      );

      CREATE TABLE voluntario_disciplinas (
        voluntario_id INTEGER NOT NULL REFERENCES voluntarios (usuario_id) ON DELETE CASCADE,
        disciplina_id INTEGER NOT NULL REFERENCES disciplinas (id),
        PRIMARY KEY (voluntario_id, disciplina_id)
      );

      CREATE TABLE horarios (
        id SERIAL PRIMARY KEY,
        voluntario_id INTEGER NOT NULL REFERENCES voluntarios (usuario_id),
        disciplina_id INTEGER NOT NULL REFERENCES disciplinas (id),
        inicio TIMESTAMPTZ NOT NULL,
        duracao_min INTEGER NOT NULL CHECK (duracao_min > 0),
        fim TIMESTAMPTZ NOT NULL,
        link_sala VARCHAR(500) NOT NULL CHECK (link_sala LIKE 'https://%'),
        ativo BOOLEAN NOT NULL DEFAULT true,
        CHECK (fim > inicio),
        CONSTRAINT horarios_sem_sobreposicao EXCLUDE USING gist (
          voluntario_id WITH =,
          tstzrange(inicio, fim) WITH &&
        ) WHERE (ativo)
      );

      CREATE INDEX horarios_disciplina_inicio ON horarios (disciplina_id, inicio) WHERE ativo;

      CREATE TABLE sessoes (
        id SERIAL PRIMARY KEY,
        horario_id INTEGER NOT NULL REFERENCES horarios (id),
        aluno_id INTEGER NOT NULL REFERENCES alunos (usuario_id),
        status VARCHAR(10) NOT NULL DEFAULT 'agendada'
          CHECK (status IN ('agendada', 'realizada', 'falta', 'cancelada')),
        criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
      );

      CREATE UNIQUE INDEX sessoes_uma_reserva_por_horario
        ON sessoes (horario_id) WHERE status <> 'cancelada';
      CREATE INDEX sessoes_aluno ON sessoes (aluno_id);

      CREATE TABLE campanha (
        id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        meta_voluntarios INTEGER NOT NULL CHECK (meta_voluntarios >= 0),
        meta_alunos INTEGER NOT NULL CHECK (meta_alunos >= 0),
        meta_sessoes INTEGER NOT NULL CHECK (meta_sessoes >= 0),
        meta_alcance INTEGER NOT NULL CHECK (meta_alcance >= 0),
        alcance_atual INTEGER NOT NULL DEFAULT 0 CHECK (alcance_atual >= 0),
        atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query(`
      DROP TABLE IF EXISTS campanha, sessoes, horarios, voluntario_disciplinas,
        aluno_disciplinas, disciplinas, voluntarios, alunos, usuarios;
      DROP EXTENSION IF EXISTS btree_gist;
    `);
  },
};
