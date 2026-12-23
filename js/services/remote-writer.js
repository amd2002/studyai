const RETRY_DELAY_MS = 4000;

/**
 * Écrit des documents un par un. Si un document change plusieurs fois pendant
 * une écriture, seule sa dernière version part. Un échec reste en attente et sera réessayé.
 */
export class RemoteWriter {
  /** @param {{ write: (name: string, value: object) => Promise<void>, onStatus: (ok: boolean) => void, retryDelay?: number }} options */
  constructor({ write, onStatus, retryDelay = RETRY_DELAY_MS }) {
    this.write = write;
    this.onStatus = onStatus;
    this.retryDelay = retryDelay;
    this.pending = new Map();
    this.isBusy = false;
  }

  save(name, value) {
    this.pending.set(name, JSON.parse(JSON.stringify(value)));
    return this.flush();
  }

  async flush() {
    if (this.isBusy) return;
    this.isBusy = true;
    clearTimeout(this.retryTimer);
    try {
      while (this.pending.size) {
        const [name, value] = this.pending.entries().next().value;
        await this.write(name, value);
        // Une version plus récente a pu arriver pendant l'écriture.
        if (this.pending.get(name) === value) this.pending.delete(name);
      }
      this.onStatus(true);
    } catch {
      this.onStatus(false);
      this.retryTimer = setTimeout(() => this.flush(), this.retryDelay);
    } finally {
      this.isBusy = false;
    }
  }
}
