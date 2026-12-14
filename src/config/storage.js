
import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const documentsDirectory = fileURLToPath(
  new URL('../../uploads/documents/', import.meta.url)
);

mkdirSync(documentsDirectory, {
  recursive: true,
});

const storageConfig = {
  documentsDirectory: path.resolve(documentsDirectory),
  maxFileSize: 5 * 1024 * 1024,
  allowedMimeType: 'application/pdf',
};

export default storageConfig;
