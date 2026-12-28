
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const DAY=864e5,SOON=60,URGENT=30;
const p=s=>Date.parse(s+'T00:00:00Z'),fd=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN'),LOC=['Delhi','Hyderabad','Mumbai','Pune','Online','Model Town'];
const S={live:['Live','good'],admin:['Waiting for admin','warn'],pending:['Pending','serious'],review:['Vendor review','info'],expired:['Expired','crit'],stale:['Never approved, dates over','none'],missing:['No term sheet found','none']};
const pill=k=>`<span class="st"><i style="background:var(--${S[k][1]})"></i>${S[k][0]}</span>`;

function render(DATA){
const now=new Date(),T=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
const rev={};DATA.rev.forEach(r=>rev[r.brand+'|'+r.loc]=r);
const R=DATA.sheets.map(r=>{const s=p(r.start),e=p(r.end),open={'Pending':'pending','Approved by vendor':'admin','Vendor review':'review'}[r.status];
 const k=open?(e<T?'stale':open):(e<T||r.status=='Expired'?'expired':'live');
 const m=Math.max(1,Math.round((e+DAY-s)/DAY/30.4375)),short=(e+DAY-s)/DAY<28;
 return{...r,s,e,k,m,left:Math.round((e-T)/DAY),fee:r.value==null||short?null:r.value/m,rv:rev[r.brand+'|'+r.loc]}});
const cells={};R.forEach(r=>(cells[r.brand+'|'+r.loc]??=[]).push(r));
const by=(a,k)=>a.filter(r=>r.k==k),late=a=>a.slice().sort((x,y)=>y.e-x.e)[0];
const pos={};for(const c in cells){const a=cells[c],live=by(a,'live').filter(r=>r.s<=T),up=by(a,'live').filter(r=>r.s>T),open=a.filter(r=>['admin','pending','review'].includes(r.k)),ex=by(a,'expired');
 pos[c]={cur:late(live)||late(up)||late(open)||late(ex)||late(a),live:late(live),open,ex:late(ex),n:a.length}}
const left=n=>n<0?`${-n} days ago`:n==0?'today':`in ${n} days`,wait=r=>r.s>T?`starts ${fd(r.s)}`:`started ${fd(r.s)}`;
const terms=r=>r.rv&&r.rv.model!='-'?`${r.rv.margin}% · ${esc(r.rv.model)}`:'–';
const cov=r=>pos[r.brand+'|'+r.loc],A=(r,msg)=>({r,msg});
const base=(r)=>{const c=cov(r);return !c.live&&c.ex?` Previous sheet expired ${fd(c.ex.e)}, so no live sheet right now.`:!c.live&&r.s<=T?' No live sheet right now.':''};
const inc=b=>DATA.incomplete.includes(b)?' Check the portal: some rows for this account were not in the screenshots.':'';
const isOpen=r=>['admin','pending','review'].includes(r.k);
const G=[
['Expiring soon',`Sheets ending in the next ${SOON} days, soonest first. Anything within ${URGENT} days is marked urgent.`,R.filter(r=>r.k!='expired'&&r.k!='stale'&&r.left<=SOON).sort((a,b)=>a.e-b.e).map(r=>{const next=(cells[r.brand+'|'+r.loc]).some(x=>x.s>r.s&&x.e>r.e);return A(r,`${r.left<=URGENT?'<b>Urgent.</b> ':''}Expires ${left(r.left)}.${isOpen(r)?' Still not approved.':''}${next?' A newer sheet is already uploaded.':' No renewal uploaded.'}`)})],
['Expired, no renewal','The last approved sheet has ended and no newer one is on the portal. Most recent first.',Object.values(pos).filter(c=>c.cur.k=='expired').map(c=>c.cur).sort((a,b)=>b.e-a.e).map(r=>A(r,`Expired ${left(r.left)}.${r.rv&&r.rv.status=='Live'?' Your revenue sheet still says Live.':''}${inc(r.brand)}`))],
['Waiting for admin','The vendor has approved. It now needs approval on your side.',by(R,'admin').sort((a,b)=>a.s-b.s).map(r=>A(r,`Approved by vendor, ${wait(r)}.${base(r)}`))],
['Pending or in vendor review','Uploaded, but the vendor has not approved yet.',R.filter(r=>r.k=='pending'||r.k=='review').sort((a,b)=>a.s-b.s).map(r=>{const c=cov(r);return A(r,`${S[r.k][0]}, ${wait(r)}.${c.live?` A live sheet already covers this store until ${fd(c.live.e)}, so this may be a duplicate.`:base(r)}`)})],
['Not found on portal','Your revenue sheet has agreed terms, but there was no term sheet in the screenshots.',DATA.rev.filter(r=>!cells[r.brand+'|'+r.loc]&&r.status!='-'&&!['-','Not in H&W'].includes(r.model)).map(r=>A({brand:r.brand,loc:r.loc,k:'missing',rv:r},`Revenue sheet status: ${esc(r.status)}. Monthly fee there: ${inr(r.fix)}.`))],
['Fee does not match','The monthly fee from the portal differs from the fixed fee in your revenue sheet. Compared on the current sheet for each store.',Object.values(pos).map(c=>c.cur).filter(r=>r.k!='stale'&&r.rv&&!['-','Not in H&W'].includes(r.rv.model)&&(r.value==null?0:r.fee)!=null&&Math.abs((r.fee||0)-r.rv.fix)>1).map(r=>A(r,`Portal: ${r.value==null?'no value entered':inr(r.fee)+' a month'+(r.m!=12?` (${inr(r.value)} over ${r.m} months)`:'')}. Revenue sheet: ${inr(r.rv.fix)} a month.`))],
['Clean-up','Live sheets whose addendum is not fully approved, and old uploads that were never approved and whose dates have passed.',[...R.filter(r=>r.k=='live'&&!['Live','Approved by admin'].includes(r.add)).map(r=>A(r,`Agreement is live, but the addendum shows "${esc(r.add)}".`)),...by(R,'stale').sort((a,b)=>b.e-a.e).map(r=>A(r,`Never approved. Dates ended ${fd(r.e)}.`))]]];
function alerts(){$('tabs').innerHTML=G.map((g,i)=>`<button aria-pressed="${i==tab}" data-i="${i}"><b>${g[2].length}</b>${g[0]}</button>`).join('');$('ahelp').textContent=G[tab][1];
 $('atab').innerHTML='<thead><tr><th>Brand<th>Location<th>What is happening<th>Status<th>Dates<th class="n">Per month<th>Margin</tr></thead><tbody>'+(G[tab][2].map(({r,msg})=>`<tr ${r.uid?`data-id="${r.uid}"`:`data-new="${esc(r.brand+'|'+r.loc)}"`}><td><button class="lk">${esc(r.brand)}</button><td>${esc(r.loc)}<td>${msg}<td>${pill(r.k)}<td class="nw">${r.s?fd(r.s)+' – '+fd(r.e):'–'}<td class="n">${r.fee?inr(r.fee):'–'}<td class="nw">${terms(r)}</tr>`).join('')||'<tr><td colspan="7">Nothing here right now.')+'</tbody>'}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(b){tab=+b.dataset.i;alerts();$('tabs').children[tab].focus()}};
