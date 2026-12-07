/* J&T Cargo DC log: app.js
   1. Data and helpers    2. Returns and entries    3. Dashboard and history
   4. Backup and export   5. Sign-in and session    6. Loading screen (boot)    7. Drop-down    8. Start-up */
const KEY='jt_dc_log_v2',THEME_KEY='jt_dc_theme';let cfg={hub:'J&T Cargo Distribution Center',leaders:[],staff:[]},db=[];
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const today=()=>iso(new Date()),tm=()=>new Date().toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'});
const fd=d=>new Date(d+'T00:00:00').toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'});
const sum=(a,k)=>a.reduce((s,x)=>s+x[k],0),lines=v=>$(v).value.split('\n').map(s=>s.trim()).filter(Boolean);
const num=id=>Math.max(0,parseInt($(id).value)||0);
const STOCK={pda:39,radio:11};
function returnedCount(x,k){
 const field=k==='pda'?'returnedPda':'returnedRadio',total=Math.max(0,Number(x[k])||0);
 if(x[field]!==undefined&&Number.isFinite(Number(x[field])))return Math.min(total,Math.max(0,Number(x[field])));
 return x.ret?total:0;
}
const remainingCount=(x,k)=>Math.max(0,(Number(x[k])||0)-returnedCount(x,k));
const fullyReturned=x=>remainingCount(x,'pda')===0&&remainingCount(x,'radio')===0;
const available=k=>Math.max(0,STOCK[k]-db.reduce((s,x)=>s+remainingCount(x,k),0));
let returnId=null;
function load(){try{db=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){db=[]}}
function store(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Could not save. Export a backup.')}}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600)}
function setTheme(theme,persist){
 const dark=theme==='dark',label=dark?'Switch to light mode':'Switch to dark mode';
 document.documentElement.dataset.theme=dark?'dark':'light';
 $('#themeToggle').setAttribute('aria-label',label);
 $('#themeToggle').setAttribute('title',label);
 $('#themeToggle').setAttribute('aria-pressed',String(dark));
 $('#themeLabel').textContent=dark?'Light mode':'Dark mode';
 if(persist)try{localStorage.setItem(THEME_KEY,dark?'dark':'light')}catch(e){toast('Theme changed, but could not be saved for next time.')}
}
function initTheme(){
 let theme='light';
 try{theme=localStorage.getItem(THEME_KEY)==='dark'?'dark':'light'}catch(e){toast('Could not load saved theme. Using light mode.')}
 setTheme(theme,false);
}
$('#themeToggle').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark',true));
initTheme();
function tab(n){document.body.dataset.tab=n;$$('.tab').forEach(s=>s.classList.toggle('on',s.id===n));$$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===n));render()}
function clock(){const d=new Date();$('#clk').textContent=d.toLocaleTimeString('en-PH');$('#dt').textContent=d.toLocaleDateString('en-PH',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}
function retBtn(x){
 if(!(x.pda||x.radio))return '-';
 return fullyReturned(x)?`<span class="ok">Fully returned${x.ret?' at '+esc(x.ret):''}</span>`:`<button class="s" data-a="ret" data-id="${x.id}">Record Return</button>`;
}
function openReturn(x){
 returnId=x.id;
 const pda=remainingCount(x,'pda'),radio=remainingCount(x,'radio');
 $('#returnPda').max=pda;$('#returnPda').value=pda;
 $('#returnRadio').max=radio;$('#returnRadio').value=radio;
 $('#returnSummary').textContent=`${x.leader}: ${pda} PDA(s) and ${radio} radio(s) still out.`;
 $('#returnDialog').showModal();
}
$('#returnForm').addEventListener('submit',ev=>{
 ev.preventDefault();
 const x=db.find(r=>r.id===returnId);
 if(!x){$('#returnDialog').close();return toast('Record not found.')}
 const pda=num('#returnPda'),radio=num('#returnRadio');
 if(pda>remainingCount(x,'pda'))return toast('The PDA return exceeds the outstanding quantity.');
 if(radio>remainingCount(x,'radio'))return toast('The radio return exceeds the outstanding quantity.');
 if(!pda&&!radio)return toast('Enter at least one returned item.');
 x.returnedPda=returnedCount(x,'pda')+pda;
 x.returnedRadio=returnedCount(x,'radio')+radio;
 x.ret=tm();store();$('#returnDialog').close();render();toast('Return recorded.');
});
$('#cancelReturn').onclick=()=>$('#returnDialog').close();
function add(print){
 const e={id:Date.now(),date:$('#fd').value||today(),time:tm(),leader:$('#fl').value.trim(),by:$('#fb').value.trim(),pda:num('#fp'),radio:num('#fr'),hv:num('#fh'),dev:lines('#fv'),wb:lines('#fw'),returnedPda:0,returnedRadio:0,ret:null};
 if(!e.leader)return toast('Enter the Team Leader name.');
 if(!e.pda&&!e.radio&&!e.hv)return toast('Enter at least one quantity.');
 const pdaAvailable=available('pda'),radioAvailable=available('radio');
 if(e.pda>pdaAvailable)return toast('Only '+pdaAvailable+' of 39 PDAs are currently available.');
 if(e.radio>radioAvailable)return toast('Only '+radioAvailable+' of 11 radios are currently available.');
 db.push(e);store();['#fp','#fr','#fh'].forEach(i=>$(i).value=0);['#fl','#fv','#fw'].forEach(i=>$(i).value='');
 toast('Saved.');if(print)receipt(e);tab('dash');
}
function receipt(e){
 const wb=e.wb.length?`<hr><div>Waybills (high-value):</div><div>${e.wb.slice(0,5).map(esc).join('<br>')}${e.wb.length>5?'<br>+'+(e.wb.length-5)+' more':''}</div>`:'';
 const dv=e.dev.length?`<div>Device: ${esc(e.dev.slice(0,6).join(', '))}</div>`:'';
 $('#rc').innerHTML=`<img src="assets/logo.png" alt=""><div class="c">${esc(cfg.hub)}<br>PDA / RADIO / HIGH-VALUE RECEIPT</div><hr>
 <div class="l"><span>Date:</span><span>${fd(e.date)}</span></div><div class="l"><span>Time:</span><span>${esc(e.time)}</span></div>
 <div class="l"><span>Team Leader:</span><span>${esc(e.leader)}</span></div><hr>
 <div class="l b"><span>PDA</span><span>${e.pda}</span></div><div class="l b"><span>RADIO</span><span>${e.radio}</span></div><div class="l b"><span>HIGH-VALUE</span><span>${e.hv}</span></div>${dv}${wb}
 <div class="sg"><div>${esc(e.by||'')}<br>Issued By</div><div>${esc(e.leader)}<br>Team Leader Signature</div></div>`;
 setTimeout(()=>window.print(),150);
}
function dash(){
 const t=db.filter(x=>x.date===today());
 $('#kp').textContent=sum(t,'pda');$('#kr').textContent=sum(t,'radio');$('#kh').textContent=sum(t,'hv');
 const split=(p,r)=>`<span><small>PDA</small>${p}</span><span><small>Radio</small>${r}</span>`;
 $('#ko').innerHTML=split(t.reduce((s,x)=>s+remainingCount(x,'pda'),0),t.reduce((s,x)=>s+remainingCount(x,'radio'),0));$('#ka').innerHTML=split(available('pda'),available('radio'));
 $('#today').innerHTML=t.slice().reverse().map(x=>`<tr><td>${esc(x.time)}</td><td>${esc(x.leader)}</td><td class="n">${x.pda}</td><td class="n">${x.radio}</td><td class="n">${x.hv?`<span class="tag">${x.hv}</span>`:0}</td><td class="n">${returnedCount(x,'pda')}</td><td class="n">${returnedCount(x,'radio')}</td><td>${retBtn(x)}</td></tr>`).join('');
 $('#te').hidden=t.length>0;
 const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return iso(d)});
 const vp=days.map(d=>sum(db.filter(x=>x.date===d),'pda')),vr=days.map(d=>sum(db.filter(x=>x.date===d),'radio')),mx=Math.max(1,...vp,...vr);
 $('#bars').innerHTML=days.map((d,i)=>`<div class="bar"><div class="pair"><div class="col"><span>${vp[i]}</span><i class="pda" style="height:${vp[i]/mx*100}%"></i></div><div class="col"><span>${vr[i]}</span><i class="rad" style="height:${vr[i]/mx*100}%"></i></div></div><span>${d.slice(5)}</span></div>`).join('');
 const m=today().slice(0,7),by={};db.filter(x=>x.date.startsWith(m)).forEach(x=>{(by[x.leader]=by[x.leader]||new Set()).add(x.date)});
 $('#top').innerHTML=Object.entries(by).sort((a,b)=>b[1].size-a[1].size).slice(0,5).map(([k,s])=>`<tr><td>${esc(k)}</td><td class="n">${s.size} days</td></tr>`).join('')||'<tr><td class="empty">No data yet.</td></tr>';
}
function hist(){
 const f=$('#hf').value,t=$('#ht').value,p=$('#hp').value.trim().toLowerCase();
 const l=db.filter(x=>(!f||x.date>=f)&&(!t||x.date<=t)&&(!p||x.leader.toLowerCase().includes(p))).sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 $('#hr').innerHTML=l.map(x=>`<tr><td>${fd(x.date)}</td><td>${esc(x.time)}</td><td>${esc(x.leader)}</td><td class="n">${x.pda}</td><td class="n">${x.radio}</td><td class="n">${x.hv?`<span class="tag">${x.hv}</span>`:0}</td><td class="n">${returnedCount(x,'pda')}</td><td class="n">${returnedCount(x,'radio')}</td><td>${esc(x.dev.join(', '))}</td><td>${esc(x.by)}</td><td>${retBtn(x)}</td><td><button class="s" data-a="pr" data-id="${x.id}">Print</button> <button class="s d" data-a="del" data-id="${x.id}">Delete</button></td></tr>`).join('');
 $('#hft').innerHTML=l.length?`<tr><td colspan="3">Total (${l.length} records)</td><td class="n">${sum(l,'pda')}</td><td class="n">${sum(l,'radio')}</td><td class="n">${sum(l,'hv')}</td><td class="n">${l.reduce((s,x)=>s+returnedCount(x,'pda'),0)}</td><td class="n">${l.reduce((s,x)=>s+returnedCount(x,'radio'),0)}</td><td colspan="4"></td></tr>`:'';
 $('#he').hidden=l.length>0;
 const g={};l.forEach(x=>{const s=g[x.leader]=g[x.leader]||{d:new Set(),p:0,r:0,h:0,last:''};s.d.add(x.date);s.p+=x.pda;s.r+=x.radio;s.h+=x.hv;if(x.date>s.last)s.last=x.date});
 $('#ps').innerHTML=Object.entries(g).sort((a,b)=>a[0].localeCompare(b[0])).map(([k,s])=>`<tr><td><span class="link" data-a="who" data-n="${esc(k)}">${esc(k)}</span></td><td class="n">${s.d.size}</td><td class="n">${s.p}</td><td class="n">${s.r}</td><td class="n">${s.h}</td><td>${fd(s.last)}</td></tr>`).join('')||'<tr><td colspan="6" class="empty">No data yet.</td></tr>';
}
function render(){
 const names=[...new Set([...cfg.leaders,...db.map(x=>x.leader)])];
 $('#pl').innerHTML=names.map(n=>`<option value="${esc(n)}">`).join('');$('#sl').innerHTML=cfg.staff.map(n=>`<option value="${esc(n)}">`).join('');
 const pdaAvailable=available('pda'),radioAvailable=available('radio');
 $('#fp').max=pdaAvailable;$('#fr').max=radioAvailable;
 $('#stockInfo').textContent='Available now: '+pdaAvailable+' of 39 PDAs and '+radioAvailable+' of 11 radios.';
 $('#hub').textContent=cfg.hub;dash();hist();
}
document.addEventListener('click',ev=>{
 const t=ev.target,id=t.dataset.id,x=db.find(r=>r.id==id);
 if(t.closest('.tabs')&&t.dataset.t)tab(t.dataset.t);
 if(t.dataset.a==='ret')openReturn(x);
 if(t.dataset.a==='pr')receipt(x);
 if(t.dataset.a==='del'&&confirm('Delete this record?')){db=db.filter(r=>r.id!=id);store();render()}
 if(t.dataset.a==='who'){$('#hp').value=t.dataset.n;hist()}
});
$('#sp').onclick=()=>add(true);$('#so').onclick=()=>add(false);
['#hf','#ht','#hp'].forEach(i=>$(i).addEventListener('input',hist));
$('#hc').onclick=()=>{['#hf','#ht','#hp'].forEach(i=>$(i).value='');hist()};
$('#csv').onclick=()=>{const q=s=>'"'+String(s).replace(/"/g,'""')+'"';
 const r=[['Date','Time','Name','PDA','Radio','High-Value','PDA Returned','Radio Returned','Device Numbers','Waybills','Issued By','Return Time']].concat(db.map(x=>[x.date,x.time,x.leader,x.pda,x.radio,x.hv,returnedCount(x,'pda'),returnedCount(x,'radio'),x.dev.join(' | '),x.wb.join(' | '),x.by,x.ret||'']));
 dl('jt-dc-log.csv','\ufeff'+r.map(a=>a.map(q).join(',')).join('\n'),'text/csv')};
function dl(n,c,t){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:t}));a.download=n;a.click()}
$('#ex').onclick=()=>dl('jt-dc-backup-'+today()+'.json',JSON.stringify({app:'jt-dc-log',exported:new Date().toISOString(),records:db},null,2),'application/json');
$('#im').onclick=()=>$('#imf').click();
$('#imf').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result),ids=new Set(db.map(x=>x.id));
 const n=(j.records||[]).filter(x=>x&&x.id&&!ids.has(x.id));db=db.concat(n);store();render();toast(n.length+' records imported.')}catch(err){toast('Could not read the file.')}};r.readAsText(f)};
