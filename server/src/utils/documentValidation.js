import path from 'node:path';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { AppError } from './appError.js';

export const MAX_DOCUMENT_BYTES = 100 * 1024 * 1024;
export const MAX_DOCUMENT_PAGES = 20;

export const DOCUMENT_LANGUAGES = Object.freeze([
  { code: 'en-IN', label: 'English' },
  { code: 'as-IN', label: 'Assamese' },
  { code: 'bn-IN', label: 'Bengali' },
  { code: 'brx-IN', label: 'Bodo' },
  { code: 'doi-IN', label: 'Dogri' },
  { code: 'gu-IN', label: 'Gujarati' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'kn-IN', label: 'Kannada' },
  { code: 'ks-IN', label: 'Kashmiri' },
  { code: 'kok-IN', label: 'Konkani' },
  { code: 'mai-IN', label: 'Maithili' },
  { code: 'mni-IN', label: 'Manipuri' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'ne-IN', label: 'Nepali' },
  { code: 'od-IN', label: 'Odia' },
  { code: 'pa-IN', label: 'Punjabi' },
  { code: 'sa-IN', label: 'Sanskrit' },
  { code: 'sat-IN', label: 'Santali' },
  { code: 'sd-IN', label: 'Sindhi' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'ur-IN', label: 'Urdu' },
  { code: 'ml-IN', label: 'Malayalam' },
]);

const LANGUAGE_CODES = new Set(DOCUMENT_LANGUAGES.map(({ code }) => code));
const CONTENT_TYPES = new Set(['printed', 'handwritten', 'mixed']);
const FORMAT_INFO = Object.freeze({
  '.pdf': { mimeType: 'application/pdf', kind: 'pdf' },
  '.png': { mimeType: 'image/png', kind: 'png' },
  '.jpg': { mimeType: 'image/jpeg', kind: 'jpeg' },
  '.jpeg': { mimeType: 'image/jpeg', kind: 'jpeg' },
  '.tif': { mimeType: 'image/tiff', kind: 'tiff' },
  '.tiff': { mimeType: 'image/tiff', kind: 'tiff' },
  '.docx': {
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    kind: 'docx',
  },
});

function invalidFile(message, code = 'INVALID_DOCUMENT') {
  throw new AppError(message, { statusCode: 400, code });
}

function getExtension(filename) {
  const safeName = path.basename(String(filename || '').replaceAll('\\', '/'));
  return path.extname(safeName).toLowerCase();
}

function hasBytes(buffer, offset, values) {
  return values.every((value, index) => buffer[offset + index] === value);
}

function countTiffPages(buffer) {
  if (buffer.length < 8) invalidFile('The TIFF image is malformed.');
  const littleEndian = buffer[0] === 0x49 && buffer[1] === 0x49;
  const readU16 = (offset) => (littleEndian ? buffer.readUInt16LE(offset) : buffer.readUInt16BE(offset));
  const readU32 = (offset) => (littleEndian ? buffer.readUInt32LE(offset) : buffer.readUInt32BE(offset));
  let offset = readU32(4);
  let pages = 0;
  const visited = new Set();

  while (offset !== 0) {
    if (visited.has(offset) || offset + 2 > buffer.length) invalidFile('The TIFF document structure is invalid.');
    visited.add(offset);
    const entryCount = readU16(offset);
    const nextOffsetPosition = offset + 2 + entryCount * 12;
    if (nextOffsetPosition + 4 > buffer.length) invalidFile('The TIFF document structure is invalid.');
    pages += 1;
    if (pages > MAX_DOCUMENT_PAGES) {
      throw new AppError('This TIFF has more than 20 pages. Split it into smaller documents and try again.', {
        statusCode: 413,
        code: 'DOCUMENT_PAGE_LIMIT',
      });
    }
    offset = readU32(nextOffsetPosition);
  }

  if (!pages) invalidFile('The TIFF document does not contain a readable page.');
  return pages;
}

