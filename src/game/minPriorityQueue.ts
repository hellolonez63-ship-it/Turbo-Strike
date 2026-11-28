/** Stable binary min-heap: equal costs keep insertion order for deterministic routes. */
export class MinPriorityQueue {
  private heap: Array<{ value: number; priority: number; order: number }> = [];
  private order = 0;

  get size(): number { return this.heap.length; }

  private less(a: number, b: number): boolean {
    const x = this.heap[a], y = this.heap[b];
    return x.priority < y.priority || (x.priority === y.priority && x.order < y.order);
  }

  push(value: number, priority: number): void {
    let i = this.heap.length;
    this.heap.push({ value, priority, order: this.order++ });
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!this.less(i, p)) break;
      [this.heap[i], this.heap[p]] = [this.heap[p], this.heap[i]];
      i = p;
    }
  }

  pop(): number | undefined {
    if (!this.heap.length) return undefined;
    const top = this.heap[0].value;
    const last = this.heap.pop()!;
    if (this.heap.length) {
      this.heap[0] = last;
      let i = 0;
      while (true) {
        const l = i * 2 + 1, r = l + 1;
        let best = i;
        if (l < this.heap.length && this.less(l, best)) best = l;
        if (r < this.heap.length && this.less(r, best)) best = r;
        if (best === i) break;
        [this.heap[i], this.heap[best]] = [this.heap[best], this.heap[i]];
        i = best;
      }
    }
    return top;
  }
}
