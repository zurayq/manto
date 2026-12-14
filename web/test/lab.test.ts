
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import test from 'node:test';
import {createCatalog} from '../../core/src/catalog.ts';
import {placeCircuit} from '../../core/src/place.ts';
import {verifyPlacement} from '../../core/src/verify.ts';
import {buildSteps} from '../../core/src/steps.ts';
import {validateCircuit} from '../../core/src/validate.ts';
import {experiments,makeCircuit,simulate} from '../src/lab-data.ts';
import {testPoints} from '../src/lab-test-points.ts';
import {pointKey,stripKey} from '../../core/src/board.ts';
import {coveredHoles} from '../../core/src/packages.ts';
import type {Bit,Signals} from '../src/lab-data.ts';
const dir=new URL('../../catalog/parts/',import.meta.url);
const c=createCatalog(readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>JSON.parse(readFileSync(new URL(n,dir),'utf8'))),{minReviews:2});
const e=(n:number)=>experiments.find(x=>x.id===n)!;
const net=(n:number,s:string)=>makeCircuit(e(n),c).nets.find(x=>x.name===s)?.pins??[];
const gates=(n:number,input:Signals,states?:{Q:Bit;Qn:Bit})=>{const x=e(n),y=simulate(x,input,states);return x.outputs.map(k=>y[k]);};

test('Only six lab pages from the approved range',()=>assert.deepEqual(experiments.map(x=>x.id),[8,9,10,11,12,13]));
for(const x of experiments){
 test('Experiment '+x.id+' has a checked board and build guide',()=>{
   const circuit=makeCircuit(x,c);
   assert.deepEqual(validateCircuit(circuit,c),[]);
   const p=placeCircuit(circuit,c);
   assert.deepEqual(verifyPlacement(circuit,c,p),[]);
   assert(p.board.columns>=30);
   assert.equal(p.ics.length,x.chips.length+x.inputs.length);
   assert.equal(p.parts.filter(x=>x.kind==='led').length,x.lamps.length);
   assert.equal(p.parts.filter(x=>x.kind==='resistor'&&x.value==='390').length,x.lamps.length);
   assert(p.supplies.some(l=>l.volts===5)&&p.supplies.some(l=>l.volts===0));
   const steps=buildSteps(circuit,c,p);
   assert(steps.length>=17);
   assert(steps[0].kit?.length);
   assert(steps.some(t=>t.checklist));
   assert(steps.at(-1)?.finish);
   for(const part of p.ics.filter(x=>/^U/.test(x.ref))){
     assert.equal(part.pins.find(x=>x.number===14)?.hole.row,'e');
     assert.equal(part.pins.find(x=>x.number===1)?.hole.row,'f');
   }
 });
}
test('8/9: every input combination gives the independent sum and carry',()=>{
 for(const id of [8,9])for(const A of [0,1] as const)for(const B of [0,1] as const)for(const Ci of (id===8?[0]:[0,1]) as Bit[]){
  const sum=A+B+(Ci??0);assert.deepEqual(gates(id,{A,B,Ci}),[sum%2,Math.floor(sum/2)]);
 }
 assert.deepEqual(gates(9,{A:null,B:0,Ci:0}),[null,0]);
 assert(net(8,'Co').includes('U2.1Y')&&net(8,'Co').includes('R3.1'));
 assert(net(9,'B').includes('U2.1A')&&net(9,'A').includes('U2.1B'));
 assert(net(9,'V').includes('U3.1A')&&net(9,'U').includes('U3.1B'));
});
test('10: one-hot 00, 01, 10, 11; mapped back to R6, R5, R4, R3',()=>{
 for(const A of [0,1] as const)for(const B of [0,1] as const)assert.deepEqual(gates(10,{A,B}),[0,1,2,3].map(i=>Number(i===2*A+B)));
 for(const [n,r] of [['D0','R6'],['D1','R5'],['D2','R4'],['D3','R3']])assert(net(10,n).includes(r+'.1'));
});
test('11: follows the actual shared A/B node rather than inventing independent selection',()=>{
 assert.equal(e(11).lamps.length,8);assert(!e(11).inputs.includes('A'));assert(!e(11).inputs.includes('B'));
 for(let m=0;m<16;m++){
  const [In,AB,C,D]=[0,1,2,3].map(i=>(m>>i)&1 as Bit);
  assert.deepEqual(gates(11,{In,AB,C,D}),[In&&AB&&C,In&&AB&&C,In&&AB&&D,In&&AB&&D]);
 }
});
test('12: labels, initial unknown, set/reset, hold and prohibited state are modeled as drawn',()=>{
 assert.deepEqual(gates(12,{R:0,S:0}),[null,null]);
 assert.deepEqual(gates(12,{R:1,S:0}),[1,0]);
 assert.deepEqual(gates(12,{R:0,S:1}),[0,1]);
 assert.deepEqual(gates(12,{R:1,S:1}),[0,0]);
 assert.deepEqual(gates(12,{R:0,S:0},{Q:0,Qn:1}),[0,1]);
 assert.deepEqual(gates(12,{R:0,S:0},{Q:0,Qn:0}),[null,null]);
 assert(net(12,'Q').includes('U1.K')&&net(12,'Qn').includes('U1.J'));
});
test('13: gated D latch follows throughout high clock and holds during low clock',()=>{
 assert.deepEqual(gates(13,{D:0,Clk:0}),[null,null]);
 assert.deepEqual(gates(13,{D:0,Clk:1}),[1,0]);
 assert.deepEqual(gates(13,{D:1,Clk:1},{Q:1,Qn:0}),[0,1]);
 assert.deepEqual(gates(13,{D:0,Clk:0},{Q:0,Qn:1}),[0,1]);
 assert.deepEqual(gates(13,{D:1,Clk:0},{Q:1,Qn:0}),[1,0]);
 assert(net(13,'Q').includes('U1.4Y')&&net(13,'Qn').includes('U1.3Y'));
});


