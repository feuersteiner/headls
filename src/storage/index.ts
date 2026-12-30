/**
 * Paths are relative to the organization root. Both operations reject on
 * errors, including absolute paths and paths that escape the root.
 */
export interface Storage {
  /** Returns undefined only for a missing file and a zero-length array for an empty file. */
  read(path: string): Promise<Uint8Array | undefined>;

  /**
   * Creates or replaces a file. Once the write succeeds, reads of the same
   * path return the written bytes until the next write.
   */
  write(path: string, content: Uint8Array): Promise<void>;
}
