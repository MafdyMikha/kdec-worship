// Optional isolated PostgreSQL check that privileged functions are not exposed
// to signed-out or unprivileged callers. npm test needs no service.
import {readFile} from 'node:fs/promises'
import {isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'
const modulePath=process.env.KDEC_PGLITE_MODULE
if(!modulePath||!isAbsolute(modulePath))throw new Error('Set KDEC_PGLITE_MODULE to an isolated @electric-sql/pglite/dist/index.js installation.')
const moduleUrl=pathToFileURL(modulePath)
const {PGlite}=await import(moduleUrl.href)
const {uuid_ossp}=await import(new URL('./contrib/uuid_ossp.js',moduleUrl).href)
const read=file=>readFile(new URL(`../${file}`,import.meta.url),'utf8')
const upgradeChain=['MIGRATION_dynamic_roles_admin.sql','MIGRATION_qa_hardening.sql','MIGRATION_song_bulk_management.sql','MIGRATION_rehearsal_before_service.sql','MIGRATION_quarterly_scheduling.sql','MIGRATION_unified_calendar.sql','MIGRATION_attendance_custom_events.sql','MIGRATION_web_push.sql','MIGRATION_ministry_insights.sql']
// Reproduce Supabase's default privileges, which grant new public functions to
// anon and authenticated directly rather than only through PUBLIC.
const supabaseDefaults='create role anon;create role authenticated;create role service_role bypassrls;alter default privileges in schema public grant execute on functions to anon,authenticated;'
const exposedBefore="select has_function_privilege('anon','public.upsert_song_text_content(uuid,text,text,jsonb,text,text)','execute') as exposed"
for(const upgrade of [false,true]){
 const db=new PGlite({extensions:{uuid_ossp}})
 const label=upgrade?'upgrade':'fresh'
 try{
  await db.exec(supabaseDefaults)
  const run=async(file,sql)=>{try{await db.exec(sql??await read(file));console.log(`PASS ${label}: ${file}`)}catch(error){throw new Error(`${label} ${file}: ${error.message}\n${error.where||''}`)}}
  await run('test/sql/auth-stub.sql');await run('test/sql/storage-stub.sql')
  if(upgrade){
   await run('supabase-schema-FULL.sql (before feature sections)',(await read('supabase-schema-FULL.sql')).split('-- BEGIN ministry feature prerequisites')[0])
   for(const file of upgradeChain)await run(file)
   const {rows}=await db.query(exposedBefore)
   if(!rows[0].exposed)throw new Error('Test setup does not reproduce the exposed-function bug.')
   console.log('PASS upgrade: exposure reproduced before the lockdown')
   const {readdir}=await import('node:fs/promises')
   for(const file of (await readdir(new URL('../supabase/migrations/',import.meta.url))).filter(name=>name.endsWith('.sql')&&!name.includes('function_grants_lockdown')).sort())await run(`supabase/migrations/${file}`)
   await run('supabase/migrations/20261206130000_function_grants_lockdown.sql');await run('supabase/migrations/20261206130000_function_grants_lockdown.sql (rerun)',await read('supabase/migrations/20261206130000_function_grants_lockdown.sql'))
  }else await run('supabase-schema-FULL.sql')
  await run('test/sql/function-grants.sql')
 }finally{await db.close()}
}
