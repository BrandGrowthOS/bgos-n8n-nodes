import Bottleneck from 'bottleneck';
import { StatusCodes } from 'http-status-codes';

const limiter = new Bottleneck({
  reservoir: 30,
  reservoirRefreshAmount: 30,
  reservoirRefreshInterval: 1000,
  maxConcurrent: 1,
  minTime: 1000 / 30,
});

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 5,
  retryCount = 0,
): Promise<T> {
  try {
    return await fn();
  } catch (error: unknown) {
    const err = error as { response?: { status?: number; headers?: { get?: (n: string) => string } }; message?: string; status?: number };
    const status = err?.response?.status ?? err?.status;
    const isRateLimitError =
      status === StatusCodes.TOO_MANY_REQUESTS ||
      (err?.message && String(err.message).includes(String(StatusCodes.TOO_MANY_REQUESTS)));

    if (isRateLimitError && retryCount < maxRetries) {
      const retryAfter = err?.response?.headers?.get?.('retry-after');
      const delay = retryAfter ? parseInt(retryAfter, 10) * 1000 : Math.min(1000 * 2 ** retryCount, 32000);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return retryWithBackoff(fn, maxRetries, retryCount + 1);
    }
    throw error;
  }
}

export async function rateLimitedRequest<T>(fn: () => Promise<T>): Promise<T> {
  return limiter.schedule(() => retryWithBackoff(fn));
}
