import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resultVisible,VICTORY_DELAY} from '../src/ui.js';
test('victory leaves the final battle visible before showing results',()=>{
 assert.equal(VICTORY_DELAY,1.8);
 assert.equal(resultVisible('won',0),false);
 assert.equal(resultVisible('won',.48),false);
 assert.equal(resultVisible('won',1.79),false);
 assert.equal(resultVisible('won',1.8),true);
 assert.equal(resultVisible('lost',0),true);
 for(const phase of ['ready','running','paused'])assert.equal(resultVisible(phase,10),false);
});
