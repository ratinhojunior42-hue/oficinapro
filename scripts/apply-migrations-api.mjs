#!/usr/bin/env node
/**
 * Aplica migrations e seed no Supabase Cloud via Management API.
 * Uso: node scripts/apply-migrations-api.mjs
 */
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

config({ path: join(ROOT, '.env') });

const PROJECT_REF = 'ynukqijuivoqhkukdflj';
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
if (!TOKEN) {
  console.error('❌ SUPABASE_ACCESS_TOKEN não definida');
  process.exit(1);
}

const MIGRATIONS_DIR = join(ROOT, 'supabase', 'migrations');
const SEED_FILE = join(ROOT, 'supabase', 'seed.sql');

async function exec(query, label) {
  console.log(`⏳ ${label}...`);
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    const text = await res.text();
    // Ignora erros idempotentes
    if (
      text.includes('already exists') ||
      text.includes('duplicate') ||
      text.includes('does not exist') // caso queira dropar antes
    ) {
      console.log(`   ⚠️  Ignorado: ${text.slice(0, 100)}`);
      return;
    }
    console.log(`   ✗ ${text.slice(0, 500)}`);
    throw new Error(label);
  }
  console.log(`   ✓`);
}

const files = readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith('.sql'))
  .sort();

console.log(`📦 ${files.length} migrations a aplicar:\n`);
files.forEach((f) => console.log(`   - ${f}`));
console.log('');

for (const f of files) {
  const sql = readFileSync(join(MIGRATIONS_DIR, f), 'utf-8');
  await exec(sql, f);
}

console.log('\n⏳ Aplicando seed...');
const seedSql = readFileSync(SEED_FILE, 'utf-8');
await exec(seedSql, 'seed.sql');

console.log('\n🎉 Tudo aplicado! Validando...');

// Validação: contar clientes e peças
const clientes = await fetch(
  `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
  {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'select count(*) as total from public.clientes;' }),
  },
).then((r) => r.json());
console.log(`✓ Clientes: ${clientes[0]?.total}`);

const pecas = await fetch(
  `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
  {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'select count(*) as total from public.pecas;' }),
  },
).then((r) => r.json());
console.log(`✓ Peças: ${pecas[0]?.total}`);

const usuarios = await fetch(
  `https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`,
  {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: "select count(*) as total from auth.users where email like '%@oficinapro.demo';" }),
  },
).then((r) => r.json());
console.log(`✓ Usuários de demo: ${usuarios[0]?.total}`);

console.log('\n✅ Setup completo!');
console.log('\nLogin:');
console.log('  admin@oficinapro.demo / admin123');
console.log('  operacional@oficinapro.demo / operacional123');
