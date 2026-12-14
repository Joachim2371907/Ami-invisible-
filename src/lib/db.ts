// Small SQL layer: real PostgreSQL in production (DATABASE_URL),
// embedded PGlite (a file-backed Postgres) for local development.

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Query = <T = any>(text: string, params?: unknown[]) => Promise<T[]>;

interface Db {
  query: Query;
  tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>;
}

const SCHEMA = `
create table if not exists groups (
  id text primary key,
  code text unique not null,
  name text not null,
  budget integer,
  currency text not null default 'FCFA',
  exchange_date text,
  deadline timestamptz,
  admin_token text unique not null,
  status text not null default 'open',
  draw_mode text,
  drawn_at timestamptz,
  draw_error text,
  created_at timestamptz not null default now()
);
create table if not exists participants (
  id text primary key,
  group_id text not null references groups(id) on delete cascade,
  name text not null,
  token text unique not null,
  is_organizer boolean not null default false,
  viewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists participants_name_uniq on participants (group_id, lower(name));
create table if not exists exclusions (
  id text primary key,
  group_id text not null references groups(id) on delete cascade,
  a_id text not null references participants(id) on delete cascade,
  b_id text not null references participants(id) on delete cascade
);
create table if not exists wishes (
  id text primary key,
  participant_id text not null references participants(id) on delete cascade,
  text text not null,
  url text,
  price integer,
  created_at timestamptz not null default now()
);
alter table groups add column if not exists organizer_name text;
alter table participants add column if not exists phone text;
alter table participants add column if not exists pin text;
alter table participants add column if not exists pin_failures integer not null default 0;
alter table participants add column if not exists code_sent_at timestamptz;
alter table participants add column if not exists position integer not null default 0;
update participants set pin = lpad(floor(random() * 10000)::int::text, 4, '0') where pin is null;
create table if not exists rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);
create table if not exists assignments (
  giver_id text primary key references participants(id) on delete cascade,
  receiver_id text not null references participants(id) on delete cascade,
  group_id text not null references groups(id) on delete cascade
);
`;

async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const postgres = (await import("postgres")).default;
    // Serverless (Vercel): few connections, no named prepared statements (Neon pooler).
    const sql = postgres(url, { max: 3, idle_timeout: 20, prepare: false, onnotice: () => {} });
    // Two cold starts may run the schema at once: serialize them with an advisory lock.
    await sql.begin(async (t) => {
      await t.unsafe("select pg_advisory_xact_lock(727274)");
      await t.unsafe(SCHEMA);
    });
    const wrap = (s: any): Query => (text, params = []) => s.unsafe(text, params as any[]);
    return {
      query: wrap(sql),
      tx: (fn) => sql.begin((t) => fn(wrap(t))) as any,
    };
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL manquant : connecte une base Neon au projet Vercel (onglet Storage).");
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
  const { mkdirSync } = await import("node:fs");
  mkdirSync(dir, { recursive: true });
  const pg = new PGlite(dir);
  await pg.exec(SCHEMA);
  const wrap = (c: any): Query => async (text, params = []) => (await c.query(text, params)).rows;
  return {
    query: wrap(pg),
    tx: (fn) => pg.transaction((t) => fn(wrap(t))),
  };
}

const g = globalThis as unknown as { __amiDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  g.__amiDb ??= createDb().catch((e) => {
    g.__amiDb = undefined;
    throw e;
  });
  return g.__amiDb;
}
