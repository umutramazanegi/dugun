import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const baseConfig = {
  user: process.env.DB_USER || 'dugun_user',
  password: process.env.DB_PASSWORD || 'dugun.1',
  database: process.env.DB_DATABASE || 'dugun',
  port: parseInt(process.env.DB_PORT || '1433'),
  options: {
    trustServerCertificate: true
  }
};

let pool: sql.ConnectionPool | null = null;

export async function getConnection(): Promise<sql.ConnectionPool> {
  if (pool && pool.connected) {
    return pool;
  }

  // List of server hosts to attempt in priority order
  const serversToTry = Array.from(new Set([
    process.env.DB_SERVER,
    '213.142.148.209',
    'localhost',
    '127.0.0.1'
  ].filter(Boolean) as string[]));

  // Try false first (common for local SQL Server without SSL certs), then true
  const encryptOptions = process.env.DB_ENCRYPT !== undefined 
    ? [process.env.DB_ENCRYPT === 'true', process.env.DB_ENCRYPT !== 'true']
    : [false, true];

  let lastError: any = null;

  for (const serverHost of serversToTry) {
    for (const encrypt of encryptOptions) {
      try {
        const config: sql.config = {
          ...baseConfig,
          server: serverHost,
          options: {
            ...baseConfig.options,
            encrypt
          },
          connectionTimeout: 5000,
          requestTimeout: 15000
        };

        const testPool = new sql.ConnectionPool(config);
        await testPool.connect();
        pool = testPool;
        console.log(`Connected to MSSQL Database on ${serverHost} (encrypt: ${encrypt})`);
        return pool;
      } catch (err) {
        lastError = err;
        console.warn(`Attempt to connect MSSQL on ${serverHost} (encrypt: ${encrypt}) failed: ${(err as Error).message}`);
      }
    }
  }

  console.error('All MSSQL database connection attempts failed!', lastError);
  throw lastError;
}

