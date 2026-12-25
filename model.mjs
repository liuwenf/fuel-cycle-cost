// Economic model based on Nuclear_Fuel_Cycle_Cost_2026.xlsx, Dec 2026.
export const fields = [
 ['uranium','Uranium price','$/lb U₃O₈',70,90,120,0,1000,1,'Front-end'],
 ['conversion','Conversion price','$/kg natural U',40,55,75,0,1000,1,'Front-end'],
 ['enrichment','Enrichment service price','$/SWU',150,200,250,0,2000,1,'Front-end'],
 ['fabrication','Fabrication price','$/kgHM',250,300,500,0,10000,5,'Front-end'],
 ['fuelEnrichment','Fuel enrichment (U-235)','wt.%',4.5,4.5,4.5,3.5,10,0.1,'Reactor'],
 ['procurementMode','Procurement cost method','mode',1,1,1,0,1,1,'Reactor'],
 ['highAssayPremium','Illustrative premium above 5%','% per percentage point',10,10,10,0,100,1,'Reactor'],
 ['burnup','Discharge burnup','GWd/tHM',50,50,50,1,200,1,'Reactor'],
 ['efficiency','Net thermal efficiency','%',33,33,33,1,100,0.1,'Reactor'],
 ['residence','Fuel residence time','years',4.5,4.5,4.5,0.01,100,0.1,'Reactor'],
 ['rate','Real discount rate','%/year',3,5,8,0,100,0.1,'Finance'],
 ['storage','Interim storage','2023 $/kgHM',97,186,537,0,100000,1,'Back-end'],
 ['packaging','Conditioning / packaging','2023 $/kgHM',70,140,190,0,100000,1,'Back-end'],
 ['disposal','Geologic disposal','2023 $/kgHM',348,709,1054,0,100000,1,'Back-end'],
 ['fee','Waste fee','$/MWh-e',0,0,0,0,100,0.1,'Back-end'],
 ['factor','Back-end price adjustment','multiplier',1.08,1.08,1.08,0,10,0.01,'Back-end'],
 ['physical','Include physical disposal','0 or 1',1,1,1,0,1,1,'Back-end'],
 ['ore','Uranium procurement quantity','kg U₃O₈/kgHM',8.9,8.9,8.9,0,1000,0.01,'Procurement'],
 ['converted','Conversion service quantity','kgU/kgHM',7.5,7.5,7.5,0,1000,0.01,'Procurement'],
 ['swu','Purchased enrichment services','SWU/kgHM',7.3,7.3,7.3,0,1000,0.01,'Procurement'],
 ['conversionLoss','Conversion loss','%',0.1,0.5,1,0,99,0.1,'Procurement'],
 ['fabricationLoss','Fabrication loss','%',0.2,1,2,0,99,0.1,'Procurement'],
 ['uraniumLead','Uranium payment lead','years',2,2,2,0,100,0.1,'Finance'],
 ['conversionLead','Conversion payment lead','years',1.5,1.5,1.5,0,100,0.1,'Finance'],
 ['enrichmentLead','Enrichment payment lead','years',1,1,1,0,100,0.1,'Finance'],
 ['fabricationLead','Fabrication payment lead','years',0.5,0.5,0.5,0,100,0.1,'Finance'],
 ['storageDelay','Storage after discharge','years',1,1,1,0,100,0.1,'Finance'],
 ['packagingDelay','Packaging after discharge','years',40,40,40,0,100,0.1,'Finance'],
 ['disposalDelay','Disposal after discharge','years',40,40,40,0,100,0.1,'Finance'],
];
export function preset(name='Base') {
 const column={Low:3,Base:4,High:5}[name];
 if(column===undefined) throw Error('Unknown scenario');
 return Object.fromEntries(fields.map(f=>[f[0], f[column]]));
}
export function validate(p) {
 const errors=[];
 for(const [key,label,,,,,min,max] of fields)
  if(!Number.isFinite(p[key])||p[key]<min||p[key]>max) errors.push(label+' must be between '+min+' and '+max+'.');
 if(p.procurementMode!==0&&p.procurementMode!==1) errors.push('Select a procurement cost method.');
 if(p.physical!==0&&p.physical!==1) errors.push('Physical disposal must be on or off.');
 if(p.storageDelay>p.packagingDelay||p.packagingDelay>p.disposalDelay) errors.push('Storage, packaging and disposal payments must be in chronological order.');
 return errors;
}
// Economic sensitivity calibrated to the workbook, using relative linear
// interpolation between WNA's published commercial LEU benchmark examples.
// The quantities in the workbook are retained at the assumed 4.5% reference.
export function procurementFactors(p) {
 if(p.procurementMode===0) return {feed:1,service:1};
 if(!Number.isFinite(p.fuelEnrichment)||p.fuelEnrichment<3.5||p.fuelEnrichment>5) throw Error('Commercial benchmark is limited to 3.5–5.0% enrichment.');
 const interpolate=(lo,hi,x)=>lo+(hi-lo)*(x-3.5)/1.5;
 return {
  feed:interpolate(7.8,10.4,p.fuelEnrichment)/interpolate(7.8,10.4,4.5),
  service:interpolate(4.8,7.9,p.fuelEnrichment)/interpolate(4.8,7.9,4.5)
 };
}
export function calculate(p) {
 const errors=validate(p); if(errors.length) throw Error(errors.join(' '));
 const r=p.rate/100, yf=1-p.fabricationLoss/100, yc=1-p.conversionLoss/100;
 // The published commercial benchmark ends at 5%. Beyond that point retain
 // the benchmark cost basis and add only a user-assumed package-price premium.
 const factors=procurementFactors({...p,fuelEnrichment:Math.min(p.fuelEnrichment,5)});
 const rows=[
 ['Uranium',p.ore*factors.feed/(yf*yc),p.uranium*2.20462262,-p.uraniumLead,'front'],
 ['Conversion',p.converted*factors.feed/yf,p.conversion,-p.conversionLead,'front'],
 ['Enrichment',p.swu*factors.service/yf,p.enrichment,-p.enrichmentLead,'front'],
 ['Fabrication',1,p.fabrication,-p.fabricationLead,'front'],
 ['Storage',1,p.storage*p.factor,p.residence+p.storageDelay,'back'],
 ['Packaging',1,p.packaging*p.factor,p.residence+p.packagingDelay,'back'],
 ['Disposal',p.physical,p.disposal*p.factor,p.residence+p.disposalDelay,'back']
 ].map(([name,quantity,price,year,group])=>({name,quantity,price,year,group,cash:quantity*price,pv:quantity*price*Math.pow(1+r,-year)}));
 const premiumApplies=p.procurementMode===1&&p.fuelEnrichment>5;
 const premiumFraction=premiumApplies?(p.fuelEnrichment-5)*p.highAssayPremium/100:0;
 const premiumCash=rows.filter(x=>x.group==='front').reduce((a,x)=>a+x.cash,0)*premiumFraction;
 if(premiumApplies)rows.splice(4,0,{name:'Illustrative procurement premium',quantity:1,price:premiumCash,year:0,group:'front',cash:premiumCash,pv:premiumCash});
 const sum=(g,k)=>rows.filter(x=>x.group===g).reduce((a,x)=>a+x[k],0);
 const frontCash=sum('front','cash'),backCash=sum('back','cash'),frontPV=sum('front','pv'),backPV=sum('back','pv');
 const energy=24*p.burnup*p.efficiency/100;
 const t=Math.log1p(r)*p.residence;
 const factor=t===0?1:-Math.expm1(-t)/t;
 const pvEnergy=energy*factor;
 const front=frontPV/pvEnergy,back=backPV/pvEnergy,total=front+back+p.fee;
 return {rows,procurementFactors:factors,premiumFraction,premiumCash,premiumApplies,frontCash,backCash,frontPV,backPV,energy,pvEnergy,factor,carrying:frontPV-frontCash,front,back,total,fee:p.fee,undiscounted:(frontCash+backCash)/energy+p.fee, cents:total/10};
}
export function sensitivity(p) {
 return Array.from({length:19},(_,i)=>{const burnup=20+5*i;return {burnup,...calculate({...p,burnup})};});
}
