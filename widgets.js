/* MindCurator — page widgets + the shared state bus the 3D stage reads.
   window.MC = { skin, frozen, flipCard(), tossCoin(), onToss } */
(function(){
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const inr=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const MC=window.MC={skin:'silver',frozen:false,tally:{heads:0,tails:0},
  flipCard(){}, tossCoin(){},
  onToss(face){
    MC.tally[face]++;
    $('#tallyH').textContent=MC.tally.heads; $('#tallyT').textContent=MC.tally.tails;
    const line = face==='heads' ? 'Heads. Your story.' : 'Tails. Your site.';
    const tl=$('#tossLine'); if(tl) tl.textContent=line;
    const ft=$('#finaleToss'); if(ft) ft.textContent= face==='heads'
      ? 'Heads. You dream it. The card is ready when you are — join below.'
      : 'Tails. We build it. Your site works while you wait — join below.';
  }};

/* ---------- tape ---------- */
(function(){
  const items=[['Websites','from ₹15,000'],['Portfolios','from ₹12,000'],['Landing pages','from ₹10,000'],['3D / WebGL','from ₹22,000'],['Studio floor','₹15,000'],['Typical build','7 days'],['Sample','free, first'],['Handover','full, in writing']];
  const html=items.map(([k,v])=>`<b>${k}</b><span>${v}</span>`).join('');
  $('#tapeTrack').innerHTML=html+html;
})();

/* ---------- hero counters ---------- */
(function(){
  const now=new Date(), frac=(now.getHours()*60+now.getMinutes())/1440;
  $('#dayFill').style.width=(frac*100).toFixed(1)+'%';
  $('#dayLabel').textContent=Math.floor(frac*100)+'% of the day';
  let n=0; const el=$('#liveCount');
  const iv=setInterval(()=>{ n+=2; if(n>=26){n=26;clearInterval(iv);} el.textContent=n; },70);
})();

/* ---------- studio feed ---------- */
const FEED_POOL=[
  {i:'WW',t:'Whisk & Wren — pet grooming site',s:'Launched · Chennai',a:'Live',st:'ok'},
  {i:'SF',t:'Stoneforge Construction',s:'Launched · Business site',a:'Live',st:'ok'},
  {i:'KP',t:'Kapiloka Coffee',s:'Launched · Brand site',a:'Live',st:'ok'},
  {i:'BB',t:'Biscuit & Bramble',s:'Launched · Grooming',a:'Live',st:'ok'},
  {i:'WA',t:'New enquiry — WhatsApp',s:'Business site · Hyderabad',a:'New',st:'held'},
  {i:'VC',t:'The Velvet Crumb',s:'Launched · Bakery',a:'Live',st:'ok'},
  {i:'IG',t:'New enquiry — Instagram',s:'Portfolio · via the card QR',a:'New',st:'held'},
  {i:'FL',t:'First Light Cottage',s:'Launched · Café · Oregon',a:'Live',st:'ok'},
  {i:'EM',t:'New enquiry — Email',s:'Landing page · via the card QR',a:'New',st:'held'},
];
(function(){
  const list=$('#feedList'); let idx=0, enq=14, live=26;
  const render=()=>{ $('#feedEnq').textContent=enq; $('#feedLive').textContent=live; };
  function add(item,front){
    const li=document.createElement('li');
    li.innerHTML=`<i class="fi">${item.i}</i><div><strong>${item.t}</strong><span>${item.s}</span></div><em class="st ${item.st}">${item.a}</em>`;
    if(front&&list.firstChild) list.insertBefore(li,list.firstChild); else list.appendChild(li);
    while(list.children.length>6) list.removeChild(list.lastChild);
    if(item.a==='New') enq++; if(item.a==='Live'&&front) live++;
    render();
  }
  for(let k=0;k<5;k++) add(FEED_POOL[idx++%FEED_POOL.length],false);
  render();
  setInterval(()=>add(FEED_POOL[idx++%FEED_POOL.length],true), 6000);
  $('#feedTop').addEventListener('click',()=>add({i:'WA',t:'New enquiry — WhatsApp',s:'Just now · via the card QR',a:'New',st:'held'},true));
})();

/* ---------- scope calculator ---------- */
const KINDS={business:{label:'Business site',base:15000,incl:3,per:2000},
             portfolio:{label:'Portfolio',base:12000,incl:3,per:1500},
             landing:{label:'Landing page',base:10000,incl:1,per:1000},
             experience:{label:'3D / WebGL experience',base:22000,incl:4,per:2500}};
let scopeMode='price';
function scopeCalc(){
  const k=KINDS[$('#scopeKind').value], pages=+$('#scopePages').value;
  const price=Math.max(10000, k.base + Math.max(0,pages-k.incl)*k.per);
  const days=Math.max(3, Math.round(3+pages*0.7));
  return {k,pages,price,days};
}
function drawScope(){
  const {k,pages,price,days}=scopeCalc();
  $('#scopePagesOut').textContent=pages;
  $('#scopePrice').textContent=inr(price);
  $('#scopeTime').textContent=days+' days';
  $('#scopeCta').textContent='Start at '+inr(price);
  $('#rowBuild').textContent=`${k.label} · ${pages} pages`;
  $('#rowLands').textContent=inr(price);
  $('#calcModeLabel').textContent={price:'Estimate',pages:'Pages',time:'Timeline'}[scopeMode];
  const svg=$('#scopeChart'); const W=560,H=220,pad=28;
  let inner='';
  for(let g=0;g<4;g++){const y=pad+g*(H-2*pad)/3; inner+=`<line class="grid" x1="${pad}" y1="${y}" x2="${W-pad}" y2="${y}"/>`;}
  if(scopeMode==='pages'){
    for(let p=1;p<=20;p++){const h=(H-2*pad)*(p/20);const x=pad+(p-1)*(W-2*pad)/20;
      inner+=`<rect class="bar ${p===pages?'alt':''}" x="${x+2}" y="${H-pad-h}" width="${(W-2*pad)/20-4}" height="${h}"/>`;}
    inner+=`<text x="${pad}" y="${H-6}">pages 1 → 20 · yours: ${pages}</text>`;
  } else {
    const val=p=> scopeMode==='price' ? Math.max(10000,k.base+Math.max(0,p-k.incl)*k.per) : Math.max(3,Math.round(3+p*0.7));
    const max=val(20)*1.08; let pts='';
    for(let p=1;p<=20;p++){const x=pad+(p-1)*(W-2*pad)/19, y=H-pad-(val(p)/max)*(H-2*pad); pts+=`${x},${y} `;}
    const cx=pad+(pages-1)*(W-2*pad)/19, cy=H-pad-(val(pages)/max)*(H-2*pad);
    inner+=`<polygon class="area" points="${pad},${H-pad} ${pts} ${W-pad},${H-pad}"/><polyline class="line" points="${pts}"/><circle cx="${cx}" cy="${cy}" r="5" fill="#A88E5C"/><text x="${Math.min(cx+10,W-120)}" y="${Math.max(cy-10,14)}">${scopeMode==='price'?inr(val(pages)):val(pages)+' days'} · ${pages} pages</text>`;
  }
  svg.innerHTML=inner;
}
$('#scopeKind').addEventListener('change',drawScope);
$('#scopePages').addEventListener('input',drawScope);
$$('.mode').forEach(b=>b.addEventListener('click',()=>{ $$('.mode').forEach(x=>x.classList.remove('on')); b.classList.add('on'); scopeMode=b.dataset.mode; drawScope(); }));
$('#scopeForm').addEventListener('submit',e=>{
  e.preventDefault(); const {price}=scopeCalc(); const n=$('#scopeNote');
  n.textContent=`Locked at ${inr(price)} while you decide. Join the list below and the founder confirms it in writing.`; n.className='w-note ok';
  document.getElementById('access').scrollIntoView({behavior:'smooth'});
});
drawScope();

/* ---------- grow calculator ---------- */
function growData(){
  const v=+$('#growRange').value, out=[];
  for(let m=0;m<12;m++) out.push(v*0.02*Math.pow(1.045,m));
  return {v,out};
}
function drawGrow(hover){
  const {v,out}=growData(); const total=out.reduce((a,b)=>a+b,0);
  $('#growOut').textContent=v.toLocaleString('en-IN');
  $('#growYear').textContent='≈ '+Math.round(total).toLocaleString('en-IN')+' enquiries';
  $('#growMonth').textContent='≈ '+Math.round(total/12).toLocaleString('en-IN');
  $('#growToday').textContent=Math.max(1,Math.round(v*0.02/30));
  const svg=$('#growChart'); const W=560,H=220,pad=26, max=Math.max(...out)*1.15;
  let inner=''; const bw=(W-2*pad)/12;
  out.forEach((val,m)=>{const h=(H-2*pad)*(val/max), x=pad+m*bw;
    inner+=`<rect class="bar ${m===hover?'alt':''}" x="${x+3}" y="${H-pad-h}" width="${bw-6}" height="${h}"/><text x="${x+bw/2-3}" y="${H-8}">${'JFMAMJJASOND'[m]}</text>`;});
  if(hover!=null) inner+=`<text x="${pad}" y="16">Month ${hover+1} · ≈ ${Math.round(out[hover]).toLocaleString('en-IN')} enquiries</text>`;
  svg.innerHTML=inner;
}
$('#growRange').addEventListener('input',()=>drawGrow(null));
$('#growChart').addEventListener('pointermove',e=>{
  const r=e.currentTarget.getBoundingClientRect();
  const m=Math.min(11,Math.max(0,Math.floor((e.clientX-r.left)/r.width*12)));
  drawGrow(m);
});
$('#growChart').addEventListener('pointerleave',()=>drawGrow(null));
drawGrow(null);

/* ---------- send widget ---------- */
let channel='WhatsApp';
$$('#contactChips .contact').forEach(b=>b.addEventListener('click',()=>{
  $$('#contactChips .contact').forEach(x=>x.classList.remove('on')); b.classList.add('on');
  channel=b.dataset.ch; $('#sendCta').textContent='Send on '+channel;
}));
$$('.quick button').forEach(b=>b.addEventListener('click',()=>{ $('#sendText').value=b.dataset.q; }));
$('#sendForm').addEventListener('submit',e=>{
  e.preventDefault();
  const steps=$$('#routeSteps li'); steps.forEach(li=>li.className='');
  const line=$('#routeLine'); const cta=$('#sendCta');
  cta.textContent='Sending'; cta.disabled=true;
  const timings=[0,600,1800], names=['Sent','Seen','Replied'];
  timings.forEach((t,i)=>setTimeout(()=>{
    steps[i].classList.add('done'); if(i<2) steps[i+1].classList.add('now');
    line.textContent = i<2 ? names[i]+'…' : `Arrived. The founder replies within a day.`;
    if(i===2){ cta.textContent='Sent on '+channel; $('#sendNote').textContent=`“${$('#sendText').value}” is with the studio on ${channel}.`; $('#sendNote').className='w-note ok';
      setTimeout(()=>{cta.disabled=false; cta.textContent='Send another';},600); }
  }, t));
});

/* ---------- console / freeze ---------- */
const CONSOLE_EVENTS=[
  {i:'AG',t:'Agreement signed',s:'Both sides · Client dashboard',a:'Approved',st:'ok'},
  {i:'IV',t:'Invoice issued',s:'Items + total · no sign needed',a:'Approved',st:'ok'},
  {i:'SM',t:'Sample approved',s:'Live link · checked on phone',a:'Approved',st:'ok'},
  {i:'HD',t:'Change held',s:'Waits for client reply',a:'Held',st:'held'},
  {i:'LN',t:'Site launched',s:'Whisk & Wren · this month',a:'Approved',st:'ok'},
];
(function(){
  const list=$('#consoleFeed');
  CONSOLE_EVENTS.forEach(ev=>{ const li=document.createElement('li');
    li.innerHTML=`<i class="fi">${ev.i}</i><div><strong>${ev.t}</strong><span>${ev.s}</span></div><em class="st ${ev.st}">${ev.a}</em>`; list.appendChild(li); });
  const clock=()=>{ const d=new Date(); $('#consoleClock').textContent=d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}); };
  clock(); setInterval(clock,20000);
  $('#freezeSwitch').addEventListener('click',()=>{
    MC.frozen=!MC.frozen; const on=MC.frozen, sw=$('#freezeSwitch');
    sw.classList.toggle('on',on); sw.setAttribute('aria-checked',on);
    $('#consoleState').textContent= on?'Frozen':'Active';
    const time=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
    $('#freezeNote').textContent= on? `Frozen at ${time}. Every payment is declined until you turn it back on.` : 'Active. Projects run as agreed.';
    const li=document.createElement('li');
    li.innerHTML=`<i class="fi">${on?'FR':'ON'}</i><div><strong>${on?'Card frozen':'Card back on'}</strong><span>By you, at ${time}</span></div><em class="st ${on?'held':'ok'}">${on?'Frozen':'Active'}</em>`;
    list.insertBefore(li,list.firstChild);
    while(list.children.length>6) list.removeChild(list.lastChild);
  });
})();

