// lib/db.ts
import mysql from 'mysql2/promise';

const dbPort = Number(process.env.DATABASE_PORT) || 3306;

// 1. Primary Master Pool (For Writes: INSERT, UPDATE, DELETE)
const primaryPool = mysql.createPool({
  host: process.env.DATABASE_HOST || 'localhost',
  port: dbPort,
  user: process.env.DATABASE_USER || 'root',
  password: process.env.DATABASE_PASSWORD || '',
  database: process.env.DATABASE_NAME || 'ai_campus_os',
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0,
});

// 2. Replica Slaves Pools (For Reads: SELECT) - Load balanced across 2 Replicas
const replicaPools = [
  mysql.createPool({
    host: process.env.DATABASE_REPLICA_1_HOST || process.env.DATABASE_HOST || 'localhost',
    port: dbPort,
    user: process.env.DATABASE_USER || 'root',
    password: process.env.DATABASE_PASSWORD || '',
    database: process.env.DATABASE_NAME || 'ai_campus_os',
    waitForConnections: true,
    connectionLimit: 20,
    queueLimit: 0,
  }),
  mysql.createPool({
    host: process.env.DATABASE_REPLICA_2_HOST || process.env.DATABASE_HOST || 'localhost',
    port: dbPort,
    user: process.env.DATABASE_USER || 'root',
    password: process.env.DATABASE_PASSWORD || '',
    database: process.env.DATABASE_NAME || 'ai_campus_os',
    waitForConnections: true,
    connectionLimit: 20,
    queueLimit: 0,
  })
];

// Active request counters for each replica to handle Least-Load Balancing
const replicaLoads = [0, 0];

function getLeastLoadedReplicaPool() {
  // Find the replica with the minimum active load
  let minIndex = 0;
  for (let i = 1; i < replicaPools.length; i++) {
    if (replicaLoads[i] < replicaLoads[minIndex]) {
      minIndex = i;
    }
  }
  return { pool: replicaPools[minIndex], index: minIndex };
}

// Smart wrapper maintaining your exact `db.query` and `db.execute` syntax across the app
export const db = {
  query: async (sql: string, params?: any) => {
    const trimmedSql = sql.trim().toLowerCase();
    
    // Agar query SELECT hai, toh Least-Load Balanced Replica se read karega
    if (trimmedSql.startsWith('select')) {
      const { pool, index } = getLeastLoadedReplicaPool();
      replicaLoads[index]++; // Track load increment
      try {
        return await pool.query(sql, params);
      } catch (err) {
        return await primaryPool.query(sql, params);
      } finally {
        replicaLoads[index]--; // Decrement load when query finishes
      }
    } 
    
    // Agar query INSERT, UPDATE, DELETE hai, toh Primary (Master) DB par jayegi
    else {
      return await primaryPool.query(sql, params);
    }
  },

  // Supporting execute method with least-load balancing as well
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
  }
};