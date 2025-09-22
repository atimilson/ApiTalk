const speechService = require('../services/speechService');
const FileUtils = require('../utils/fileUtils');
const Joi = require('joi');

// Schema de validação para requisição de transcrição
const transcriptionSchema = Joi.object({
  language: Joi.string().valid('pt-BR', 'en-US', 'es-ES').default('pt-BR'),
  service: Joi.string().valid('google', 'openai', 'auto').default('auto')
});

class AudioController {
  // Endpoint principal para transcrição de áudio
  static async transcribeAudio(req, res) {
    let uploadedFile = null;
    
    try {
      // Verificar se arquivo foi enviado
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'NO_AUDIO_FILE',
            message: 'Nenhum arquivo de áudio foi enviado',
            details: 'Envie um arquivo de áudio no campo "audio"'
          }
        });
      }

      uploadedFile = req.file.path;

      // Validar parâmetros da requisição
      const { error, value } = transcriptionSchema.validate({
        language: req.body.language || req.headers['accept-language'] || 'pt-BR',
        service: req.body.service || 'auto'
      });

      if (error) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PARAMETERS',
            message: 'Parâmetros inválidos',
            details: error.details[0].message
          }
        });
      }

      const { language, service } = value;

      // Validar formato do arquivo
      const fileValidation = FileUtils.validateAudioFile(uploadedFile);
      if (!fileValidation.valid) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_AUDIO_FORMAT',
            message: 'Formato de áudio não suportado ou arquivo corrompido',
            details: 'Formatos aceitos: WAV, MP3, M4A, OGG'
          }
        });
      }

      // Obter informações do arquivo
      const fileInfo = FileUtils.getFileInfo(uploadedFile);

      // Realizar transcrição
      const startTime = Date.now();
      const preferredService = service === 'auto' ? 'google' : service;
      const transcriptionResult = await speechService.transcribe(
        uploadedFile, 
        language, 
        preferredService
      );
      const processingTime = Date.now() - startTime;

      // Resposta de sucesso
      const response = {
        success: true,
        data: {
          transcription: transcriptionResult.transcription,
          confidence: transcriptionResult.confidence,
          language: language,
          service: transcriptionResult.service,
          fileInfo: {
            size: fileInfo.size,
            format: fileValidation.format,
            name: fileInfo.name
          },
          processingTime: processingTime,
          processedAt: new Date().toISOString()
        }
      };

      res.status(200).json(response);

    } catch (error) {
      console.error('Erro na transcrição:', error);

      // Mapear diferentes tipos de erro
      let errorCode = 'TRANSCRIPTION_ERROR';
      let statusCode = 500;
      let errorMessage = error.message;

      if (error.message.includes('não está configurado')) {
        errorCode = 'SERVICE_NOT_CONFIGURED';
        statusCode = 503;
        errorMessage = 'Serviço de transcrição não configurado';
      } else if (error.message.includes('Nenhum serviço')) {
        errorCode = 'NO_SERVICE_AVAILABLE';
        statusCode = 503;
        errorMessage = 'Nenhum serviço de transcrição disponível';
      }

      res.status(statusCode).json({
        success: false,
        error: {
          code: errorCode,
          message: errorMessage,
          details: process.env.NODE_ENV === 'development' ? error.stack : undefined
        }
      });

    } finally {
      // Limpar arquivo temporário
      if (uploadedFile) {
        FileUtils.cleanupFile(uploadedFile);
      }
    }
  }

  // Endpoint de verificação de saúde
  static async healthCheck(req, res) {
    try {
      const availableServices = speechService.getAvailableServices();
      
      const health = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        services: {
          speechToText: Object.values(availableServices).some(Boolean) ? 'operational' : 'degraded',
          google: availableServices.google ? 'operational' : 'not_configured',
          openai: availableServices.openai ? 'operational' : 'not_configured',
          storage: 'operational'
        },
        version: process.env.npm_package_version || '1.0.0'
      };

      res.status(200).json(health);
    } catch (error) {
      res.status(500).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error.message
      });
    }
  }

  // Endpoint para listar serviços disponíveis
  static async getAvailableServices(req, res) {
    try {
      const services = speechService.getAvailableServices();
      
      res.status(200).json({
        success: true,
        data: {
          services,
          supportedFormats: ['wav', 'mp3', 'm4a', 'ogg'],
          supportedLanguages: ['pt-BR', 'en-US', 'es-ES'],
          maxFileSize: '25MB'
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: {
          code: 'SERVICE_ERROR',
          message: 'Erro ao obter informações dos serviços',
          details: error.message
        }
      });
    }
  }
}

module.exports = AudioController;
