/* Familjeportalen service worker 1.0: lagrar appen offline och visar notiser som beskriver ärendet.
   Servern skickar bara en tom signal. Telefonen hämtar posten själv och avkrypterar den här lokalt. */
const V='fp-1.5';
const GN={"spinner": "Fidgetspinnern", "tapp": "Tryck så fort du kan", "bubblor": "Poppa bubblorna", "skaka": "Skaka mobilen", "balans": "Håll balansen", "reaktion": "Reaktionstid", "exakt": "Stoppa på 10 sekunder", "simon": "Följ mönstret", "fanga": "Fånga stjärnorna", "rakna": "Huvudräkning", "memory": "Memory", "prickar": "Räkna prickarna", "stader": "Huvudstäder", "sudoku": "Mini-sudoku", "siffer": "Sifferminne"};
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('fp',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('files')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function iget(k){const d=await idb();return new Promise(res=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined)})}
async function iset(k,v){const d=await idb();return new Promise(res=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res()})}
const ub64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s),o=new Uint8Array(r.length);for(let i=0;i<r.length;i++)o[i]=r.charCodeAt(i);return o};
const ECP={name:'ECDH',namedCurve:'P-256'};
async function dec(id,frm,body){const p=id.people[frm];if(!p)return null;const S=crypto.subtle,pub=await S.importKey('jwk',{kty:'EC',crv:'P-256',x:p.p.x,y:p.p.y,ext:true},ECP,false,[]),priv=await S.importKey('jwk',id.priv,ECP,false,['deriveKey']),k=await S.deriveKey({name:'ECDH',public:pub},priv,{name:'AES-GCM',length:256},false,['decrypt']),b=ub64u(body.slice(1));return JSON.parse(new TextDecoder().decode(await S.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))))}
const DNs=['sön','mån','tis','ons','tors','fre','lör'];
function describe(m,pl,id,known){
 const nm=(id.people[m.frm]&&id.people[m.frm].n)||'Någon';
 if(m.kind==='req')return{t:'Kopplingsförfrågan',b:(pl.n||nm)+' vill koppla med dig',tab:'inst'};
 if(m.kind==='acc')return{t:'Kopplad',b:(pl.n||nm)+' godkände kopplingen',tab:'inst'};
 if(m.kind==='rev')return{t:'Koppling borttagen',b:nm+' har tagit bort kopplingen',tab:'inst'};
 if(m.kind==='cmt')return{t:'Ny kommentar',b:nm+': '+String((pl.c&&pl.c.x)||'').slice(0,120),tab:'list'};
 if(m.kind==='chal'){const o=pl.o||{},g=GN[o.g]||'en utmaning',has=o.r&&o.r[m.frm];return{t:'Utmaningen',b:has?nm+' har gjort sitt försök i '+g:nm+' utmanar dig i '+g,tab:'utm'}}
 if(m.kind==='obj'){const o=pl.o||{},ev=pl.t==='e',w=ev?'händelsen':'listan',tab=ev?'kal':'list';
  if(pl.rm){const m=pl.t==='m';return{t:m?'Matlista':ev?'Kalender':'Listor',b:nm+' har tagit bort en delad '+(m?'matlista':ev?'händelse':'lista'),tab:m?'mat':tab}};
  if(pl.t==='p'){const k=(known.p||[]).includes(o.id);return{t:'Kalender',b:k?nm+' har ändrat perioden "'+o.t+'"':nm+' har delat perioden "'+o.t+'" med dig',tab:'kal'}}
  if(pl.t==='m'){const k=(known.m||[]).includes(o.id);return{t:'Matlista',b:k?nm+' har ändrat matlistan "'+o.t+'"':nm+' har delat matlistan "'+o.t+'" med dig',tab:'mat'}}
  const isKnown=(ev?known.e:known.l||[]).includes(o.id);
  if(!ev){const cm=(o.cm||[]).slice(-1)[0];if(isKnown&&cm&&cm.u!==id.uid&&Date.now()-cm.t<300000)return{t:'Listor',b:cm.n+' kommenterade "'+o.t+'": '+String(cm.x).slice(0,100),tab,x:{k:'l',oid:o.id}}}
  if(ev){let d='';if(o.d){const x=new Date(o.d+'T00:00:00');d=' '+DNs[x.getDay()]+' '+x.getDate()+'/'+(x.getMonth()+1)+(o.st?' kl '+o.st:'')}return{t:'Kalender',b:isKnown?nm+' har ändrat "'+o.t+'"'+d:nm+' har delat "'+o.t+'"'+d+' med dig',tab,x:{k:'e',oid:o.id,d:o.d||''}}}
  return{t:'Listor',b:isKnown?nm+' har ändrat listan "'+o.t+'"':nm+' har delat listan "'+o.t+'" med dig',tab,x:{k:'l',oid:o.id}}}
 return null}
