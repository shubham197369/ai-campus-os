// lib/db.ts
import mysql from 'mysql2/promise';

const host = process.env.DATABASE_HOST;
const port = Number(process.env.DATABASE_PORT);
const user = process.env.DATABASE_USER;
const password = process.env.DATABASE_PASSWORD;
const database = process.env.DATABASE_NAME;

if (!host || !port || !user || !database) {
  throw new Error(
    'Missing required database environment variables (DATABASE_HOST, DATABASE_PORT, DATABASE_USER, DATABASE_NAME)'
  );
}

const poolConfig = {
  host,
  port,
  user,
  password: process.env.DATABASE_PASSWORD || process.env.DB_PASSWORD || '',
  database,
  waitForConnections: true,
  connectionLimit: 30,
  queueLimit: 0,
};

// 1. Primary Master Pool (For Writes: INSERT, UPDATE, DELETE)
const primaryPool = mysql.createPool(poolConfig);

// 2. Replica Slaves Pools (For Reads: SELECT) - Load balanced across 2 Replicas
const replicaPools = [
  mysql.createPool({
    ...poolConfig,
    host: process.env.DATABASE_REPLICA_1_HOST || host,
  }),
  mysql.createPool({
    ...poolConfig,
    host: process.env.DATABASE_REPLICA_2_HOST || host,
  }),
];

const replicaLoads = [0, 0];

function getLeastLoadedReplicaPool() {
  let minIndex = 0;
  for (let i = 1; i < replicaPools.length; i++) {
    if (replicaLoads[i] < replicaLoads[minIndex]) {
      minIndex = i;
    }
  }
  return { pool: replicaPools[minIndex], index: minIndex };
}

export const db = {
  query: async (sql: string, params?: any) => {
    const trimmedSql = sql.trim().toLowerCase();

    if (trimmedSql.startsWith('select')) {
      const { pool, index } = getLeastLoadedReplicaPool();
      replicaLoads[index]++;
      try {
        return await pool.query(sql, params);
      } catch (err) {
        return await primaryPool.query(sql, params);
      } finally {
        replicaLoads[index]--;
      }
    } else {
      return await primaryPool.query(sql, params);
    }
  },

  execute: async (sql: string, params?: any) => {
    const trimmedSql = sql.trim().toLowerCase();
    if (trimmedSql.startsWith('select')) {
      const { pool, index } = getLeastLoadedReplicaPool();
      replicaLoads[index]++;
      try {
        return await pool.execute(sql, params);
      } catch (err) {
        return await primaryPool.execute(sql, params);
      } finally {
        replicaLoads[index]--;
      }
    } else {
      return await primaryPool.execute(sql, params);
    }
  },
};