import { logger } from "../lib/logger.js";

/**
 * In-process job queue with bounded concurrency and de-duplication by job id.
 *
 * Enough for a single API instance. Jobs that were mid-flight when the process stopped are
 * recovered from MongoDB on startup (see ingestion.recover). To run several instances or
 * separate workers, swap this for BullMQ on Redis behind the same add() interface.
 */
export class JobQueue {
  #pending = [];
  #queued = new Set();
  #running = new Set();

  constructor({ name, concurrency, worker }) {
    this.name = name;
    this.concurrency = concurrency;
    this.worker = worker;
  }

  add(id) {
    if (this.#queued.has(id) || this.#running.has(id)) return false;
    this.#queued.add(id);
    this.#pending.push(id);
    this.#drain();
    return true;
  }

  get size() {
    return { pending: this.#pending.length, running: this.#running.size };
  }

  #drain() {
    while (this.#running.size < this.concurrency && this.#pending.length) {
      const id = this.#pending.shift();
      this.#queued.delete(id);
      this.#running.add(id);
      Promise.resolve()
        .then(() => this.worker(id))
        .catch((err) => logger.error(`${this.name} job crashed`, { id, err }))
        .finally(() => {
          this.#running.delete(id);
          this.#drain();
        });
    }
  }
}
