export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
): Promise<T> {
  // For verified community nodes, external dependencies and timers like setTimeout
  // are restricted. Keep this helper as a simple pass-through.
  return fn();
}

export async function rateLimitedRequest<T>(fn: () => Promise<T>): Promise<T> {
  return retryWithBackoff(fn);
}
