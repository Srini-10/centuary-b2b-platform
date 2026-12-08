import { appendFileSync, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

export interface RollingLoggerOptions {
  logDir?: string;
  maxSizeBytes?: number; // Default 10MB
  consoleOutput?: boolean;
}

export class RollingLogger {
  private readonly logDir: string;
  private readonly maxSizeBytes: number;
  private readonly consoleOutput: boolean;

  constructor(options: RollingLoggerOptions = {}) {
    this.logDir = options.logDir ? resolve(process.cwd(), options.logDir) : resolve(process.cwd(), 'logs');
    this.maxSizeBytes = options.maxSizeBytes || 10 * 1024 * 1024; // 10MB default
    this.consoleOutput = options.consoleOutput !== false;

    if (!existsSync(this.logDir)) {
      mkdirSync(this.logDir, { recursive: true });
    }
  }

  private getTodayLogFile(): string {
    const today = new Date().toISOString().slice(0, 10);
    return resolve(this.logDir, `connector-${today}.log`);
  }

  private rollIfNeeded(filePath: string) {
    if (!existsSync(filePath)) return;
    try {
      const stats = statSync(filePath);
      if (stats.size >= this.maxSizeBytes) {
        const rolledPath = `${filePath}.${Date.now()}`;
        renameSync(filePath, rolledPath);
      }
    } catch { /* ignore log rotation failure */ }
  }

  write(level: 'INFO' | 'WARN' | 'ERROR', message: string, err?: unknown) {
    const ts = new Date().toISOString();
    let text = `${ts} [${level}] ${message}`;
    if (err) {
      let errStr = '';
      if (err instanceof Error) errStr = `${err.message}\n${err.stack || ''}`;
      else if (typeof err === 'string') errStr = err;
      else errStr = JSON.stringify(err);
      text += `\n  Error: ${errStr}`;
    }

    if (this.consoleOutput) {
      if (level === 'ERROR') {
        console.error(text);
      } else if (level === 'WARN') {
        console.warn(text);
      } else {
        console.log(text);
      }
    }

    try {
      const logFile = this.getTodayLogFile();
      this.rollIfNeeded(logFile);
      appendFileSync(logFile, text + '\n', 'utf8');
    } catch (fsErr) {
      console.error(`[RollingLogger] Failed to write to log file:`, fsErr);
    }
  }

  info(msg: string) {
    this.write('INFO', msg);
  }

  warn(msg: string) {
    this.write('WARN', msg);
  }

  error(msg: string, err?: unknown) {
    this.write('ERROR', msg, err);
  }
}
