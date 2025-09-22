require('dotenv').config();

const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Configurações de Upload
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 26214400, // 25MB
    uploadDir: process.env.UPLOAD_DIR || './uploads',
    allowedMimeTypes: [
      'audio/wav',
      'audio/mpeg',
      'audio/mp4',
      'audio/ogg',
      'audio/webm'
    ]
  },

  // Serviços de Speech-to-Text
  speechServices: {
    google: {
      credentialsPath: process.env.GOOGLE_APPLICATION_CREDENTIALS
    },
    openai: {
      apiKey: process.env.OPENAI_API_KEY
    }
  },

  // CORS
  cors: {
    origins: process.env.ALLOWED_ORIGINS 
      ? process.env.ALLOWED_ORIGINS.split(',') 
      : ['http://localhost:19006', 'exp://localhost:19000']
  }
};

module.exports = config;
