import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

export const dbConfig = {
  user: 'dugun_user',
  password: 'dugun.1',
  server: '213.142.148.209',
  database: 'dugun',
  port: 1433,
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

let pool: sql.ConnectionPool | null = null;

export async function getConnection() {
  if (!pool) {
    try {
      pool = await sql.connect(dbConfig);
      console.log('Connected to MSSQL Database');
    } catch (err) {
      console.error('Database connection failed!', err);
      throw err;
    }
  }
  return pool;
}
