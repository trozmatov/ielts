import 'dotenv/config';
import { prisma } from '@ielts/db';
import { runCalibrateCron } from './jobs/calibrate.js';
import { runPoolFillCron } from './jobs/poolFill.js';
import { runRemindersCron } from './jobs/reminders.js';

const command = process.argv[2] ?? 'pool-fill';

async function run() {
  console.log(`[cron] Boshlandi: ${command} (${new Date().toISOString()})`);

  switch (command) {
    case 'pool-fill':
      await runPoolFillCron();
      break;
    case 'calibrate':
      await runCalibrateCron();
      break;
    case 'reminders':
      await runRemindersCron();
      break;
    default:
      console.error(`[cron] Nomaʼlum buyruq: ${command}`);
      process.exitCode = 1;
  }

  await prisma.$disconnect();
}

void run();
