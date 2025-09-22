import { Client, ClientConfig, Pool } from 'pg';

const config: ClientConfig = {
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT) ?? 5432,
  database: process.env.PGDATABASE,
};

const pool: Pool = new Pool();

export const client: Client = new Client(config);

export const query = (text: string, params?: unknown[]) => {
  return pool.query(text, params);
}
