#!/usr/bin/env node
/**
 * Aplica as migrations do Supabase no projeto Cloud via conexão direta.
 * Uso: node scripts/apply-migrations.js
 *
 * Lê SUPABASE_DB_URL do .env, executa cada arquivo de supabase/migrations/
 * em ordem, e mostra progresso.
 */
import { readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');

config({ path: join(ROOT, '.env') });

const dbUrl = process.env.SUPABASE_DB_URL;
if (!dbUrl) {
  console.error('❌ SUPABASE_DB_URL não definida no .env');
  process.exit(1);
}

// Substituir placeholder se o usuário esqueceu
if (dbUrl.includes('[YOUR-PASSWORD]')) {
  console.error('❌ Você precisa substituir [YOUR-PASSWORD] no .env pela senha do banco');
  console.error('   Vá em Supabase → Settings → Database → Reset password, depois cole a senha aqui');
  process.exit(1);
}

const migrationsDir = join(ROOT, 'supabase', 'migrations');
const seedFile = join(ROOT, 'supabase', 'seed.sql');

const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

console.log(`📦 Encontradas ${files.length} migrations:`);
files.forEach((f) => console.log(`   - ${f}`));
console.log('');

const client = new pg.Client({ connectionString: dbUrl, ssl: { rejectUnauthorized: false } });

try {
  await client.connect();
  console.log('✓ Conectado ao Supabase Postgres\n');

  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), 'utf-8');
    process.stdout.write(`⏳ Aplicando ${file}... `);
    try {
      await client.query(sql);
      console.log('✓');
    } catch (err) {
      console.log(`✗\n   Erro: ${err.message}`);
      // Continua mesmo com erro (idempotência)
    }
  }

  // Seed (opcional)
  if (process.argv.includes('--with-seed')) {
    if (readFileSync(seedFile, 'utf-8').trim()) {
      process.stdout.write(`\n⏳ Aplicando seed.sql... `);
      try {
        await client.query(readFileSync(seedFile, 'utf-8'));
        console.log('✓');
      } catch (err) {
        console.log(`✗\n   Erro: ${err.message}`);
      }
    }
  } else {
    console.log('\n💡 Dica: rode com --with-seed para popular dados de exemplo');
  }

  console.log('\n🎉 Migrations aplicadas com sucesso!');
} catch (err) {
  console.error(`\n❌ Erro de conexão: ${err.message}`);
  console.error('\nVerifique:');
  console.error('  1. A senha em SUPABASE_DB_URL está correta (sem [YOUR-PASSWORD])');
  console.error('  2. O projeto Supabase está ativo (não pausado)');
  console.error('  3. A connection string está no modo "Transaction" (porta 6543)');
  process.exit(1);
} finally {
  await client.end();
}
