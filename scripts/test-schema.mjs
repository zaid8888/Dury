import {readdirSync,readFileSync} from 'node:fs'
export async function setup(db){
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
    create table auth.mfa_factors(user_id uuid,status text,factor_type text);
    create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('aal',current_setting('dury.aal',true),'session_id',coalesce(current_setting('dury.sid',true),current_setting('dury.actor',true)))$$;
    create function auth.uid() returns uuid language sql as $$select nullif(current_setting('dury.actor',true),'')::uuid$$`)
  for (const file of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync('supabase/migrations/' + file, 'utf8'))
  }
}
