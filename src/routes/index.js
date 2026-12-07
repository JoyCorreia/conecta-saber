const { Router } = require('express');
const campanhaController = require('../controllers/campanhaController');
const cadastroController = require('../controllers/cadastroController');
const autenticacaoController = require('../controllers/autenticacaoController');
const adminController = require('../controllers/adminController');
const voluntarioController = require('../controllers/voluntarioController');
const alunoController = require('../controllers/alunoController');
const sessaoController = require('../controllers/sessaoController');
const { regrasHorario } = require('../validators/horario');
const { exigirPerfil } = require('../middlewares/autenticacao');
const { limiteLogin } = require('../middlewares/limiteLogin');
const { regrasAluno, regrasVoluntario } = require('../validators/cadastro');
const { regrasCampanha } = require('../validators/campanha');

const router = Router();

router.get('/', campanhaController.pagina);

router.get('/cadastro/aluno', cadastroController.formulario('aluno'));
router.post('/cadastro/aluno', regrasAluno, cadastroController.cadastrar('aluno'));
router.get('/cadastro/voluntario', cadastroController.formulario('voluntario'));
router.post('/cadastro/voluntario', regrasVoluntario, cadastroController.cadastrar('voluntario'));
router.get('/cadastro/voluntario/recebido', cadastroController.voluntarioRecebido);

router.get('/login', autenticacaoController.formulario);
router.post('/login', limiteLogin, autenticacaoController.entrar);
router.post('/logout', autenticacaoController.sair);

router.get('/horarios', exigirPerfil('aluno'), alunoController.buscarHorarios);
router.post('/horarios/:id/reservar', exigirPerfil('aluno'), alunoController.reservar);

router.get('/sessoes', exigirPerfil('aluno', 'voluntario'), sessaoController.minhasSessoes);
router.post('/sessoes/:id/cancelar', exigirPerfil('aluno', 'voluntario'), sessaoController.cancelar);
router.post('/sessoes/:id/registrar', exigirPerfil('voluntario'), sessaoController.registrar);

router.get('/voluntario/horarios', exigirPerfil('voluntario'), voluntarioController.pagina);
router.post('/voluntario/horarios', exigirPerfil('voluntario'), regrasHorario, voluntarioController.publicar);
router.post('/voluntario/horarios/:id/remover', exigirPerfil('voluntario'), voluntarioController.remover);

router.get('/admin/voluntarios', exigirPerfil('admin'), adminController.voluntariosPendentes);
router.post('/admin/voluntarios/:id/aprovar', exigirPerfil('admin'), adminController.avaliarVoluntario('aprovar'));
router.post('/admin/voluntarios/:id/recusar', exigirPerfil('admin'), adminController.avaliarVoluntario('recusar'));
router.get('/admin/campanha', exigirPerfil('admin'), adminController.campanha);
router.post('/admin/campanha', exigirPerfil('admin'), regrasCampanha, adminController.atualizarCampanha);

module.exports = router;
