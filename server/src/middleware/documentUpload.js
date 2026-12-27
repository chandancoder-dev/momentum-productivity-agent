import multer from 'multer';
import { MAX_DOCUMENT_BYTES } from '../utils/documentValidation.js';
import { AppError } from '../utils/appError.js';

const SUPPORTED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.tif', '.tiff', '.docx']);

export const documentUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_DOCUMENT_BYTES,
    files: 1,
    fields: 2,
    fieldSize: 128,
  },
  fileFilter(_req, file, callback) {
    const filename = String(file.originalname || '').replaceAll('\\', '/').split('/').pop();
    const extension = filename.slice(filename.lastIndexOf('.')).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(extension)) {
      callback(new AppError('Supported document formats are PDF, PNG, JPG/JPEG, TIFF, and DOCX.', {
        statusCode: 415,
        code: 'UNSUPPORTED_DOCUMENT_TYPE',
      }));
      return;
    }
    callback(null, true);
  },
});
