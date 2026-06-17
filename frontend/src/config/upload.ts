/** Tamaño máximo permitido para archivos de CV (debe coincidir con FILE_UPLOAD_MAX_BYTES en backend) */
export const CV_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

/** Extensiones de archivo aceptadas para ingesta de CV */
export const CV_ACCEPTED_EXTENSIONS = '.docx,.txt';

/** Tipos MIME aceptados */
export const CV_ACCEPTED_MIME_TYPES = [
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
