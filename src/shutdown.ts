// Graceful shutdown: stop accepting new connections, let in-flight
// requests finish, then close the database pool. A second signal (or a
// hung connection) must not leave the process alive forever.
export interface ShutdownDeps {
  closeServer: () => Promise<void>;
  closePool: () => Promise<void>;
  log?: (message: string) => void;
  exit?: (code: number) => void;
  forceAfterMs?: number;
}

export function createShutdownHandler(deps: ShutdownDeps) {
  const log = deps.log ?? console.log;
  const exit = deps.exit ?? ((code: number) => process.exit(code));
  let shuttingDown = false;

  return async function shutdown(signal: string): Promise<void> {
    if (shuttingDown) {
      log(`Received ${signal} again, forcing exit`);
      exit(1);
      return;
    }
    shuttingDown = true;
    log(`Received ${signal}, shutting down gracefully`);

    const forceTimer = setTimeout(() => {
      log("Graceful shutdown timed out, forcing exit");
      exit(1);
    }, deps.forceAfterMs ?? 10_000);
    forceTimer.unref();

    try {
      await deps.closeServer();
      await deps.closePool();
      clearTimeout(forceTimer);
      log("Shutdown complete");
      exit(0);
    } catch (error) {
      clearTimeout(forceTimer);
      console.error("Error during shutdown", error);
      exit(1);
    }
  };
}
