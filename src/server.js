const app = require('./app');
const { sequelize } = require('./models');

const porta = process.env.PORT || 3000;

async function iniciar() {
  await sequelize.authenticate();
  app.listen(porta, () => console.log(`Conecta Saber em http://localhost:${porta}`));
}

iniciar().catch((erro) => {
  console.error('Falha ao iniciar a aplicação:', erro);
  process.exit(1);
});
