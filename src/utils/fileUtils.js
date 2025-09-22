const fs = require('fs');
const path = require('path');

class FileUtils {
  // Limpar arquivo temporário
  static cleanupFile(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Arquivo removido: ${filePath}`);
      }
    } catch (error) {
      console.error(`Erro ao remover arquivo ${filePath}:`, error.message);
    }
  }

  // Limpar múltiplos arquivos
  static cleanupFiles(filePaths) {
    filePaths.forEach(filePath => {
      this.cleanupFile(filePath);
    });
  }

  // Verificar se arquivo existe
  static fileExists(filePath) {
    return fs.existsSync(filePath);
  }

  // Obter informações do arquivo
  static getFileInfo(filePath) {
    try {
      const stats = fs.statSync(filePath);
      return {
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        extension: path.extname(filePath),
        name: path.basename(filePath)
      };
    } catch (error) {
      throw new Error(`Erro ao obter informações do arquivo: ${error.message}`);
    }
  }

  // Validar formato de áudio pelo cabeçalho do arquivo
  static validateAudioFile(filePath) {
    try {
      const buffer = fs.readFileSync(filePath, { start: 0, end: 12 });
      
      // Verificar assinaturas de arquivo (magic numbers)
      const signatures = {
        wav: [0x52, 0x49, 0x46, 0x46], // "RIFF"
        mp3: [0xFF, 0xFB], // MP3 frame header
        mp4: [0x66, 0x74, 0x79, 0x70], // "ftyp" (M4A/MP4)
        ogg: [0x4F, 0x67, 0x67, 0x53]  // "OggS"
      };

      for (const [format, signature] of Object.entries(signatures)) {
        let matches = true;
        for (let i = 0; i < signature.length; i++) {
          if (buffer[i] !== signature[i]) {
            matches = false;
            break;
          }
        }
        if (matches) {
          return { valid: true, format };
        }
      }

      // Para MP4/M4A, verificar em posição diferente
      if (buffer.includes(Buffer.from('ftyp'))) {
        return { valid: true, format: 'm4a' };
      }

      return { valid: false, format: null };
    } catch (error) {
      return { valid: false, format: null, error: error.message };
    }
  }

  // Gerar nome único para arquivo
  static generateUniqueFilename(originalName) {
    const extension = path.extname(originalName);
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    return `${timestamp}-${random}${extension}`;
  }
}

module.exports = FileUtils;