async function validateDocx(buffer) {
  if (buffer[0] !== 0x50 || buffer[1] !== 0x4b) invalidFile('The DOCX file is not a valid ZIP-based Word document.');
  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    invalidFile('The DOCX archive is malformed or encrypted. Save it as a standard .docx file and try again.');
  }
  const contentTypes = zip.file('[Content_Types].xml');
  const documentXml = zip.file('word/document.xml');
  if (!contentTypes || !documentXml || contentTypes.dir || documentXml.dir) {
    invalidFile('The selected file is not a valid DOCX document.');
  }
  if (contentTypes._data.uncompressedSize > 1024 * 1024 || documentXml._data.uncompressedSize > 20 * 1024 * 1024) {
    invalidFile('The DOCX document structure is too large to validate safely.', 'DOCUMENT_STRUCTURE_TOO_LARGE');
  }
  const xml = await contentTypes.async('string');
  if (!xml.includes('wordprocessingml.document.main+xml')) {
    invalidFile('The selected Word file does not contain a standard DOCX document.');
  }
  return null;
}

export async function validateDocumentFile(file, { language, contentType }) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    invalidFile('Choose a non-empty PDF, PNG, JPG, TIFF, or DOCX file.', 'DOCUMENT_REQUIRED');
  }
  if (file.buffer.length > MAX_DOCUMENT_BYTES) {
    throw new AppError('Documents must be 100 MiB or smaller.', {
      statusCode: 413,
      code: 'DOCUMENT_TOO_LARGE',
    });
  }

  const filename = path.basename(String(file.originalname || '').replaceAll('\\', '/'));
  const extension = getExtension(filename);
  const format = FORMAT_INFO[extension];
  if (!format) invalidFile('Supported document formats are PDF, PNG, JPG/JPEG, TIFF, and DOCX.', 'UNSUPPORTED_DOCUMENT_TYPE');
  if (!LANGUAGE_CODES.has(language)) invalidFile('Choose a supported document language.', 'INVALID_DOCUMENT_LANGUAGE');
  if (!CONTENT_TYPES.has(contentType)) invalidFile('Text type must be printed, handwritten, or mixed.', 'INVALID_DOCUMENT_CONTENT_TYPE');

  const buffer = file.buffer;
  let pageCount = 1;
  if (format.kind === 'pdf') {
    if (buffer.subarray(0, 1024).indexOf(Buffer.from('%PDF-')) === -1) invalidFile('The PDF file signature is invalid.');
    try {
      const document = await PDFDocument.load(buffer, { updateMetadata: false });
      pageCount = document.getPageCount();
    } catch {
      invalidFile('The PDF is malformed, encrypted, or unreadable.');
    }
  } else if (format.kind === 'png') {
    const hasImageData = buffer.indexOf(Buffer.from('IDAT')) >= 0;
    if (
      buffer.length < 45 ||
      !hasBytes(buffer, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) ||
      buffer.readUInt32BE(8) !== 13 ||
      buffer.toString('ascii', 12, 16) !== 'IHDR' ||
      buffer.readUInt32BE(16) === 0 ||
      buffer.readUInt32BE(20) === 0 ||
      !hasImageData ||
      buffer.toString('ascii', buffer.length - 8, buffer.length - 4) !== 'IEND'
    ) {
      invalidFile('The PNG image is malformed.');
    }
  } else if (format.kind === 'jpeg') {
    if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer.at(-2) !== 0xff || buffer.at(-1) !== 0xd9) {
      invalidFile('The JPEG image is malformed.');
    }
  } else if (format.kind === 'tiff') {
    const isLittle = hasBytes(buffer, 0, [0x49, 0x49, 0x2a, 0x00]);
    const isBig = hasBytes(buffer, 0, [0x4d, 0x4d, 0x00, 0x2a]);
    if (!isLittle && !isBig) invalidFile('The TIFF image signature is invalid.');
    pageCount = countTiffPages(buffer);
  } else if (format.kind === 'docx') {
    await validateDocx(buffer);
    // DOCX pagination depends on rendering software and layout settings; Sarvam enforces its page limit.
    pageCount = null;
  }

  if (pageCount !== null && pageCount > MAX_DOCUMENT_PAGES) {
    throw new AppError('Documents can contain at most 20 pages. Split this document and try again.', {
      statusCode: 413,
      code: 'DOCUMENT_PAGE_LIMIT',
    });
  }

  return {
    buffer,
    filename: filename.slice(0, 180),
    mimeType: format.mimeType,
    language,
    contentType,
    pageCount,
  };
}
