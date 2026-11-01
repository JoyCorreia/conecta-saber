const fs = require('node:fs');

// O sequelize-cli não recebe --env-file, então o .env é carregado aqui.
if (!process.env.DATABASE_URL && fs.existsSync('.env')) {
  process.loadEnvFile('.env');
}

const config = {
  use_env_variable: 'DATABASE_URL',
  dialect: 'postgres',
  logging: false,
  dialectOptions: process.env.NODE_ENV === 'production' ? { ssl: { require: true } } : {},
};

module.exports = { development: config, test: config, production: config };
