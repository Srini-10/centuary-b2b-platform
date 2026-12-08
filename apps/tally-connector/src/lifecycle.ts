import type { RollingLogger } from './logger.ts';

export function checkTokenExpiry(token: string, logger?: { warn: (msg: string) => void }): {
  valid: boolean;
  expiresAt?: Date;
  daysRemaining?: number;
  warnExpiringSoon: boolean;
} {
  try {
    const parts = token.split('.');
    if (parts.length < 2) return { valid: false, warnExpiringSoon: false };
    const payloadJson = Buffer.from(parts[1]!, 'base64url').toString('utf8');
    const payload = JSON.parse(payloadJson);
    if (!payload.exp) return { valid: true, warnExpiringSoon: false };

    const expiresAt = new Date(payload.exp * 1000);
    const msRemaining = expiresAt.getTime() - Date.now();
    const daysRemaining = Math.max(0, Math.round(msRemaining / (24 * 60 * 60 * 1000)));

    const warnExpiringSoon = daysRemaining < 7;
    if (warnExpiringSoon) {
      logger?.warn(
        `[TOKEN EXPIRY WARNING] Connector token expires in ${daysRemaining} day(s) on ${expiresAt.toISOString()}. Please generate and rotate a new token in CPM Admin to avoid sync disruption.`,
      );
    }

    return {
      valid: msRemaining > 0,
      expiresAt,
      daysRemaining,
      warnExpiringSoon,
    };
  } catch {
    return { valid: false, warnExpiringSoon: false };
  }
}

export interface CycleStats {
  cycleNum: number;
  readiness: boolean;
  reason?: string;
  claimed: number;
  synced: number;
  needsReview: number;
  transientFail: number;
}

export function logCycleHeartbeat(stats: CycleStats, logger: RollingLogger | Console) {
  const statusStr = stats.readiness ? 'Tally OK' : `Not Ready (${stats.reason || 'unknown'})`;
  const line = `[Heartbeat] Cycle #${stats.cycleNum} | Status: ${statusStr} | Claimed: ${stats.claimed} | Synced: ${stats.synced} | NeedsReview: ${stats.needsReview} | Retryable: ${stats.transientFail}`;
  if ('info' in logger) {
    logger.info(line);
  } else {
    console.log(line);
  }
}
