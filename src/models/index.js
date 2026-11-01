const { DataTypes, Sequelize } = require('sequelize');
const configs = require('../config/database');

const config = configs[process.env.NODE_ENV || 'development'];
const sequelize = new Sequelize(process.env[config.use_env_variable], config);

const opcoes = { underscored: true, timestamps: false };

const Usuario = sequelize.define('Usuario', {
  nome: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(160), allowNull: false, unique: true },
  senhaHash: { type: DataTypes.STRING(100), allowNull: false },
  perfil: { type: DataTypes.STRING(12), allowNull: false },
  criadoEm: DataTypes.DATE,
}, { ...opcoes, tableName: 'usuarios' });

const Aluno = sequelize.define('Aluno', {
  usuarioId: { type: DataTypes.INTEGER, primaryKey: true },
  dataNascimento: { type: DataTypes.DATEONLY, allowNull: false },
  serie: { type: DataTypes.STRING(40), allowNull: false },
  responsavelNome: DataTypes.STRING(120),
  responsavelEmail: DataTypes.STRING(160),
  consentimentoEm: DataTypes.DATE,
}, { ...opcoes, tableName: 'alunos' });

const Voluntario = sequelize.define('Voluntario', {
  usuarioId: { type: DataTypes.INTEGER, primaryKey: true },
  apresentacao: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'pendente' },
  avaliadoEm: DataTypes.DATE,
}, { ...opcoes, tableName: 'voluntarios' });

const Disciplina = sequelize.define('Disciplina', {
  nome: { type: DataTypes.STRING(60), allowNull: false, unique: true },
}, { ...opcoes, tableName: 'disciplinas' });

const Horario = sequelize.define('Horario', {
  voluntarioId: { type: DataTypes.INTEGER, allowNull: false },
  disciplinaId: { type: DataTypes.INTEGER, allowNull: false },
  inicio: { type: DataTypes.DATE, allowNull: false },
  duracaoMin: { type: DataTypes.INTEGER, allowNull: false },
  fim: { type: DataTypes.DATE, allowNull: false },
  linkSala: { type: DataTypes.STRING(500), allowNull: false },
  ativo: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
}, {
  ...opcoes,
  tableName: 'horarios',
  hooks: {
    beforeValidate(horario) {
      if (horario.inicio && horario.duracaoMin) {
        horario.fim = new Date(new Date(horario.inicio).getTime() + horario.duracaoMin * 60000);
      }
    },
  },
});

const Sessao = sequelize.define('Sessao', {
  horarioId: { type: DataTypes.INTEGER, allowNull: false },
  alunoId: { type: DataTypes.INTEGER, allowNull: false },
  status: { type: DataTypes.STRING(10), allowNull: false, defaultValue: 'agendada' },
  criadoEm: DataTypes.DATE,
}, { ...opcoes, tableName: 'sessoes' });

const Campanha = sequelize.define('Campanha', {
  metaVoluntarios: { type: DataTypes.INTEGER, allowNull: false },
  metaAlunos: { type: DataTypes.INTEGER, allowNull: false },
  metaSessoes: { type: DataTypes.INTEGER, allowNull: false },
  metaAlcance: { type: DataTypes.INTEGER, allowNull: false },
  alcanceAtual: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  atualizadoEm: DataTypes.DATE,
}, { ...opcoes, tableName: 'campanha' });

Usuario.hasOne(Aluno, { foreignKey: 'usuarioId', as: 'aluno' });
Aluno.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'usuario' });
Usuario.hasOne(Voluntario, { foreignKey: 'usuarioId', as: 'voluntario' });
Voluntario.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'usuario' });

const AlunoDisciplina = sequelize.define('aluno_disciplinas', {}, { timestamps: false });
const VoluntarioDisciplina = sequelize.define('voluntario_disciplinas', {}, { timestamps: false });

Aluno.belongsToMany(Disciplina, {
  through: AlunoDisciplina, foreignKey: 'aluno_id', otherKey: 'disciplina_id', as: 'disciplinas',
});
Voluntario.belongsToMany(Disciplina, {
  through: VoluntarioDisciplina, foreignKey: 'voluntario_id', otherKey: 'disciplina_id', as: 'disciplinas',
});

Voluntario.hasMany(Horario, { foreignKey: 'voluntarioId', as: 'horarios' });
Horario.belongsTo(Voluntario, { foreignKey: 'voluntarioId', as: 'voluntario' });
Disciplina.hasMany(Horario, { foreignKey: 'disciplinaId', as: 'horarios' });
Horario.belongsTo(Disciplina, { foreignKey: 'disciplinaId', as: 'disciplina' });

Horario.hasMany(Sessao, { foreignKey: 'horarioId', as: 'sessoes' });
Sessao.belongsTo(Horario, { foreignKey: 'horarioId', as: 'horario' });
Aluno.hasMany(Sessao, { foreignKey: 'alunoId', as: 'sessoes' });
Sessao.belongsTo(Aluno, { foreignKey: 'alunoId', as: 'aluno' });

module.exports = {
  sequelize, Usuario, Aluno, Voluntario, Disciplina, Horario, Sessao, Campanha,
};
