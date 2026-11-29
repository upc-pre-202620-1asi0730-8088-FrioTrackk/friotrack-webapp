import test from 'node:test';
import assert from 'node:assert/strict';
import {alertTitleKey,alertMeasurement,isSignalAlert} from '../src/alerts-reporting/presentation/alert-presentation.js';
test('server signal alerts have a communication label and never display percent readings',()=>{assert.equal(alertTitleKey('signal'),'offlineAlert');assert.equal(alertMeasurement({type:'signal',reading:null}),null);assert.equal(alertMeasurement({type:'signal',reading:5}),null);assert.equal(isSignalAlert('offline'),true);});
test('temperature and humidity retain zero and negative values with the correct units',()=>{assert.deepEqual(alertMeasurement({type:'temperature',reading:-19.4}),{value:-19.4,unit:'°C'});assert.deepEqual(alertMeasurement({type:'humidity',reading:0}),{value:0,unit:'%'});});
test('missing, nonfinite and unknown measurements never become fabricated thermal values',()=>{for(const reading of [null,undefined,NaN,Infinity,'4'])assert.equal(alertMeasurement({type:'temperature',reading}),null);assert.equal(alertTitleKey('other'),'operationalAlert');assert.equal(alertMeasurement({type:'other',reading:12}),null);});
