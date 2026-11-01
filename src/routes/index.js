const { Router } = require('express');
const campanhaController = require('../controllers/campanhaController');

const router = Router();

router.get('/', campanhaController.pagina);

module.exports = router;
