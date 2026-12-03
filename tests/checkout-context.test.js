import test from 'node:test';
import assert from 'node:assert/strict';
import {checkoutContext,accessQuery,billingLocation,safeNext} from '../src/billing/application/checkout-context.js';

test('selected annual plan survives switching between login and registration',()=>{
  const query=accessQuery({plan:'pro',period:'year',lang:'es'},true);
  assert.deepEqual(billingLocation(query),{path:'/billing',query:{plan:'pro',period:'year',lang:'es'}});
  assert.equal(query.role,'coordinator');
  assert.equal(query.account,'company');
});
test('a protected billing destination recovers its selected plan and period',()=>{
  assert.deepEqual(checkoutContext({next:'/billing?plan=pro&period=year'}),{plan:'pro',period:'year'});
});
test('malformed and repeated plan values cannot select arbitrary checkout plans',()=>{
  for(const plan of ['enterprise',['pro','basic'],'__proto__']) assert.equal(checkoutContext({plan}).plan,null);
  assert.equal(checkoutContext({plan:'basic',period:'decade'}).period,'month');
});
test('external locations and access loops are not accepted as return destinations',()=>{
  for(const next of ['https://outside.test','//outside.test','/\\outside.test','/login?next=/register','/register','/reset-password','/billing\r\n']) assert.equal(safeNext(next),'');
  assert.equal(safeNext('/shipments?status=scheduled'),'/shipments?status=scheduled');
});