const L=R.filter(r=>r.k=='live'&&r.s<=T),sum=(a,f)=>a.reduce((x,r)=>x+(r[f]||0),0),O=R.filter(isOpen),brands=[...new Set(R.map(r=>r.brand))].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
$('kpis').innerHTML=[[L.length,'Live term sheets',`${new Set(L.map(r=>r.brand)).size} of ${brands.length} brands`],[inr(sum(L,'value')),'Total value of live sheets','Fixed fees over their full terms'],[inr(sum(L,'fee')),'Fixed fees per month, live','Before margin on sales'],[O.length,'Uploaded, not yet approved',`${inr(sum(O,'fee'))} a month if approved`]].map(k=>`<div><span>${k[1]}</span><b>${k[0]}</b><small>${k[2]}</small></div>`).join('');
$('locs').innerHTML='<thead><tr><th>Location<th class="n">Live<th class="n">Not yet approved<th class="n">Expired, no renewal<th class="n">Live fees per month<th class="n">Live total value</tr></thead><tbody>'+LOC.map(l=>{const a=L.filter(r=>r.loc==l);return`<tr><td><b>${l}</b><td class="n">${a.length}<td class="n">${O.filter(r=>r.loc==l).length}<td class="n">${G[1][2].filter(x=>x.r.loc==l).length}<td class="n">${inr(sum(a,'fee'))}<td class="n">${inr(sum(a,'value'))}</tr>`}).join('')+'</tbody>';
function grid(){const q=$('gq').value.toLowerCase();const all=[...new Set([...brands,...G[4][2].map(x=>x.r.brand)])].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
 $('grid').innerHTML='<thead><tr><th>Brand'+LOC.map(l=>'<th>'+l).join('')+'</tr></thead><tbody>'+all.filter(b=>b.toLowerCase().includes(q)).map(b=>`<tr><td>${esc(b)}`+LOC.map(l=>{const c=pos[b+'|'+l],v=rev[b+'|'+l];if(!c)return`<td class="d">${v&&v.status!='-'&&!['-','Not in H&W'].includes(v.model)?pill('missing')+`<br>${inr(v.fix)}/mo · ${v.margin}%`:'–'}`;const r=c.cur;return`<td data-id="${r.uid}">${pill(r.k)}<div class="d">${r.k=='expired'||r.k=='stale'?'ended':'until'} ${fd(r.e)}${r.fee?`<br>${inr(r.fee)}/mo`:''}${r.rv&&r.rv.model!='-'&&r.rv.margin?`${r.fee?' · ':'<br>'}${r.rv.margin}%`:''}</div>`}).join('')+'</tr>').join('')+'</tbody>'}
