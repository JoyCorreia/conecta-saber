const { Router } = require('express');
const campanhaController = require('../controllers/campanhaController');
const cadastroController = require('../controllers/cadastroController');
const { regrasAluno, regrasVoluntario } = require('../validators/cadastro');

const router = Router();

router.get('/', campanhaController.pagina);

router.get('/cadastro/aluno', cadastroController.formulario('aluno'));
router.post('/cadastro/aluno', regrasAluno, cadastroController.cadastrar('aluno'));
router.get('/cadastro/voluntario', cadastroController.formulario('voluntario'));
router.post('/cadastro/voluntario', regrasVoluntario, cadastroController.cadastrar('voluntario'));

module.exports = router;
