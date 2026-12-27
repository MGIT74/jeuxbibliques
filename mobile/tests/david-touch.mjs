import assert from 'node:assert/strict';
import {TouchInput} from '../src/games/david/touchInput.ts';
const p=(identifier,pageX=0,pageY=0)=>({identifier,pageX,pageY});
const t=new TouchInput();
const center={x:0,y:0,travel:30};
assert.ok(t.begin('joystick',p(1,30),center));
assert.equal(t.axis,1);
assert.ok(t.begin('fire',p(2)));
assert.ok(t.begin('jump',p(3)));
assert.equal(t.begin('fire',p(1)),false);
t.reconcile([p(1,30),p(3)],[p(2)]);
assert.equal(t.held('fire'),false);
assert.equal(t.held('jump'),true);
assert.equal(t.axis,1);
t.reconcile([p(3)]); // missing changed touch, still clear the lost joystick
assert.equal(t.axis,0);
assert.deepEqual(t.offset,{x:0,y:0});
assert.equal(t.held('jump'),true);
t.reconcile([], [p(3)]);
assert.equal(t.held('jump'),false);
assert.ok(t.begin('joystick',p(1,-30),center));
assert.equal(t.axis,-1);
assert.ok(t.begin('fire',p(2)));
t.clear(); // app background, cancel, rotation
assert.equal(t.axis,0);
assert.equal(t.held('fire'),false);
assert.ok(t.begin('fire',p(2))); // identifier reusable
t.reconcile([]);
assert.equal(t.held('fire'),false);
console.log('Touch ownership, simultaneous actions, missing release, cancellation and reuse verified.');
