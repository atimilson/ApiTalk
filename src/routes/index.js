const express = require('express');
const audioRoutes = require('./audioRoutes');
const AudioController = require('../controllers/audioController');

const router = express.Router();

// Rotas de áudio
router.use('/audio', audioRoutes);

// Endpoint de health check
router.get('/health', AudioController.healthCheck);

// Endpoint raiz da API
router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'ApiTalk - API de Conversão de Áudio para Texto',
    version: '1.0.0',
    endpoints: {
      transcribe: 'POST /api/v1/audio/transcribe',
      services: 'GET /api/v1/audio/services',
      health: 'GET /api/v1/health'
    },
    documentation: 'Envie arquivos de áudio (WAV, MP3, M4A, OGG) para transcrição'
  });
});

module.exports = router;
