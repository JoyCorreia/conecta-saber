const { Router } = require('express');
const campanhaController = require('../controllers/campanhaController');
const cadastroController = require('../controllers/cadastroController');
const { regrasAluno } = require('../validators/cadastro');

const router = Router();

router.get('/', campanhaController.pagina);

router.get('/cadastro/aluno', cadastroController.formularioAluno);
router.post('/cadastro/aluno', regrasAluno, cadastroController.cadastrarAluno);

module.exports = router;
