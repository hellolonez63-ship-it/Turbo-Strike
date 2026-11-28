/** Small RAM-only LRU. Never writes models or credentials to device storage. */
export class DownloadCache {
  private ready = new Map<string, { buffer: ArrayBuffer; until: number }>();
  private pending = new Map<string, Promise<ArrayBuffer>>();
  private bytes = 0;

  constructor(
    private readonly maxBytes = 24 * 1024 * 1024,
    private readonly maxFileBytes = 8 * 1024 * 1024,
    private readonly ttlMs = 5 * 60_000,
    private readonly now = () => Date.now(),
  ) {}

  get byteLength(): number { return this.bytes; }

  private remove(key: string): void {
    const entry = this.ready.get(key);
    if (entry) this.bytes -= entry.buffer.byteLength;
    this.ready.delete(key);
  }

  async get(key: string, load: () => Promise<ArrayBuffer>): Promise<ArrayBuffer> {
    // Sweep expired entries so inactive credentials and bytes do not accumulate.
    const now = this.now();
    for (const [id, entry] of this.ready) {
      if (entry.until <= now) this.remove(id);
    }
    const cached = this.ready.get(key);
    if (cached) {
      this.ready.delete(key);
      this.ready.set(key, cached);
      return cached.buffer.slice(0);
    }
    let job = this.pending.get(key);
    if (!job) {
      job = load().then((buffer) => {
        if (buffer.byteLength > 0 && buffer.byteLength <= Math.min(this.maxBytes, this.maxFileBytes)) {
          while (this.bytes + buffer.byteLength > this.maxBytes && this.ready.size) {
            this.remove(this.ready.keys().next().value!);
          }
          // Own our bytes: a loader/parser may transfer or mutate its original buffer.
          const owned = buffer.slice(0);
          this.ready.set(key, { buffer: owned, until: this.now() + this.ttlMs });
          this.bytes += owned.byteLength;
          return owned;
        }
        return buffer;
      });
      this.pending.set(key, job);
      const cleanup = () => { this.pending.delete(key); };
      void job.then(cleanup, cleanup);
    }
    // Callers cannot detach or overwrite the cached/in-flight value for other consumers.
    return (await job).slice(0);
  }
}
