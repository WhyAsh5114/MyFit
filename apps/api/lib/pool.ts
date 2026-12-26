import pg from 'pg';
import { env } from './env.js';

/**
 * Plain `pg` pool for everything that talks to Postgres outside the Prisma 8
 * contract: better-auth's tables.
 */
export const pool = new pg.Pool({ connectionString: env.DATABASE_URL, ssl: false });

// An idle connection drops when Postgres restarts. Without a listener, that error ends the process;
// the pool opens a new connection for the next query. Only the message is logged, because the error
// also carries the client, with its password.
pool.on('error', (error) => console.error('Lost an idle Postgres connection:', error.message));
