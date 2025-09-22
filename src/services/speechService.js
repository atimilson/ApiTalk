const speech = require('@google-cloud/speech');
const OpenAI = require('openai');
const fs = require('fs');
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const config = require('../config');

class SpeechService {
  constructor() {
    // Inicializar Google Cloud Speech (se credenciais estiverem disponíveis)
    this.googleClient = null;
    if (config.speechServices.google.credentialsPath) {
      try {
        this.googleClient = new speech.SpeechClient({
          keyFilename: config.speechServices.google.credentialsPath
        });
      } catch (error) {
        console.warn('Google Cloud Speech não configurado:', error.message);
      }
    }

    // Inicializar OpenAI Whisper (se API key estiver disponível)
    this.openaiClient = null;
    if (config.speechServices.openai.apiKey) {
      try {
        this.openaiClient = new OpenAI({
          apiKey: config.speechServices.openai.apiKey
        });
      } catch (error) {
        console.warn('OpenAI não configurado:', error.message);
      }
    }
  }

  // Converter áudio para WAV usando FFmpeg
  async convertToWav(inputPath, outputPath) {
    return new Promise((resolve, reject) => {
      ffmpeg(inputPath)
        .toFormat('wav')
        .audioChannels(1)
        .audioFrequency(16000)
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .save(outputPath);
    });
  }

  // Transcrição usando Google Cloud Speech
  async transcribeWithGoogle(audioPath, language = 'pt-BR') {
    if (!this.googleClient) {
      throw new Error('Google Cloud Speech não está configurado');
    }

    try {
      // Converter para WAV se necessário
      const wavPath = audioPath.replace(path.extname(audioPath), '_converted.wav');
      await this.convertToWav(audioPath, wavPath);

      // Ler arquivo de áudio
      const audioBytes = fs.readFileSync(wavPath).toString('base64');

      // Configuração da requisição
      const request = {
        audio: {
          content: audioBytes,
        },
        config: {
          encoding: 'LINEAR16',
          sampleRateHertz: 16000,
          languageCode: language,
          enableAutomaticPunctuation: true,
        },
      };

      // Fazer transcrição
      const [response] = await this.googleClient.recognize(request);
      const transcription = response.results
        .map(result => result.alternatives[0].transcript)
        .join('\n');

      // Limpar arquivo temporário
      if (fs.existsSync(wavPath)) {
        fs.unlinkSync(wavPath);
      }

      return {
        transcription,
        confidence: response.results[0]?.alternatives[0]?.confidence || 0,
        service: 'google'
      };
    } catch (error) {
      throw new Error(`Erro na transcrição Google: ${error.message}`);
    }
  }

  // Transcrição usando OpenAI Whisper
  async transcribeWithOpenAI(audioPath, language = 'pt') {
    if (!this.openaiClient) {
      throw new Error('OpenAI não está configurado');
    }

    try {
      // Criar stream do arquivo
      const audioStream = fs.createReadStream(audioPath);

      // Fazer transcrição
      const response = await this.openaiClient.audio.transcriptions.create({
        file: audioStream,
        model: 'whisper-1',
        language: language === 'pt-BR' ? 'pt' : language.split('-')[0],
        response_format: 'json'
      });

      return {
        transcription: response.text,
        confidence: 0.95, // OpenAI não retorna confidence score
        service: 'openai'
      };
    } catch (error) {
      throw new Error(`Erro na transcrição OpenAI: ${error.message}`);
    }
  }

  // Método principal de transcrição (tenta ambos os serviços)
  async transcribe(audioPath, language = 'pt-BR', preferredService = 'google') {
    const errors = [];

    // Tentar serviço preferido primeiro
    if (preferredService === 'google' && this.googleClient) {
      try {
        return await this.transcribeWithGoogle(audioPath, language);
      } catch (error) {
        errors.push(`Google: ${error.message}`);
      }
    }

    if (preferredService === 'openai' && this.openaiClient) {
      try {
        return await this.transcribeWithOpenAI(audioPath, language);
      } catch (error) {
        errors.push(`OpenAI: ${error.message}`);
      }
    }

    // Tentar serviço alternativo
    if (preferredService !== 'google' && this.googleClient) {
      try {
        return await this.transcribeWithGoogle(audioPath, language);
      } catch (error) {
        errors.push(`Google: ${error.message}`);
      }
    }

    if (preferredService !== 'openai' && this.openaiClient) {
      try {
        return await this.transcribeWithOpenAI(audioPath, language);
      } catch (error) {
        errors.push(`OpenAI: ${error.message}`);
      }
    }

    // Se chegou aqui, nenhum serviço funcionou
    throw new Error(`Nenhum serviço de transcrição disponível. Erros: ${errors.join(', ')}`);
  }

  // Verificar quais serviços estão disponíveis
  getAvailableServices() {
    return {
      google: !!this.googleClient,
      openai: !!this.openaiClient
    };
  }
}

module.exports = new SpeechService();
