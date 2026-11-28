/** Deduplicates in-flight work and bounds expensive download/parse jobs. */
export class TemplateCache<T> {
  private ready = new Map<string, T>();
  private pending = new Map<string, Promise<T>>();
  private queue: Array<() => void> = [];
  private active = 0;
  private closed = false;

  constructor(private readonly concurrency: number, private readonly destroy: (value: T) => void) {
    if (!Number.isInteger(concurrency) || concurrency < 1) throw new Error('Invalid concurrency');
  }

  get size(): number { return this.ready.size; }
  entries(): IterableIterator<[string, T]> { return this.ready.entries(); }

  getOrLoad(key: string, load: () => Promise<T>): Promise<T> {
    if (this.closed) return Promise.reject(new Error('Template cache disposed'));
    const existing = this.ready.get(key);
    if (existing !== undefined) return Promise.resolve(existing);
    const pending = this.pending.get(key);
    if (pending) return pending;

    const job = (async () => {
      await new Promise<void>((resolve) => {
        const start = () => { this.active++; resolve(); };
        if (this.active < this.concurrency) start();
        else this.queue.push(start);
      });
      try {
        if (this.closed) throw new Error('Template cache disposed');
        const value = await load();
        if (this.closed) {
          this.destroy(value);
          throw new Error('Template cache disposed');
        }
        this.ready.set(key, value);
        return value;
      } finally {
        this.active--;
        this.queue.shift()?.();
      }
    })();
    this.pending.set(key, job);
    // Use both handlers rather than an unobserved rejecting finally() promise.
    const cleanup = () => { this.pending.delete(key); };
    void job.then(cleanup, cleanup);
    return job;
  }

  dispose(): void {
    this.closed = true;
    this.ready.forEach(this.destroy);
    this.ready.clear();
    // Running jobs discard their result; queued jobs exit without starting a load.
  }
}
