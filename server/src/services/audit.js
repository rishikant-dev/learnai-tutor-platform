import crypto from 'node:crypto';
import { execute } from '../db/connection.js';

export async function logSecurityEvent({
  actorUserId = null,
  eventType,
  severity = 'info',
  path = '',
  ipAddress = '',
  details = '',
}) {
  try {
    await execute(
      `INSERT INTO security_audit_logs (id, actor_user_id, event_type, severity, path, ip_address, details)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        crypto.randomUUID(),
        actorUserId,
        eventType,
        severity,
        (path || '').slice(0, 200),
        (ipAddress || '').slice(0, 80),
        (details || '').slice(0, 500),
      ]
    );
  } catch {
    // Do not crash request flow on audit logging failures
  }
}
