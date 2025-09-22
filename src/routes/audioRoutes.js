const express = require('express');
const AudioController = require('../controllers/audioController');
const upload = require('../middlewares/upload');

const router = express.Router();

// POST /api/v1/audio/transcribe - Transcrever áudio para texto
router.post('/transcribe', upload.single('audio'), AudioController.transcribeAudio);

// GET /api/v1/audio/services - Listar serviços disponíveis
router.get('/services', AudioController.getAvailableServices);

module.exports = router;
