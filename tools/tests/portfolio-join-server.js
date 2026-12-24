const http=require('http'),fs=require('fs'),vm=require('vm');
let clock=Date.now(), seq=0; const props={};
class F{constructor(n,c,p){this.n=n;this.c=c;this.p=p;this.id='f'+(++seq);clock=Math.max(clock+1,Date.now());this.d=new Date(clock);this.tr=false;ALL[this.id]=this}
 getId(){return this.id}isTrashed(){return this.tr}setTrashed(v){this.tr=v}getName(){return this.n}getSize(){return this.c.length}getDateCreated(){return this.d}getUrl(){return 'u'}getBlob(){return BL(this.c)}}
const zlib=require('zlib'); function BL(c,n){ return {c,n,getDataAsString(){return Buffer.isBuffer(this.c)?this.c.toString('utf8'):this.c},getBytes(){return Buffer.isBuffer(this.c)?this.c:Buffer.from(this.c)},setContentType(){return this},setName(x){this.n=x;return this}} }
const ALL={}; const iter=a=>{let i=0;return{hasNext:()=>i<a.length,next:()=>a[i++]}};
class D{constructor(n){this.n=n;this.f=[];this.d=[];this.id='d'+(++seq);DIR[this.id]=this}getId(){return this.id}isTrashed(){return false}getName(){return this.n}getUrl(){return 'u'}
 getFoldersByName(n){return iter(this.d.filter(x=>x.n===n))}createFolder(n){const x=new D(n);this.d.push(x);return x}getFolders(){return iter(this.d.slice())}getFiles(){return iter(this.f.slice())}createFile(n,c){if(typeof n==='object'){c=n.c;n=n.n}const x=new F(n,c,this);this.f.push(x);return x}}
const DIR={}; const root=new D('root');
const src=fs.readFileSync(''+(process.env.REPO||'.')+'/tools/backend-portfolio-state.gs','utf8');
const g={console,JSON,String,Number,Object,Date,Math,Error,
 DriveApp:{getFileById:i=>{if(!ALL[i])throw Error('x');return ALL[i]},getFolderById:i=>DIR[i],getFoldersByName:n=>root.getFoldersByName(n),createFolder:n=>root.createFolder(n)},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v}})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 Utilities:{formatDate:d=>d.toISOString().slice(0,16).replace('T',' ').replace(':',''),newBlob:(c,t,n)=>BL(c,n),gzip:b=>BL(zlib.gzipSync(b.getBytes())),ungzip:b=>BL(zlib.gunzipSync(b.getBytes())),base64Encode:b=>Buffer.from(b).toString('base64'),base64Decode:s=>Buffer.from(s,'base64')},MimeType:{PLAIN_TEXT:'t',CSV:'c'}};
vm.createContext(g); vm.runInContext(`var PF_ROOT_NAME="R";var PF_TYPES={trade:'Trade files',ledger:'Ledger',dp:'DP holdings'};
function pfFolder_(p,n){var it=p.getFoldersByName(n);return it.hasNext()?it.next():p.createFolder(n)}
function pfRoot_(){var it=DriveApp.getFoldersByName(PF_ROOT_NAME);return it.hasNext()?it.next():DriveApp.createFolder(PF_ROOT_NAME)}
function pfLock_(fn){return fn()}
function pfSave_(b){var tf=pfFolder_(pfRoot_(),PF_TYPES[b.type]),out=[];b.files.forEach(function(f){var cf=pfFolder_(tf,f.client),x=cf.createFile(f.client+' '+PF_TYPES[b.type]+' '+b.stamp+' ('+b.name+').csv',f.csv);out.push({client:f.client,id:x.getId(),folder:'u'})});return JSON.stringify({ok:true,type:PF_TYPES[b.type],saved:out})}
`+src,g);
const n={conflict:0,saved:0,csv:0}; const sl=ms=>new Promise(r=>setTimeout(r,ms));
http.createServer((q,r)=>{let b='';q.on('data',x=>b+=x);q.on('end',async()=>{ r.setHeader('access-control-allow-origin','*');r.setHeader('content-type','text/plain'); if(q.url==='/stat')return r.end(JSON.stringify(Object.assign({files:Object.values(ALL).filter(f=>!f.tr&&/state/.test(f.n)).length},n)));
 let o;const x=JSON.parse(b||'{}'),J=+(process.env.JIT||0); await sl(Math.random()*J);
 try{ switch(x.action){case'pf_state_head':o=g.pfStateHead_();break;case'pf_state_load':o=g.pfStateLoad_(x);n.gzl=(n.gzl||0)+(x.gz?1:0);break;case'pf_state_save':o=g.pfStateSave_(x);n.gzsv=(n.gzsv||0)+(x.gzs?1:0);n[/conflict/.test(o.slice(0,20))?'conflict':'saved']++;break;case'pf_load':o=g.pfLoad_(x);n.csv=JSON.parse(o).files.filter(f=>f.csv!=null).length;n.meta=JSON.parse(o).files.length;break;case'pf_clear':o=g.pfClear_();break;case'pf_save':x.stamp=x.stamp||'2026-12-22 0900';o=g.pfSave_(x);break;default:o='{"ok":true,"links":[]}'} }catch(e){o=JSON.stringify({error:String(e)})}
 await sl(Math.random()*J); r.end(o); })}).listen(8099);
