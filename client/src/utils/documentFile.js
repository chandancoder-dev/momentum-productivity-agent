export const MAX_DOCUMENT_BYTES = 100 * 1024 * 1024;
const SUPPORTED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.tif', '.tiff', '.docx']);

export function validateDocumentSelection(file) {
  if (!file) return { valid: false, message: 'Choose a document to continue.' };
  const extension = `.${String(file.name || '').split('.').pop()?.toLowerCase()}`;
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    return { valid: false, message: 'Choose a PDF, PNG, JPG/JPEG, TIFF, or DOCX document.' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { valid: false, message: 'The selected file is empty. Choose another document.' };
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    return { valid: false, message: 'Documents must be 100 MiB or smaller.' };
  }
  return { valid: true, message: '' };
}

export function formatDocumentFileSize(bytes) {
  return bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MiB`
    : `${Math.max(1, Math.round(bytes / 1024))} KiB`;
}