/* ---------- plans ---------- */
const PLANS={silver:{name:'Starter'},graphite:{name:'Studio'},gold:{name:'Premium'}};
function setPlan(key){
  MC.skin=key;
  $$('#planCards .plan').forEach(card=>{
    const on=card.dataset.plan===key; card.classList.toggle('chosen',on);
    const btn=card.querySelector('.plan-pick');
    btn.textContent= on? 'Selected' : 'Choose '+PLANS[card.dataset.plan].name;
    btn.className='btn plan-pick '+(on?'btn-ink':'btn-ghost');
  });
  const sel=$('#accPlan'); if(sel) sel.value=key;
  const hero=document.getElementById('plans'); if(hero) hero.scrollIntoView({behavior:'smooth',block:'start'});
}
$$('#planCards .plan-pick').forEach(b=>b.addEventListener('click',()=>setPlan(b.closest('.plan').dataset.plan)));
$('#accPlan').addEventListener('change',e=>{ MC.skin=e.target.value; $$('#planCards .plan').forEach(c=>c.classList.toggle('chosen',c.dataset.plan===MC.skin)); });
let care=false;
$('#billSwitch').addEventListener('click',()=>{
  care=!care; const sw=$('#billSwitch'); sw.classList.toggle('on',care); sw.setAttribute('aria-checked',care);
  $$('#planCards .plan-price span').forEach(s=>s.textContent= care? 'one-time + care ₹1,500/mo · 2 months free' : 'one-time');
});

/* ---------- hero / finale controls ---------- */
$('#seeFlip').addEventListener('click',()=>MC.flipCard());
$('#tossBtn').addEventListener('click',()=>MC.tossCoin('finale'));

/* ---------- access form ---------- */
$('#accessForm').addEventListener('submit',e=>{
  e.preventDefault();
  const name=$('#accName').value.trim(), contact=$('#accContact').value.trim(), note=$('#accNote');
  const okContact=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)||/^[+\d][\d\s-]{8,}$/.test(contact);
  if(name.length<2){ note.textContent='Add your name so the founder knows who is writing.'; note.className='w-note err'; return; }
  if(!okContact){ note.textContent='Enter a full email address, like you@example.com — or your WhatsApp number.'; note.className='w-note err'; return; }
  const cta=$('#accCta'); cta.textContent='Saving';
  setTimeout(()=>{ cta.textContent='You are on the list ✓';
    note.textContent=`Done, ${name.split(' ')[0]}. The ${PLANS[MC.skin].name} plan is noted — the founder replies himself within a day.`;
    note.className='w-note ok'; },700);
});
})();