$('#clr').onclick=()=>{if(confirm('Delete ALL records? This cannot be undone.')){db=[];store();render()}};
/* ===== SIGN-IN AND SESSION =====
   Users come from config.json ("users"). Passwords are stored as SHA-256 hashes of
   lowercase-username:password. A changed password is kept in this browser only. */
const AUTH_KEY='jt_dc_auth_v1',SESSION_KEY='jt_dc_session';
const FALLBACK_USERS=[{username:'admin',name:'Admin',hash:'0845953cc10c557369dcdf9691c1acfeab99112a762d3213ca22298f48b31acf'}];
let me=null,fails=0,lockUntil=0;
const users=()=>cfg.users&&cfg.users.length?cfg.users:FALLBACK_USERS;
const findUser=n=>users().find(u=>u.username.toLowerCase()===String(n).trim().toLowerCase());
const pwStore=()=>{try{return JSON.parse(localStorage.getItem(AUTH_KEY)||'{}')}catch(e){return{}}};
const hashOf=u=>pwStore()[u.username]||u.hash;
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const credHash=(u,p)=>sha(u.username.toLowerCase()+':'+p);
const savedUser=()=>{const n=sessionStorage.getItem(SESSION_KEY)||localStorage.getItem(SESSION_KEY);return n?findUser(n):null};
function showApp(u){
 me=u;document.body.classList.remove('auth-locked');$('#login').hidden=true;
 $('#whoName').textContent=u.name||u.username;
 if(!$('#fb').value)$('#fb').value=u.name||u.username;
 tab('dash');
}
function showLogin(){
 me=null;document.body.classList.add('auth-locked');
 const L=$('#login');L.classList.remove('leave');L.classList.add('enter');L.hidden=false;
 $('#loginHub').textContent=cfg.hub;$('#loginDate').textContent=fd(today());
 if(matchMedia('(pointer:fine)').matches)setTimeout(()=>$('#lu').focus(),700);
}
function loginError(msg,field){
 $('#loginErr').textContent=msg;
 $$('#loginForm .fld').forEach(f=>f.classList.remove('invalid'));
 if(field)$(field).closest('.fld').classList.add('invalid');
 const w=$('#loginPanel');w.classList.remove('shake');void w.offsetWidth;w.classList.add('shake');
}
$('#pwToggle').onclick=()=>{const i=$('#lp'),s=i.type==='password';i.type=s?'text':'password';$('#pwToggle').textContent=s?'Hide':'Show';$('#pwToggle').setAttribute('aria-pressed',s)};
$('#loginForm').addEventListener('submit',async ev=>{
 ev.preventDefault();
 const name=$('#lu').value.trim(),pass=$('#lp').value,btn=$('#loginGo');
 loginError('');
 if(!name)return loginError('Enter your username.','#lu');
 if(!pass)return loginError('Enter your password.','#lp');
 if(Date.now()<lockUntil)return loginError('Too many attempts. Try again in '+Math.ceil((lockUntil-Date.now())/1000)+' seconds.');
 if(!(window.crypto&&crypto.subtle))return loginError('Sign-in needs a secure page. Open this app from https or localhost.');
 btn.classList.add('busy');btn.textContent='Signing in…';
 const [u]=await Promise.all([Promise.resolve(findUser(name)),new Promise(r=>setTimeout(r,450))]);
 const ok=u&&await credHash(u,pass)===hashOf(u);
 btn.classList.remove('busy');btn.textContent='Sign in';
 if(!ok){
  if(++fails>=5){fails=0;lockUntil=Date.now()+30000;return loginError('Too many attempts. Try again in 30 seconds.')}
  $('#lp').value='';$('#lp').focus();
  return loginError('Wrong username or password. Please try again.','#lp');
 }
 fails=0;
 sessionStorage.removeItem(SESSION_KEY);localStorage.removeItem(SESSION_KEY);
 (($('#lr').checked)?localStorage:sessionStorage).setItem(SESSION_KEY,u.username);
 const L=$('#login');L.classList.add('leave');
 setTimeout(()=>{showApp(u);L.classList.remove('leave','enter');$('#loginForm').reset();toast('Welcome, '+(u.name||u.username)+'.')},300);
});
$('#signout').onclick=()=>{sessionStorage.removeItem(SESSION_KEY);localStorage.removeItem(SESSION_KEY);showLogin();toast('Signed out.')};
$('#pwForm').addEventListener('submit',async ev=>{
 ev.preventDefault();
 if(!me)return;
 const o=$('#cpOld').value,n=$('#cpNew').value,n2=$('#cpNew2').value;
 if(!(window.crypto&&crypto.subtle))return toast('Password change needs a secure page (https or localhost).');
 if(await credHash(me,o)!==hashOf(me))return toast('The current password is incorrect.');
 if(n.length<6)return toast('Use at least 6 characters for the new password.');
 if(n!==n2)return toast('The new passwords do not match.');
 const s=pwStore();s[me.username]=await credHash(me,n);
 try{localStorage.setItem(AUTH_KEY,JSON.stringify(s))}catch(e){return toast('Could not save the password.')}
 ev.target.reset();toast('Password updated.');
});
/* ===== LOADING SCREEN (boot) =====
   Shows the truck for at least 5 s, cycles the status text, then makes the truck leave
   and opens the login (or the app if a saved session exists). */