async function show(title,body,tag,tab,x){try{const L=(await iget('nlog'))||[];L.push(Object.assign({at:Date.now(),t:title,b:body,tab},x||{}));while(L.length>30)L.shift();await iset('nlog',L)}catch(e){}return self.registration.showNotification(title,{body,tag,icon:'icon-192.png',badge:'icon-192.png',data:{tab,x:x||{}}})}
const hlDaySw=rt=>{const[h,m]=(rt||'03:00').split(':').map(Number);const d=new Date(Date.now()-((h||0)*60+(m||0))*60000);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
async function hlUpd(o,id,frm){const L=(await iget('hls'))||[],i=L.findIndex(x=>x.id===o.id);if(!o.hl){if(i>=0)L.splice(i,1)}else{const e={id:o.id,t:o.t,own:o.owner===id.uid,on:(id.people&&id.people[o.owner]&&id.people[o.owner].n)||'Någon',rt:o.hl.rt||'03:00',it:(o.items||[]).map(x=>[x.id,x.dd||''])};if(i>=0)L[i]=e;else L.push(e)}await iset('hls',L)}
async function onPush(){
 let shown=0;const now=Date.now();
 const rem=(await iget('rem'))||[],done=(await iget('remDone'))||{};
 const hls=(await iget('hls'))||[];
 for(const r of rem){const k=r.id+'@'+r.t;if(r.hl&&r.t<=now+30000&&r.t>now-3600000&&!done[k]){done[k]=1;const h=hls.find(x=>x.id===r.hl);if(h){const day=hlDaySw(h.rt),left=h.it.filter(x=>x[1]!==day).length;if(r.hi){const dn=(h.it.find(x=>x[0]===r.hi)||[])[1]===day;if(!dn){await show('Hjälplista',h.t+': '+(r.it||'en punkt'),k,'list',{k:'l',oid:r.hl});shown++}continue}if(left>0){await show('Hjälplista',r.k==='h'?h.on+'s "'+h.t+'" är inte klar: '+left+(left===1?' punkt':' punkter')+' kvar':h.t+': '+left+(left===1?' punkt':' punkter')+' kvar',k,'list',{k:'l',oid:r.hl});shown++}}continue}
  if(r.t<=now+30000&&r.t>now-3600000&&!done[k]){done[k]=1;const w=r.m>=1440?'om '+r.m/1440+' dag':r.m>=60?'om '+r.m/60+' tim':r.m?'om '+r.m+' min':'nu';await show('Påminnelse',r.title+', '+w,k,'kal',{k:'e',oid:String(r.id||'').split('#')[0]});shown++}}
 Object.keys(done).forEach(k=>{if(+k.split('@')[1]<now-86400000*3)delete done[k]});await iset('remDone',done);
 const id=await iget('id');
 if(id&&id.api){try{const known=(await iget('known'))||{e:[],l:[],c:[]};let since=await iget('nsince');if(since==null)since=0;
  const r=await fetch(id.api+'/api/box?since='+since,{headers:{'X-Uid':id.uid,'X-Auth':id.auth}});
  if(r.ok){const j=await r.json(),out=[];for(const m of j.msgs){since=Math.max(since,m.seq);try{let pl;if(m.body[0]==='P')pl=JSON.parse(new TextDecoder().decode(ub64u(m.body.slice(1))));else pl=await dec(id,m.frm,m.body);if(!pl)continue;if(m.kind==='obj'&&pl.t==='l'&&pl.o&&!pl.rm)await hlUpd(pl.o,id,m.frm);const d=describe(m,pl,id,known);if(d)out.push({...d,seq:m.seq})}catch(e){}}
   await iset('nsince',since);
   if(out.length>3){await show('Familjeportalen',out.length+' nyheter: '+out.slice(0,3).map(x=>x.b).join(' · '),'many',out[0].tab,out[0].x);shown++}else for(const x of out){await show(x.t,x.b,'m'+x.seq,x.tab,x.x);shown++}}}catch(e){}}
 if(!shown){const cl=await self.clients.matchAll({type:'window'});if(!cl.some(c=>c.visibilityState==='visible'))await show('Familjeportalen','Du har nytt i appen','generic','kal')}}
self.addEventListener('push',e=>{e.waitUntil(onPush())});
self.addEventListener('notificationclick',e=>{e.notification.close();const dt=e.notification.data||{},tab=dt.tab||'kal';e.waitUntil((async()=>{try{await iset('npend',Object.assign({at:Date.now(),t:e.notification.title,b:e.notification.body,tab},dt.x||{}))}catch(_){}const cl=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(cl.length){cl[0].focus();cl[0].postMessage({t:'go',tab});cl[0].postMessage({t:'note'});return}return self.clients.openWindow('./')})())});
