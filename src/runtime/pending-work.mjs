// Bundle timers may be unreferenced to avoid waiting for background maintenance.
// Keep Node alive while an operation can still await one of those timers.
export async function withPendingWork(operation) {
  const keepAlive = setInterval(() => {}, 2147483647);
  try {
    return await operation();
  } finally {
    clearInterval(keepAlive);
  }
}
