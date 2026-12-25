import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,preset,sensitivity,validate} from '../model.mjs';
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' != '+expected);
test('Excel base case reconciles all summary values',()=>{
 const c=calculate(preset());
 for(const [key,expected] of Object.entries({frontCash:3984.117779422364,backCash:1117.8,frontPV:4280.6532283784345,backPV:258.171662054004,carrying:296.53544895607047,energy:396,pvEnergy:355.5422417784485,undiscounted:12.883630756117082,front:12.039788034654594,back:0.726134989650204,total:12.765923024304797,cents:1.2765923024304797}))close(c[key],expected);
});
test('Excel sensitivity endpoints and 50 GWd/tHM',()=>{const s=sensitivity(preset());close(s[0].total,31.91480756076199);close(s[6].total,12.765923024304797);close(s[18].total,5.802692283774907);});
test('zero discount rate',()=>{const c=calculate({...preset(),rate:0});close(c.total,c.undiscounted);close(c.carrying,0);close(c.factor,1);});
test('fee and physical disposal switches',()=>{const p={...preset(),physical:0};const c=calculate(p);close(c.rows.find(x=>x.name==='Disposal').pv,0);close(calculate({...p,fee:1}).total,c.total+1);});
test('invalid input rejected',()=>{assert.throws(()=>calculate({...preset(),burnup:0}));assert.throws(()=>calculate({...preset(),storageDelay:99}));assert.throws(()=>calculate({...preset(),uranium:NaN}));assert.ok(validate({...preset(),physical:0.5}).length);});
test('presets and component reconciliation',()=>{for(const name of ['Low','Base','High']){const c=calculate(preset(name));close(c.total,c.front+c.back+c.fee);close(c.rows.reduce((sum,x)=>sum+x.pv,0),c.frontPV+c.backPV);}});
test('fuel enrichment scales estimated procurement cost while preserving the reference',()=>{
 const p=preset(), low=calculate({...p,fuelEnrichment:3.5}), high=calculate({...p,fuelEnrichment:5}), base=calculate(p);
 assert.ok(low.total<base.total && base.total<high.total);
 close(low.back,base.back);close(high.back,base.back);
 close(calculate({...p,procurementMode:0,fuelEnrichment:5}).total,base.total);
 close(calculate({...p,procurementMode:0,fuelEnrichment:3.5}).total,base.total);
 close(high.premiumCash,0);
});
test('extended enrichment range has an editable economic premium, not extrapolated service requirements',()=>{
 const p=preset(), baseline=calculate(p);
 const anchor=calculate({...p,fuelEnrichment:5});
 for(const fuelEnrichment of [5.1,7.5,10]){
  const c=calculate({...p,fuelEnrichment});
  close(c.premiumCash,anchor.frontCash*(fuelEnrichment-5)*p.highAssayPremium/100);
  close(c.total,anchor.total+c.premiumCash/anchor.pvEnergy);
  close(c.back,anchor.back);
  close(c.rows.reduce((sum,x)=>sum+x.pv,0),c.frontPV+c.backPV);
  close(calculate({...p,fuelEnrichment,highAssayPremium:0}).total,anchor.total);
  close(calculate({...p,fuelEnrichment,procurementMode:0}).total,baseline.total);
 }
 assert.throws(()=>calculate({...p,fuelEnrichment:10.1}));
 assert.throws(()=>calculate({...p,highAssayPremium:-1}));
 assert.throws(()=>calculate({...p,fuelEnrichment:10.1,procurementMode:0}));
 assert.throws(()=>calculate({...p,fuelEnrichment:3.4,procurementMode:0}));
 assert.ok(calculate({...p,fuelEnrichment:10,procurementMode:0,enrichment:p.enrichment+10}).total>baseline.total);
});

test('published entrypoint and model have matching cache versions',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const app=readFileSync(new URL('../app.mjs',import.meta.url),'utf8');
 const version=html.match(/Model v([\d.]+)/)?.[1];
 assert.ok(version);
 assert.equal(html.match(/app\.mjs\?v=([\d.]+)/)?.[1],version);
 assert.equal(app.match(/model\.mjs\?v=([\d.]+)/)?.[1],version);
});