$('gq').oninput=grid;
const C=[['Brand','brand'],['Location','loc'],['Status','k'],['Start','s'],['End','e'],['Days left','left',1],['Total value','value',1],['Per month','fee',1],['Margin','mg',1],['Model','md'],['Nov sales','sales',1],['Term sheet ID','id']];
R.forEach(r=>{const v=r.rv&&!['-','Not in H&W'].includes(r.rv.model)?r.rv:null;r.mg=v?v.margin:null;r.md=v?v.model:'';r.sales=r.rv?r.rv.sales:null});
const _l=$('fl').value,_s=$('fs').value;$('fl').innerHTML='<option value="">All locations'+LOC.map(l=>`<option>${l}`).join('');$('fs').innerHTML='<option value="">All statuses'+Object.keys(S).filter(k=>k!='missing').map(k=>`<option value="${k}">${S[k][0]}`).join('');
$('fl').value=_l;$('fs').value=_s;
function all(){const q=$('q').value.toLowerCase(),a=R.filter(r=>(!$('fl').value||r.loc==$('fl').value)&&(!$('fs').value||r.k==$('fs').value)&&(r.brand+r.id).toLowerCase().includes(q)).sort((x,y)=>{const a=x[sc],b=y[sc];if(a==null||b==null)return(a==null)-(b==null);return(a<b?-1:a>b?1:0)*sd});
 $('cnt').textContent=`${a.length} of ${R.length}`;$('all').innerHTML='<thead><tr>'+C.map(c=>`<th data-c="${c[1]}" tabindex="0" aria-sort="${sc==c[1]?(sd>0?'ascending':'descending'):'none'}" class="${c[2]?'n':''}">${c[0]}${sc==c[1]?(sd>0?' ↑':' ↓'):''}`).join('')+'</tr></thead><tbody>'+a.map(r=>`<tr ${r.uid?`data-id="${r.uid}"`:`data-new="${esc(r.brand+'|'+r.loc)}"`}><td><button class="lk">${esc(r.brand)}</button><td class="nw">${esc(r.loc)}<td>${pill(r.k)}<td class="nw">${fd(r.s)}<td class="nw">${fd(r.e)}<td class="n">${r.left<0?'–':r.left}<td class="n">${r.value==null?'–':inr(r.value)}<td class="n">${r.fee?inr(r.fee):'–'}<td class="n">${r.mg==null?'–':r.mg+'%'}<td class="nw">${esc(r.md||'–')}<td class="n">${r.sales==null?'–':inr(r.sales)}<td class="d nw">${esc(r.id)}</tr>`).join('')+'</tbody>'}