test('Visible test points use the verified switch nets and unoccupied output probe holes',()=>{
 const drivers:Record<number,Array<[string,number]>> = {
   8:[['U1',11],['U2',2]], 9:[['U1',6],['U3',3]],
   10:[['U2',3],['U2',6],['U2',8],['U2',11]], 11:[['U1',12],['U1',6],['U1',8],['U2',12]],
   12:[['U1',4],['U1',3]], 13:[['U1',11],['U1',8]],
 };
 for(const x of experiments){
   const circuit=makeCircuit(x,c);
   const p=placeCircuit(circuit,c);
   const {inputs,outputs}=testPoints(x,p);
   assert.deepEqual(inputs.map(t=>t.net),x.inputs);
   assert.deepEqual(outputs.map(t=>t.net),x.outputs);
   const occupied=new Set([
     ...p.ics.flatMap(u=>[...u.pins.map(t=>t.hole),...coveredHoles(u.package,u.startCol)]),
     ...p.parts.flatMap(part=>part.legs.map(leg=>leg.hole)),
     ...p.jumpers.flatMap(w=>[w.from,w.to]),
   ].map(pointKey));
   for(const port of inputs){
     const u=p.ics.find(t=>t.ref===port.ref)!;
     for(const [target,n,netName] of [[port.com,2,port.net],[port.zero,3,'GND'],[port.one,1,'VCC']] as const){
       const pin=u.pins.find(t=>t.number===n)!;
       assert.equal(pointKey(target),pointKey(pin.hole));
       assert(circuit.nets.find(t=>t.name===netName)?.pins.includes(u.ref+'.'+pin.name));
     }
     assert.equal(new Set([port.com,port.zero,port.one].map(stripKey)).size,3);
   }
   assert.deepEqual(outputs.map(p=>[p.ref,p.number]),drivers[x.id]);
   for(const t of outputs){
     assert(t.probe,'Each lab output must have an accessible probe hole');
     assert.equal(stripKey(t.probe),stripKey(t.pin));
     assert(!occupied.has(pointKey(t.probe)));
   }
 }
});
