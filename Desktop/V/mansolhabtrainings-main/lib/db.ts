import { PrismaClient } from "@prisma/client";
import { logger } from "./utils";

declare global {
  var prisma: PrismaClient | undefined
}

// Create a singleton instance with optimized connection settings
const createPrismaClient = () => {
  return new PrismaClient({
    // Enhanced logging and error handling
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    // Add error formatting for better debugging
    errorFormat: 'pretty',
    // Optimize connection pool settings
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });
};

export const db = globalThis.prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.prisma = db;
}

// Enhanced connection management with periodic cleanup
let connectionCleanupInterval: NodeJS.Timeout | null = null;
let connectionHealthInterval: NodeJS.Timeout | null = null;

// Graceful shutdown handling
if (typeof window === 'undefined') {
  // Set up periodic connection health check every 2 minutes
  connectionHealthInterval = setInterval(async () => {
    try {
      await db.$queryRaw`SELECT 1`;
    } catch (error) {
      logger.warn('Connection health check failed, attempting reconnection:', error);
      try {
        await db.$disconnect();
        await db.$connect();
      } catch (reconnectError) {
        logger.error('Reconnection failed:', reconnectError);
      }
    }
  }, 2 * 60 * 1000); // 2 minutes

  // Set up periodic connection cleanup every 10 minutes
  connectionCleanupInterval = setInterval(async () => {
    try {
      // Force disconnect idle connections
      await db.$disconnect();
      // Small delay before reconnecting
      await new Promise(resolve => setTimeout(resolve, 1000));
      // Reconnect with fresh pool
      await db.$connect();
    } catch (error) {
      logger.error('Connection cleanup error:', error);
    }
  }, 10 * 60 * 1000); // 10 minutes

  process.on('beforeExit', async () => {
    if (connectionCleanupInterval) {
      clearInterval(connectionCleanupInterval);
    }
    if (connectionHealthInterval) {
      clearInterval(connectionHealthInterval);
    }
    await db.$disconnect();
  });
  
  process.on('SIGINT', async () => {
    if (connectionCleanupInterval) {
      clearInterval(connectionCleanupInterval);
    }
    if (connectionHealthInterval) {
      clearInterval(connectionHealthInterval);
    }
    await db.$disconnect();
    process.exit(0);
  });
  
  process.on('SIGTERM', async () => {
    if (connectionCleanupInterval) {
      clearInterval(connectionCleanupInterval);
    }
    if (connectionHealthInterval) {
      clearInterval(connectionHealthInterval);
    }
    await db.$disconnect();
    process.exit(0);
  });
}

// Helper function for safe database operations with automatic retry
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
      
      // Check if it's a connection error
      if (error.code === 'P1001' || error.message?.includes('max_user_connections')) {
        logger.warn(`Database connection attempt ${attempt} failed, retrying...`);
        
        // Disconnect and reconnect
        try {
          await db.$disconnect();
          await db.$connect();
        } catch (reconnectError) {
          logger.error('Reconnection failed:', reconnectError);
        }
        
        // Wait before retry
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, delay * attempt));
        }
      } else {
        // Non-connection error, don't retry
        throw error;
      }
    }
  }
  
  throw lastError!;
}

