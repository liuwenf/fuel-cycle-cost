import {fields,preset,calculate,validate,sensitivity} from './model.mjs?v=0.4.1';
const $=id=>document.getElementById(id), fmt=(v,d=2)=>v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
let p=preset(), scenario='Base', result, series=[], saved=[];
const mobile=matchMedia('(max-width:740px)');
try {const stored=JSON.parse(localStorage.getItem('fuel-scenarios-v1')||'[]'); saved=Array.isArray(stored)?stored.map(x=>x&&x.inputs?{...x,inputs:{fuelEnrichment:4.5,procurementMode:0,highAssayPremium:10,...x.inputs}}:x).filter(x=>x&&typeof x.name==='string'&&x.inputs&&!validate(x.inputs).length):[];} catch{}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const groups=['Front-end','Reactor','Back-end','Procurement','Finance'];
for(const group of groups){
 const detail=document.createElement('details'); detail.open=group==='Front-end'||group==='Reactor';
 const summary=document.createElement('summary'); summary.textContent=group;detail.append(summary);
 for(const [key,label,unit,,,,min,max,step,g] of fields.filter(f=>f[9]===group)){
  const div=document.createElement('div');div.className='field';
  div.innerHTML='<label for="f-'+key+'">'+label+' <span class="unit">('+unit+')</span></label>';
  const input=document.createElement(['physical','procurementMode'].includes(key)?'select':'input');input.id='f-'+key;
  if(key==='physical'){input.innerHTML='<option value="1">Include</option><option value="0">Exclude</option>'}
  else if(key==='procurementMode'){input.innerHTML='<option value="1">Automatic estimate (3.5–10%)</option><option value="0">Supplier-quoted costs</option>'}
  else {input.type='number';input.inputMode='decimal';input.min=min;input.max=max;input.step='any';}
  input.value=p[key];div.append(input);
  if(['uranium','burnup','efficiency','rate','fuelEnrichment'].includes(key)){
   const ranges={uranium:[0,250],burnup:[20,110],efficiency:[20,60],rate:[0,15],fuelEnrichment:[3.5,10]};
   const slider=document.createElement('input');slider.type='range';slider.id='s-'+key;slider.min=ranges[key][0];slider.max=ranges[key][1];slider.step=step;slider.value=p[key];slider.setAttribute('aria-label',label+' slider');div.append(slider);
   slider.addEventListener('input',()=>{input.value=slider.value;change(key,Number(slider.value));});
  }
  input.addEventListener('input',()=>{const v=input.value===''?NaN:Number(input.value);change(key,v);if($('s-'+key)&&Number.isFinite(v))$('s-'+key).value=v;});
  if(key==='highAssayPremium'){const note=document.createElement('p');note.className='muted';note.textContent='Assumed package-price uplift per percentage point above 5%. Default 10%; not a market quote. Applies only in benchmark mode.';div.append(note);}
  if(key==='procurementMode'){const note=document.createElement('p');note.id='procurement-note';note.className='muted';div.append(note);}
  detail.append(div);
 }
 $('fields').append(detail);
}
function change(key,v){p[key]=v;scenario='Custom';render();}
function apply(name,inputs){p={...inputs};scenario=name;for(const [k] of fields){$('f-'+k).value=p[k];if($('s-'+k))$('s-'+k).value=p[k];}render();}
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>apply(b.dataset.preset,preset(b.dataset.preset)));
$('reset').onclick=()=>apply('Base',preset());
function render(){
 $('procurement-note').textContent=p.procurementMode===1?(p.fuelEnrichment>5?'Automatically calculates through 10% using the default illustrative premium. No additional input is required. The 5% benchmark is held fixed; the premium is adjustable.':'Changes procurement costs relative to the 4.5% reference (3.5–5.0% only). Enter reference quantities in Procurement.'):'Enter commercial prices and supplier quantities for the selected enrichment under Front-end and Procurement. Changing assay alone does not change cost.';
 $('case-label').textContent=scenario+' case';
 document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(scenario===b.dataset.preset)));
 const errors=validate(p);$('errors').textContent=errors.join(' ');
 $('save').disabled=$('export').disabled=Boolean(errors.length);
 if(errors.length){result=null;series=[];$('total').textContent='—';$('quick-total').textContent='—';$('cents').textContent='Check input values';for(const id of ['stats','bars','cash','details','sensitivity-table'])$(id).innerHTML='';$('warning').textContent='Calculation paused: correct the highlighted input assumptions.';draw();return;}
 result=calculate(p);series=sensitivity(p);
 $('total').textContent=fmt(result.total);$('quick-total').textContent=fmt(result.total)+' $/MWh-e';$('cents').textContent=fmt(result.cents,3)+' cents/kWh-e · '+fmt(result.undiscounted)+' $/MWh-e undiscounted';
 $('warning').textContent=[p.fuelEnrichment>5?(p.procurementMode===1?'Illustrative scenario only: '+fmt(result.premiumFraction*100,1)+'% package-price uplift above the 5% benchmark. Not a supplier quote or validated estimate. Benchmark component quantities remain fixed at 5%.':'Supplier-quoted cost basis: verify entered commercial inputs apply to the selected enrichment.') :'',p.physical&&p.fee>0?'Check for double counting: both physical disposal and a waste fee are included.':''].filter(Boolean).join(' ');
 $('stats').innerHTML=[['Front-end',result.front,'$/MWh-e'],['Back-end',result.back,'$/MWh-e'],['Carrying charge',result.carrying,'$/kgHM · included']].map(([n,v,u])=>'<div class="stat"><small>'+n+'</small><strong>'+fmt(v)+'</strong><small>'+u+'</small></div>').join('');
 const costs=[...result.rows.map(x=>[x.name,x.pv/result.pvEnergy]),['Waste fee',result.fee]];
 const max=Math.max(1,...costs.map(x=>x[1]));
 $('bars').innerHTML=costs.map(([n,v])=>'<div class="bar"><span>'+n+'</span><div class="bar-track"><i style="width:'+100*v/max+'%"></i></div><span>'+fmt(v)+'</span></div>').join('');
 $('cash').innerHTML=result.rows.map(x=>'<tr><td>'+x.name+'</td><td>'+fmt(x.year,1)+'</td><td>'+fmt(x.cash)+'</td><td>'+fmt(x.pv)+'</td></tr>').join('');
 $('details').textContent='Net generation: '+fmt(result.energy)+' MWh-e/kgHM · Discounted generation: '+fmt(result.pvEnergy)+' MWh-e/kgHM · Pre-load carrying charge: $'+fmt(result.carrying)+'/kgHM (included in front-end PV). Fuel enrichment: '+fmt(p.fuelEnrichment,2)+' wt.% U-235 · '+(p.procurementMode===1?(p.fuelEnrichment>5?'5% benchmark + illustrative premium':'Commercial benchmark'):'Supplier-quoted costs')+'.';
 $('sensitivity-table').innerHTML=series.map(x=>'<tr><td>'+x.burnup+'</td><td>'+fmt(x.total)+'</td><td>'+fmt(x.undiscounted)+'</td></tr>').join('');
 draw();renderComparison();
}
function draw(){
 const canvas=$('chart'), w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const d=devicePixelRatio||1;canvas.width=w*d;canvas.height=h*d;const c=canvas.getContext('2d');c.scale(d,d);c.clearRect(0,0,w,h);if(!series.length)return;
 const m={l:47,r:16,t:22,b:39}, W=w-m.l-m.r,H=h-m.t-m.b,max=Math.max(...series.map(x=>Math.max(x.total,x.undiscounted))), yMax=Math.max(1,Math.ceil(max/5)*5);
 const x=b=>m.l+(b-20)/90*W,y=v=>m.t+H-H*v/yMax;
 c.font='11px system-ui';c.fillStyle='#536b79';c.strokeStyle='#d6e1e7';c.textAlign='right';
 for(let i=0;i<=4;i++){const val=yMax*i/4, yy=y(val);c.beginPath();c.moveTo(m.l,yy);c.lineTo(w-m.r,yy);c.stroke();c.fillText(fmt(val,1),m.l-6,yy+4);}
 c.textAlign='center';for(const b of [20,40,60,80,100,110]){if(w<380&&b===100)continue;c.fillText(String(b),x(b),h-23);}
 c.fillText('Burnup (GWd/tHM)',m.l+W/2,h-5);c.textAlign='left';c.fillText('$/MWh-e',m.l,12);
 for(const [key,color] of [['undiscounted','#c17b30'],['total','#087c78']]){c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();series.forEach((v,i)=>i?c.lineTo(x(v.burnup),y(v[key])):c.moveTo(x(v.burnup),y(v[key])));c.stroke();}
}
function persist(){try{localStorage.setItem('fuel-scenarios-v1',JSON.stringify(saved));$('storage-status').textContent='Saved locally.';}catch{$('storage-status').textContent='Browser storage unavailable; scenarios remain in this session only.';}}
function renderComparison(){
 const cases=[...['Low','Base','High'].map(name=>({name,inputs:preset(name)})),...saved];
 $('comparison').innerHTML=cases.map((s,i)=>{const r=calculate(s.inputs);return '<tr><td>'+escape(s.name)+'</td><td>'+fmt(s.inputs.fuelEnrichment,2)+'</td><td>'+fmt(r.front)+'</td><td>'+fmt(r.back)+'</td><td>'+fmt(r.total)+'</td><td><button data-load="'+i+'">Load</button>'+(i>=3?'<button data-remove="'+(i-3)+'" aria-label="Remove '+escape(s.name)+'">Remove</button>':'')+'</td></tr>';}).join('');
 $('comparison').querySelectorAll('[data-load]').forEach(b=>b.onclick=()=>{const s=cases[Number(b.dataset.load)];apply(s.name,s.inputs);selectTab('results');});
 $('comparison').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{saved.splice(Number(b.dataset.remove),1);persist();renderComparison();});
}
$('save').onclick=()=>{if(!result)return;const name=prompt('Scenario name','Case '+(saved.length+1));if(!name?.trim())return;saved.push({name:name.trim().slice(0,60),inputs:{...p}});persist();renderComparison();};
$('export').onclick=()=>{if(!result)return;const rows=[['Parameter','Value','Unit'],...fields.map(([k,label,unit])=>[label,p[k],unit]),['Procurement cost method',p.procurementMode===1?(p.fuelEnrichment>5?'5% benchmark + illustrative premium':'Commercial benchmark'):'Supplier-quoted costs',''],['Levelized cost',result.total,'$/MWh-e'],['Front-end',result.front,'$/MWh-e'],['Back-end',result.back,'$/MWh-e'],['Carrying charge',result.carrying,'$/kgHM'],[],['Component','Payment year','Cash $/kgHM','PV $/kgHM'],...result.rows.map(x=>[x.name,x.year,x.cash,x.pv])];const csv=rows.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='fuel-cycle-cost.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
let tab='calculator';function selectTab(t){tab=t;document.querySelectorAll('.page').forEach(s=>s.classList.toggle('active',!mobile.matches||s.id===t));document.querySelectorAll('[data-tab]').forEach(b=>b.dataset.tab===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));if(mobile.matches)window.scrollTo(0,0);requestAnimationFrame(draw);}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>selectTab(b.dataset.tab));
mobile.addEventListener('change',()=>selectTab(tab));new ResizeObserver(draw).observe($('chart'));
$('view-results').onclick=()=>{selectTab('results');if(!mobile.matches)$('results').scrollIntoView({behavior:'smooth'});};selectTab(tab);render();
