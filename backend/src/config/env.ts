import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

export const APP_ENV = process.env.APP_ENV || process.env.NODE_ENV || 'development';

const cwd = process.cwd();
const candidates = [
  `.env.${APP_ENV}.local`,
  `.env.${APP_ENV}`,
  '.env.local',
  '.env',
];

const loadedFiles: string[] = [];

for (const filename of candidates) {
  const fullPath = path.resolve(cwd, filename);
  if (fs.existsSync(fullPath)) {
    dotenv.config({ path: fullPath, override: false });
    loadedFiles.push(filename);
  }
}

console.log(
  `🔧 Environment: ${APP_ENV} (${loadedFiles.length > 0 ? `loaded ${loadedFiles.join(', ')}` : 'using system env vars'})`
);
