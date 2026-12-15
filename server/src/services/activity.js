import crypto from 'node:crypto';
import { execute } from '../db/connection.js';

export async function logActivity(userId, activityType, title, minutesSpent = 5, metadata = {}) {
  await execute(
    `INSERT INTO activity_logs (id, user_id, activity_type, title, metadata_json, minutes_spent)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [crypto.randomUUID(), userId, activityType, title, JSON.stringify(metadata), minutesSpent]
  );
}
