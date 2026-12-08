export class ShutdownController {
  private shuttingDown = false;
  private inFlight = 0;
  private readonly idleWaiters: Array<() => void> = [];
  private readonly sleepCancels = new Set<() => void>();

  get isShuttingDown(): boolean {
    return this.shuttingDown;
  }

  get inFlightCount(): number {
    return this.inFlight;
  }

  requestShutdown(): void {
    if (this.shuttingDown) return;
    this.shuttingDown = true;
    for (const cancel of this.sleepCancels) cancel();
    this.sleepCancels.clear();
  }

  async track<T>(fn: () => Promise<T>): Promise<T> {
    this.inFlight++;
    try {
      return await fn();
    } finally {
      this.inFlight--;
      if (this.inFlight === 0) {
        while (this.idleWaiters.length) {
          this.idleWaiters.shift()?.();
        }
      }
    }
  }

  waitForIdle(timeoutMs = Number(process.env.CZ_SHUTDOWN_TIMEOUT_MS) || 15_000): Promise<boolean> {
    if (this.inFlight === 0) return Promise.resolve(true);
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const onIdle = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(true);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        const idx = this.idleWaiters.indexOf(onIdle);
        if (idx >= 0) this.idleWaiters.splice(idx, 1);
        resolve(false);
      }, timeoutMs);
      this.idleWaiters.push(onIdle);
    });
  }

  interruptibleSleep(ms: number): Promise<void> {
    if (this.shuttingDown || ms <= 0) return Promise.resolve();
    return new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this.sleepCancels.delete(finish);
        resolve();
      };
      const timer = setTimeout(finish, ms);
      this.sleepCancels.add(finish);
    });
  }
}
