// Development-only seed exporter; does not connect to a database.
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const source=fs.readFileSync(new URL('../src/server/demo.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
const context={exports:{}};vm.runInNewContext(compiled.outputText,context,{timeout:1000});
const data=context.exports.demoData;
const quote=value=>value===null?'null':typeof value==='boolean'||typeof value==='number'?String(value):`'${(typeof value==='object'?JSON.stringify(value):String(value)).replaceAll("'","''")}'`;
const insert=(table,rows)=>rows.map(row=>`insert into public.${table} (${Object.keys(row).join(',')}) values (${Object.values(row).map(quote).join(',')}) on conflict do nothing;`).join('\n');
let sql='-- DEVELOPMENT / REVIEW DATA ONLY. Profiles, events, projects and stories are fictional.\n-- Never load into institutional production data without editorial approval.\n';
for(const name of ['artists','events','projects','posts','opportunities'])sql+=insert(name,data[name].map(({categories,...row})=>row))+'\n';
sql+=insert('artistic_categories',data.categories)+'\n';
for(const category of data.categories)sql+=`update public.artistic_categories set name=${quote(category.name)},slug=${quote(category.slug)},sort_order=${category.sort_order} where id=${quote(category.id)};\n`;
const {navigation,...settings}=data.settings;
sql+=insert('site_settings',[{key:'global',value:settings}])+'\n';
sql+=insert('navigation_menus',[{id:'80000000-0000-4000-8000-000000000001',name:'Menu principal',slug:'principal',is_active:true}])+'\n';
sql+=insert('navigation_items',navigation.map((item,index)=>({...item,id:`81000000-0000-4000-8000-${String(index+1).padStart(12,'0')}`,menu_id:'80000000-0000-4000-8000-000000000001'})))+'\n';
for(const {sections,...page} of data.pages){sql+=insert('pages',[page])+'\n';if(sections)sql+=insert('page_sections',sections.map((section,index)=>({...section,id:`71000000-0000-4000-8000-${String(index+1).padStart(12,'0')}`})))+'\n';}
sql+=insert('artist_categories',data.artists.flatMap(artist=>(artist.categories??[]).map(category=>({artist_id:artist.id,category_id:category.id}))))+'\n';
sql+=insert('event_artists',[{event_id:data.events[0].id,artist_id:data.artists[1].id},{event_id:data.events[2].id,artist_id:data.artists[2].id}])+'\n';
sql+=insert('project_artists',[{project_id:data.projects[0].id,artist_id:data.artists[0].id},{project_id:data.projects[1].id,artist_id:data.artists[1].id}])+'\n';
sql+=insert('galleries',[{id:'90000000-0000-4000-8000-000000000001',title:'Processos de criação · demonstração',slug:'processos-criativos-demo',description:'Galeria de demonstração; fotografias editoriais de referência.',image_url:'/images/photo-laboratorio.webp',status:'published',published_at:'2026-11-02T08:00:00+02:00',is_demo:true}])+'\n';
for(const name of ['events','projects','posts'])for(const row of data[name])sql+=`update public.${name} set image_url=${quote(row.image_url)} where id=${quote(row.id)} and is_demo=true;\n`;
fs.writeFileSync(new URL('seed.sql',import.meta.url),sql);