const srt=e=>{const h=e.target.closest('th');if(!h||(e.type=='keydown'&&e.key!='Enter'))return;const c=h.dataset.c;sd=sc==c?-sd:1;sc=c;all()};$('all').onclick=srt;$('all').onkeydown=srt;
$('q').oninput=$('fl').onchange=$('fs').onchange=all;
$('asof').textContent=`${DATA.last?`Last edited ${new Date(DATA.last).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}.`:''} First loaded from the portal on ${fd(p(DATA.asof))}. Days left are counted from today, ${fd(T)}.`;
$('notes').innerHTML=DATA.notes.map(n=>`<li>${esc(n)}`).join('');
alerts();grid();all();
}
// ---- data access (Supabase REST) ----
const {url:URL_,key:KEY}=window.TRACKER_CONFIG,SK='tst-session';let ses=JSON.parse(localStorage.getItem(SK)||'null'),DB=null,tab=0,sc='e',sd=-1,ed=null,refreshing=null;
const store=s=>{ses=s;s?localStorage.setItem(SK,JSON.stringify(s)):localStorage.removeItem(SK)};
async function auth(path,body,method='POST',tok){const r=await fetch(URL_+'/auth/v1/'+path,{method,headers:{apikey:KEY,'Content-Type':'application/json',...(tok?{Authorization:'Bearer '+tok}:{})},body:body&&JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok){const e=Error(j.msg||j.error_description||j.message||'Request failed');e.status=r.status;throw e}return j}
const keep=j=>store({at:j.access_token,rt:j.refresh_token,exp:Date.now()+j.expires_in*1000,email:j.user.email});
async function token(){if(!ses)throw Error('signed out');if(ses.exp-Date.now()>60000)return ses.at;
 const other=JSON.parse(localStorage.getItem(SK)||'null');if(other&&other.exp-Date.now()>60000){ses=other;return ses.at}
 refreshing??=auth('token?grant_type=refresh_token',{refresh_token:ses.rt}).then(keep).catch(e=>{if(e.status>=400&&e.status<500){signedOut('Your session ended. Please sign in again.')}throw e}).finally(()=>refreshing=null);await refreshing;return ses.at}
async function api(path,method='GET',body){const r=await fetch(URL_+'/rest/v1/'+path,{method,headers:{apikey:KEY,Authorization:'Bearer '+await token(),'Content-Type':'application/json',Prefer:'return=representation'},body:body&&JSON.stringify(body)});const t=await r.text(),j=t?JSON.parse(t):[];if(!r.ok){if(r.status==401)signedOut('Please sign in again.');throw Error(j.code=='23505'?'That term sheet ID or brand and location already exists.':j.message||'Request failed')}return j}
function signedOut(m=''){store(null);DB=null;for(const i of['atab','kpis','locs','grid','all','log','notes','tabs','bl'])$(i).innerHTML='';document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('app').hidden=true;$('login').hidden=false;$('lerr').textContent=m}
async function load(){const [me,sh,de,se,lo]=await Promise.all([api('members?select=email'),api('term_sheets?select=*&order=id'),api('deals?select=*'),api('settings?select=*'),api('change_log?select=*&order=id.desc&limit=50')]);
 if(!me.length)return signedOut('This account is not on the team list yet. Ask the dashboard owner to add your email.');
 const sig=JSON.stringify([sh,de,se,lo,new Date().toDateString()]);if(DB?.sig==sig)return;
 const st=Object.fromEntries(se.map(x=>[x.key,x.value]));DB={sh,de,lo,sig};
 render({asof:st.asof,incomplete:st.incomplete||[],notes:st.notes||[],last:lo[0]?.at,
  sheets:sh.map(r=>({uid:r.id,brand:r.brand,loc:r.location,start:r.start_date,end:r.end_date,value:r.value==null?null:+r.value,id:r.portal_id,status:r.status,add:r.addendum})),
  rev:de.map(r=>({brand:r.brand,loc:r.location,model:r.model,fix:+r.fixed_fee,margin:+r.margin,sales:r.sales==null?null:+r.sales,status:r.status}))});
 $('bl').innerHTML=[...new Set([...sh,...de].map(r=>r.brand))].sort().map(b=>`<option value="${esc(b)}">`).join('');log();$('login').hidden=true;$('app').hidden=false}
const refresh=()=>{if(ses&&!document.querySelector('dialog[open]')&&!document.hidden)load().then(()=>$('msg').textContent='').catch(e=>{if(ses)$('msg').textContent='Could not refresh: '+e.message})};
const FN={brand:'Brand',location:'Location',start_date:'Start',end_date:'End',value:'Total value',portal_id:'Term sheet ID',status:'Status',addendum:'Addendum',model:'Model',margin:'Margin',fixed_fee:'Monthly fee',sales:'Sales'};
function log(){$('log').innerHTML='<thead><tr><th>When<th>Who<th>Brand<th>Change</tr></thead><tbody>'+(DB.lo.map(l=>{const r=l.new_row||l.old_row,w=l.table_name=='deals'?'agreed terms':'term sheet',d=l.action=='UPDATE'?Object.keys(FN).filter(k=>k in r&&l.old_row[k]!==l.new_row[k]).map(k=>`${FN[k]}: ${esc(l.old_row[k]??'blank')} → ${esc(l.new_row[k]??'blank')}`).join('<br>')||'No visible change':(l.action=='INSERT'?'Added ':'Deleted ')+w;return`<tr><td class="nw">${new Date(l.at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}<td>${esc(l.who)}<td>${esc(r.brand)}, ${esc(r.location)}<td>${d}</tr>`}).join('')||'<tr><td colspan="4">No changes yet.')+'</tbody>'}
// ---- editing ----
const F=$('f').elements,deal=()=>DB.de.find(d=>d.brand==F.brand.value.trim()&&d.location==F.location.value);
let shown=null;function fillDeal(){const d=deal();shown=d||null;F.d_model.value=d?.model??'-';F.d_margin.value=d?+d.margin:0;F.d_fixed_fee.value=d?+d.fixed_fee:0;F.d_status.value=d?.status??'-'}
function open_(row,pre={}){ed=row;const v=row||{status:'Pending',addendum:'Pending',...pre};$('ft').textContent=row?'Edit term sheet':'Add term sheet';for(const k of['brand','location','start_date','end_date','value','portal_id','status','addendum'])F[k].value=v[k]??(k=='location'?'Delhi':'');
 fillDeal();$('fby').textContent=row?.updated_by?`Last changed by ${row.updated_by}`:'';$('ferr').textContent='';$('del').hidden=!row;$('del').textContent='Delete';$('dlg').showModal()}
F.brand.onchange=F.location.onchange=fillDeal;
const q=encodeURIComponent,CLASH='Someone else changed this while you had it open. Cancel, then open it again to see the latest version.';
$('f').onsubmit=async e=>{e.preventDefault();$('ferr').textContent='';const b={brand:F.brand.value.trim(),location:F.location.value,start_date:F.start_date.value,end_date:F.end_date.value,value:F.value.value===''?null:+F.value.value,portal_id:F.portal_id.value.trim()||null,status:F.status.value,addendum:F.addendum.value};
 if(b.end_date<b.start_date)return $('ferr').textContent='The end date is before the start date.';$('save').disabled=true;
 try{const n={model:F.d_model.value,margin:+F.d_margin.value,fixed_fee:+F.d_fixed_fee.value,status:F.d_status.value},o=shown||{model:'-',margin:0,fixed_fee:0,status:'-'},dirty=n.model!=o.model||n.status!=o.status||n.margin!=+o.margin||n.fixed_fee!=+o.fixed_fee;
  if(!ed)[ed]=await api('term_sheets','POST',b);
  else if(Object.keys(b).some(k=>k=='value'?(ed.value==null?null:+ed.value)!==b.value:ed[k]!==b[k])){const r=await api(`term_sheets?id=eq.${ed.id}&updated_at=eq.${q(ed.updated_at)}`,'PATCH',b);if(!r.length)throw Error(CLASH);ed=r[0]}
  if(dirty){const r=shown?await api(`deals?brand=eq.${q(b.brand)}&location=eq.${q(b.location)}&updated_at=eq.${q(shown.updated_at)}`,'PATCH',n):await api('deals','POST',{brand:b.brand,location:b.location,...n});if(!r.length)throw Error('The term sheet was saved, but not the agreed terms. '+CLASH)}
  $('dlg').close();await load();$('msg').textContent='Saved.'}catch(x){$('ferr').textContent=x.message}finally{$('save').disabled=false}};
$('del').onclick=async()=>{if($('del').textContent=='Delete')return $('del').textContent='Click again to delete';try{const r=await api(`term_sheets?id=eq.${ed.id}&updated_at=eq.${q(ed.updated_at)}`,'DELETE');if(!r.length)throw Error(CLASH);$('dlg').close();await load();$('msg').textContent='Deleted.'}catch(x){$('ferr').textContent=x.message}};
$('cancel').onclick=()=>{$('dlg').close();refresh()};$('add').onclick=()=>open_(null);
$('app').addEventListener('click',e=>{const t=e.target.closest('[data-id],[data-new]');if(!t)return;if(t.dataset.id){const r=DB.sh.find(x=>x.id==t.dataset.id);if(r)open_(r)}else{const[brand,location]=t.dataset.new.split('|');open_(null,{brand,location})}});
$('login').onsubmit=async e=>{e.preventDefault();$('lerr').textContent='';try{keep(await auth('token?grant_type=password',{email:$('em').value.trim(),password:$('pw').value}));$('pw').value='';await load()}catch(x){$('lerr').textContent=x.message=='Invalid login credentials'?'Email or password is not right. Check the spelling of both.':x.message}};
$('out').onclick=async()=>{const t=ses?.at;signedOut();auth('logout?scope=local',null,'POST',t).catch(()=>{})};
$('chg').onclick=()=>{$('pf').reset();$('perr').textContent='';$('pd').showModal()};$('pc').onclick=()=>$('pd').close();
$('pf').onsubmit=async e=>{e.preventDefault();try{await auth('user',{password:$('pf').elements.p.value},'PUT',await token());$('pf').reset();$('pd').close();$('msg').textContent='Password changed.'}catch(x){$('perr').textContent=x.message}};
setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);
// Password links from Supabase emails come back here with the result in the address after "#".
async function start(){const h=new URLSearchParams(location.hash.slice(1)),bad=h.get('error_description'),at=h.get('access_token'),reset=at&&['recovery','invite'].includes(h.get('type'));
 if(bad||at)history.replaceState(null,'',location.pathname);
 if(bad)return signedOut('That link has expired or was already used. Ask for a new one.');
 if(reset){try{const u=await auth('user',undefined,'GET',at);keep({access_token:at,refresh_token:h.get('refresh_token'),expires_in:+h.get('expires_in')||3600,user:u})}catch{return signedOut('That link has expired or was already used. Ask for a new one.')}}
 if(!ses)return signedOut();
 try{await load();if(reset&&ses)$('chg').click()}catch(e){if(ses)signedOut('Could not load: '+e.message)}}
start();
