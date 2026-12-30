import fs from 'node:fs';
import {load} from 'cheerio';
const root=new URL('../',import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root),'utf8');
const write=(p,v)=>fs.writeFileSync(new URL(p,root),v);
const sources=JSON.parse(read('data/sources.json'));
let html=read('index.html');
const marker=/const updateData=(\[[\s\S]*?\]);function render\(\)/;
const m=html.match(marker);
if(!m)throw Error('Cannot locate updateData array');
const records=JSON.parse(m[1]);
const known=new Set(records.map(r=>r[6].split('#')[0]));
const candidates=[];const errors=[];
const re=/(药品|药物|生产|质量|GMP|变更|注册|检验|指导原则|召回|不良反应|监管|ICH|原料药|审评|上市|药典)/i;
function dateFrom(t){let m=t.match(/(20\d{2})[年.\/-](\d{1,2})[月.\/-](\d{1,2})/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:null}
for(const source of sources.filter(x=>x.enabled)){
 try{
  const response=await fetch(source.url,{headers:{'User-Agent':'Mozilla/5.0 (compatible; RegulatoryHubMonitor/1.0; research)'},signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error(`HTTP ${response.status}`);
  const $=load(await response.text());let added=0;
  $('a[href]').each((_,a)=>{
   const title=$(a).text().replace(/\s+/g,' ').trim();
   if(title.length<15||title.length>180||!re.test(title))return;
   let url;try{url=new URL($(a).attr('href'),source.url)}catch{return}
   if(url.protocol!=='https:'||url.hostname!==source.host||url.pathname===new URL(source.url).pathname||known.has(url.href))return;
   const context=$(a).parent().text().replace(/\s+/g,' ').slice(0,350);
   const date=dateFrom(context)||dateFrom($(a).closest('li,tr,div').text())||dateFrom(url.pathname);
   if(!date)return; // Never fabricate a publication date
   const today=new Date().toISOString().slice(0,10);
   if(date>today||date<'2026-01-01')return;
   known.add(url.href);added++;
   const category=/征求意见|公开征求/.test(title)?'征求意见':/指导原则/.test(title)?'指导原则':'监管动态';
   const important=/生产|GMP|质量|变更|召回|原料药|药品检查/.test(title)?1:0;
   candidates.push([date,source.region,source.name,category,title,'自动发现，内容及适用性待人工核实。',url.href,important]);
  });
  console.log(`${source.name}: ${added} candidates`);
 }catch(e){errors.push(`${source.name} ${source.url}: ${e.message}`)}
}
// Automatically publish discoveries as clearly unverified, never assert legal effect.
const all=[...records,...candidates].sort((a,b)=>b[0].localeCompare(a[0])).slice(0,1000);
html=html.replace(marker,`const updateData=${JSON.stringify(all)};function render()`);
write('index.html',html);
write('data/sync-status.json',JSON.stringify({checkedAt:new Date().toISOString(),added:candidates.length,errors,enabled:sources.filter(s=>s.enabled).map(s=>s.url)},null,2));
console.log(`Added ${candidates.length}; errors ${errors.length}`);
if(errors.length===sources.filter(x=>x.enabled).length)process.exitCode=1;
