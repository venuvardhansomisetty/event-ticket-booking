import { loadSeedConfig } from './config';
import { createDatabase } from './db/database';
import { seedDatabase } from './db/seedData';

const config = loadSeedConfig();
const db = createDatabase(config.dbPath);

try {
  const summary = seedDatabase(db, {
    adminName: config.adminName,
    adminEmail: config.adminEmail,
    adminPassword: config.adminPassword,
  });

  console.log(
    `Seed complete: adminCreated=${summary.adminCreated}, eventsCreated=${summary.eventsCreated}`
  );
} finally {
  db.close();
}
