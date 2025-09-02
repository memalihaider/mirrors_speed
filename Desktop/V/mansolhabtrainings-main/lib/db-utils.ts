import { db } from "./db";
import { logger } from "./utils";

// Connection retry utility
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;

      // Check if it's a connection-related error
      const isConnectionError =
        error.message?.includes("max_user_connections") ||
        error.message?.includes("max_connections_per_hour") ||
        error.message?.includes("Too many connections") ||
        error.message?.includes("Connection refused") ||
        error.message?.includes("ERROR 42000 (1226)") ||
        error.code === "P1001" || // Connection timeout
        error.code === "P1017"; // Server has closed the connection

      if (!isConnectionError || attempt === maxRetries) {
        throw error;
      }

      // For connection limit errors, disconnect and wait longer
      if (
        error.message?.includes("max_connections_per_hour") ||
        error.message?.includes("ERROR 42000 (1226)")
      ) {
        logger.warn(
          `Hit connection limit, disconnecting and waiting longer...`
        );
        try {
          await db.$disconnect();
        } catch (disconnectError) {
          logger.warn("Disconnect error:", disconnectError);
        }
        // Wait longer for connection limit errors
        const waitTime = delay * Math.pow(3, attempt - 1); // More aggressive backoff
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      } else {
        // Wait before retrying with exponential backoff
        const waitTime = delay * Math.pow(2, attempt - 1);
        logger.warn(
          `Database connection attempt ${attempt} failed, retrying in ${waitTime}ms...`
        );
        await new Promise((resolve) => setTimeout(resolve, waitTime));
      }
    }
  }

  throw lastError!;
}

// Database operation wrapper with connection management
export async function safeDbOperation<T>(
  operation: () => Promise<T>
): Promise<T> {
  try {
    return await withRetry(operation, 5, 2000); // More retries with longer delays
  } catch (error: any) {
    logger.error("Database operation failed:", error);

    // If it's still a connection error, try to disconnect and reconnect
    if (
      error.message?.includes("max_user_connections") ||
      error.message?.includes("max_connections_per_hour") ||
      error.message?.includes("ERROR 42000 (1226)")
    ) {
      try {
        await db.$disconnect();
        // Longer delay for connection limit errors
        await new Promise((resolve) => setTimeout(resolve, 5000));
        return await withRetry(operation, 2, 3000); // Final attempt with fewer retries
      } catch (reconnectError) {
        logger.error("Reconnection attempt failed:", reconnectError);
        throw error;
      }
    }

    throw error;
  }
}

// Connection health check
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error("Database health check failed:", error);
    return false;
  }
}

// Graceful connection cleanup
export async function cleanupConnections(): Promise<void> {
  try {
    await db.$disconnect();
    logger.info("Database connections cleaned up successfully");
  } catch (error) {
    logger.error("Error during connection cleanup:", error);
  }
}
// Connection manager to handle connection limits efficiently
class ConnectionManager {
  private static instance: ConnectionManager;
  private connectionCount = 0;
  private maxConnections = 12; // Higher limit for better throughput
  private connectionQueue: Array<{
    operation: () => Promise<any>;
    resolve: (value: any) => void;
    reject: (error: any) => void;
  }> = [];
  private hourlyConnectionCount = 0;
  private hourlyResetTime = Date.now() + 3600000; // Reset every hour

  static getInstance(): ConnectionManager {
    if (!ConnectionManager.instance) {
      ConnectionManager.instance = new ConnectionManager();
    }
    return ConnectionManager.instance;
  }

  private resetHourlyCountIfNeeded() {
    if (Date.now() > this.hourlyResetTime) {
      this.hourlyConnectionCount = 0;
      this.hourlyResetTime = Date.now() + 3600000;
      logger.info("Hourly connection count reset");
    }
  }

  async acquireConnection<T>(operation: () => Promise<T>): Promise<T> {
    this.resetHourlyCountIfNeeded();

    return new Promise((resolve, reject) => {
      const queuedOperation = { operation, resolve, reject };

      const executeOperation = async () => {
        // Check if we're approaching the hourly limit
        if (this.hourlyConnectionCount >= 450) {
          // Leave buffer before 500 limit
          logger.warn(
            "Approaching hourly connection limit, queuing operation"
          );
          this.connectionQueue.push(queuedOperation);
          return;
        }

        if (this.connectionCount >= this.maxConnections) {
          this.connectionQueue.push(queuedOperation);
          return;
        }

        this.connectionCount++;
        this.hourlyConnectionCount++;

        try {
          const result = await operation();
          resolve(result);
        } catch (error) {
          reject(error);
        } finally {
          this.connectionCount--;
          // Process next operation in queue with minimal delay
          const nextOperation = this.connectionQueue.shift();
          if (nextOperation) {
            setTimeout(() => this.executeQueuedOperation(nextOperation), 50);
          }
        }
      };

      executeOperation();
    });
  }

  private async executeQueuedOperation(queuedOp: {
    operation: () => Promise<any>;
    resolve: (value: any) => void;
    reject: (error: any) => void;
  }) {
    try {
      this.connectionCount++;
      this.hourlyConnectionCount++;
      const result = await queuedOp.operation();
      queuedOp.resolve(result);
    } catch (error) {
      queuedOp.reject(error);
    } finally {
      this.connectionCount--;
      // Process next operation in queue
      const nextOperation = this.connectionQueue.shift();
      if (nextOperation) {
        setTimeout(() => this.executeQueuedOperation(nextOperation), 50);
      }
    }
  }

  getStats() {
    return {
      currentConnections: this.connectionCount,
      queueLength: this.connectionQueue.length,
      hourlyConnections: this.hourlyConnectionCount,
      timeUntilReset: Math.max(0, this.hourlyResetTime - Date.now()),
    };
  }
}

// Enhanced database operation with connection management
export async function managedDbOperation<T>(
  operation: () => Promise<T>
): Promise<T> {
  const connectionManager = ConnectionManager.getInstance();
  return connectionManager.acquireConnection(() => safeDbOperation(operation));
}
// Function to get connection statistics
export function getConnectionStats() {
  const connectionManager = ConnectionManager.getInstance();
  return connectionManager.getStats();
}

// Enhanced database operation with better connection reuse
export async function optimizedDbOperation<T>(
  operation: () => Promise<T>
): Promise<T> {
  const connectionManager = ConnectionManager.getInstance();

  try {
    return await connectionManager.acquireConnection(async () => {
      // Try the operation with shorter timeout first
      return await withRetry(operation, 2, 1000);
    });
  } catch (error: any) {
    // If it's a connection limit error, wait and try once more
    if (
      error.message?.includes("max_connections_per_hour") ||
      error.message?.includes("ERROR 42000 (1226)")
    ) {
      logger.warn("Hit hourly connection limit, implementing delay...");
      await new Promise((resolve) => setTimeout(resolve, 10000)); // 10 second delay
      return await connectionManager.acquireConnection(() => operation());
    }
    throw error;
  }
}