function boot(ready){
 const rm=matchMedia('(prefers-reduced-motion: reduce)').matches,L=$('#loader'),T=$('#ldText');
 const steps=['Starting hub log','Loading team leaders','Checking device stock','Ready'];
 steps.forEach((s,i)=>setTimeout(()=>{T.textContent=s},i*1200));
 const wait=new Promise(r=>setTimeout(r,5000));
 Promise.all([ready,wait]).then(()=>{
  const u=savedUser();u?showApp(u):showLogin();
  L.classList.add('out');setTimeout(()=>L.remove(),rm?0:1150);
 });
}
/* ===== DROP-DOWN =====
   Replaces the browser's plain <datalist> menu on Team Leader, Issued By and the History name filter.
   The <datalist> elements stay in index.html as the source of names (render() fills them). */
const CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
function combo(input,emptyMsg){
 const dl=document.getElementById(input.getAttribute('list'));if(!dl)return;
 input.removeAttribute('list');
 const wrap=document.createElement('div');wrap.className='cb';
 input.parentNode.insertBefore(wrap,input);wrap.appendChild(input);
 const btn=document.createElement('button');btn.type='button';btn.className='cb-btn';btn.tabIndex=-1;btn.setAttribute('aria-label','Show saved names');btn.innerHTML=CHEV;
 const list=document.createElement('ul');list.className='cb-list';list.id=input.id+'-options';list.setAttribute('role','listbox');list.hidden=true;
 wrap.append(btn,list);
 input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls',list.id);input.autocomplete='off';
 let shown=[],at=-1;
 const names=()=>[...dl.options].map(o=>o.value).filter(Boolean);
 const initials=n=>n.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
 const mark=(n,q)=>{const i=q?n.toLowerCase().indexOf(q):-1;return i<0?esc(n):esc(n.slice(0,i))+'<mark>'+esc(n.slice(i,i+q.length))+'</mark>'+esc(n.slice(i+q.length))};
 function paint(all){
  const q=all?'':input.value.trim().toLowerCase(),cur=input.value.trim().toLowerCase();
  shown=names().filter(n=>!q||n.toLowerCase().includes(q));
  at=Math.max(-1,Math.min(at,shown.length-1));
  const head=shown.length?`<li class="cb-head" role="presentation">${q?'Matching names':'Saved names'}</li>`:'';
  const rows=shown.map((n,i)=>`<li class="cb-opt${n.toLowerCase()===cur?' cur':''}" role="option" id="${list.id}-${i}" data-i="${i}" aria-selected="${i===at}"><span class="av" aria-hidden="true">${esc(initials(n))}</span><span class="nm">${mark(n,q)}</span></li>`).join('');
  const note=shown.length?'':`<li class="cb-note" role="presentation">${esc(names().length?emptyMsg:'No saved names yet.')}</li>`;
  list.innerHTML=head+rows+note;
  if(at>=0)input.setAttribute('aria-activedescendant',`${list.id}-${at}`);else input.removeAttribute('aria-activedescendant');
 }
 function open(all){paint(all);list.hidden=false;wrap.classList.add('open');input.setAttribute('aria-expanded','true')}
 function close(){list.hidden=true;wrap.classList.remove('open');input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');at=-1}
 function pick(i){
  if(i<0||i>=shown.length)return;
  input.value=shown[i];close();
  input.dispatchEvent(new Event('input',{bubbles:true}));
 }
 function move(d){
  if(list.hidden)return open(true);
  if(!shown.length)return;
  at=(at+d+shown.length)%shown.length;paint(false);
  const o=list.querySelector('[aria-selected="true"]');if(o)o.scrollIntoView({block:'nearest'});
 }
 input.addEventListener('focus',()=>open(true));
 input.addEventListener('click',()=>{if(list.hidden)open(true)});
 input.addEventListener('input',()=>{at=-1;if(document.activeElement===input)open(false)});
 input.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();move(1)}
  else if(e.key==='ArrowUp'){e.preventDefault();move(-1)}
  else if(e.key==='Enter'&&!list.hidden&&at>=0){e.preventDefault();pick(at)}
  else if(e.key==='Escape'&&!list.hidden){e.preventDefault();close()}
  else if(e.key==='Tab')close();
 });
 input.addEventListener('blur',close);
 list.addEventListener('mousedown',e=>{e.preventDefault();const o=e.target.closest('.cb-opt');if(o)pick(+o.dataset.i)});
 btn.addEventListener('mousedown',e=>{e.preventDefault();if(list.hidden){input.focus();open(true)}else close()});
}
$$('input[list]').forEach(i=>combo(i,i.id==='hp'?'No names match what you typed.':'New name. It is saved with this entry.'));
/* ===== START-UP ===== */
load();$('#fd').value=today();clock();setInterval(clock,1000);
const cfgReady=fetch('config.json').then(r=>r.json()).then(c=>{cfg={...cfg,...c}}).catch(()=>{}).finally(render);
boot(cfgReady);
