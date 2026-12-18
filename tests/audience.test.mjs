import test from 'node:test';
import assert from 'node:assert/strict';
import {validateAudience} from '../lib/audience.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const app=readFileSync(new URL('../assets/js/app.js',import.meta.url),'utf8');
const ui={};
vm.runInNewContext(app.slice(app.indexOf('function extraLabels('),app.indexOf('function renderDiscoverBillboards(')),ui);
function validate(fields){
  const row={ageRange:'', eventLabels:'', ...fields};
  validateAudience(row,(_,message)=>{throw Error(message)});
  return row;
}
test('age limits are inclusive, unknown ages stay unknown',()=>{
  const row=validate({ageRange:'12 – 18',targetGroup:'Youth',genderFocus:'All genders',eventLabels:'Free, Free'});
  assert.equal(ui.eventAudienceLabels(row).join('|'),'Youth|Ages 12–18|All genders|Free');
  for(const n of [11,12,18,19]) assert.equal(ui.matchesAge(row.ageRange,String(n)),n===12||n===18);
  assert.equal(ui.matchesAge('18+','18'),true);
  assert.equal(ui.matchesAge('All ages','0'),true);
  assert.equal(ui.matchesAge(undefined,'14'),false);
  assert.equal(ui.matchesAge(undefined,''),true);
});
test('reject invalid ages, unknown options and too many labels',()=>{
  for(const row of [{ageRange:'21-17'},{ageRange:'121+'},{ageRange:'Teen'},{genderFocus:'Invalid'},{targetGroup:'Invalid'},{eventLabels:'a,b,c,d'}])
    assert.throws(()=>validate(row));
});
