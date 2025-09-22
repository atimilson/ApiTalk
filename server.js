const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./src/config');
const apiRoutes = require('./src/routes');

// Criar aplicação Express
const app = express();

// Middleware básico
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configurar CORS
app.use(cors({
  origin: config.cors.origins,
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Accept', 'Accept-Language']
}));

// Servir arquivos estáticos (se necessário)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rotas da API
app.use('/api/v1', apiRoutes);

// Rota raiz
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'ApiTalk - API de Conversão de Áudio para Texto',
    version: '1.0.0',
    status: 'online',
    timestamp: new Date().toISOString(),
    endpoints: {
      api: '/api/v1/',
      transcribe: '/api/v1/audio/transcribe',
      services: '/api/v1/audio/services',
      health: '/api/v1/health'
    }
  });
});

// Middleware de tratamento de erros
app.use((error, req, res, next) => {
  console.error('Erro não tratado:', error);

  // Erro do Multer (upload)
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      error: {
        code: 'FILE_TOO_LARGE',
        message: 'Arquivo muito grande',
        details: `Tamanho máximo permitido: ${Math.round(config.upload.maxFileSize / 1024 / 1024)}MB`
      }
    });
  }

  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'UNEXPECTED_FILE',
        message: 'Campo de arquivo inesperado',
        details: 'Use o campo "audio" para enviar o arquivo'
      }
    });
  }

  // Erro genérico
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Erro interno do servidor',
      details: config.nodeEnv === 'development' ? error.message : undefined
    }
  });
});

// Middleware para rotas não encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint não encontrado',
      details: `A rota ${req.method} ${req.originalUrl} não existe`
    }
  });
});

// Iniciar servidor
const server = app.listen(config.port, () => {
  console.log(`
🚀 ApiTalk servidor iniciado!
📍 Porta: ${config.port}
🌍 Ambiente: ${config.nodeEnv}
📊 Health Check: http://localhost:${config.port}/api/v1/health
📝 API Base: http://localhost:${config.port}/api/v1/
🎤 Transcrição: http://localhost:${config.port}/api/v1/audio/transcribe

Serviços disponíveis:
${config.speechServices.google.credentialsPath ? '✅ Google Cloud Speech' : '❌ Google Cloud Speech (não configurado)'}
${config.speechServices.openai.apiKey ? '✅ OpenAI Whisper' : '❌ OpenAI Whisper (não configurado)'}
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM recebido, fechando servidor...');
  server.close(() => {
    console.log('Servidor fechado.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT recebido, fechando servidor...');
  server.close(() => {
    console.log('Servidor fechado.');
    process.exit(0);
  });
});

module.exports = app;
