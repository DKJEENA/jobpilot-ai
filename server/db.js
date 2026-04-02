import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import { mkdirSync, existsSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '..', 'data');

if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const defaultData = {
  resumes: [],
  applications: [],
  emails: [],
  settings: {
    smtp: {},
    senderName: '',
    senderEmail: ''
  }
};

const adapter = new JSONFile(join(dataDir, 'db.json'));
const db = new Low(adapter, defaultData);

export async function initDB() {
  await db.read();
  if (!db.data) {
    db.data = defaultData;
    await db.write();
  }
  // Ensure all collections exist
  db.data.resumes = db.data.resumes || [];
  db.data.applications = db.data.applications || [];
  db.data.emails = db.data.emails || [];
  db.data.settings = db.data.settings || defaultData.settings;
  await db.write();
}

export default db;
