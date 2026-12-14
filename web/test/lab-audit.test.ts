import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import test from 'node:test';
import {createCatalog} from '../../core/src/catalog.ts';
import {pointKey,printedHole as printable,railMiddle,stripKey} from '../../core/src/board.ts';
import type {Point} from '../../core/src/board.ts';
import {placeCircuit} from '../../core/src/place.ts';
import type {Placement} from '../../core/src/place.ts';
import type {Circuit} from '../../core/src/circuit.ts';
import {experiments,makeCircuit,simulate,blankMemory} from '../src/lab-data.ts';
import type {Bit,Experiment,Memory,Signals} from '../src/lab-data.ts';
import {labExamples} from '../src/lab-cases.ts';
import {benchPlacement,testPoints,withInputJumpers} from '../src/lab-test-points.ts';

const dir=new URL('../../catalog/parts/',import.meta.url);
const catalog=createCatalog(readdirSync(dir).filter(n=>n.endsWith('.json')).map(n=>JSON.parse(readFileSync(new URL(n,dir),'utf8'))),{minReviews:2});
// Pins and LED designators from the recorded handout transcription, not derived from the gate solver.
const reference: Record<number,{chips:string[];input:string[];output:string[];drivers:string[];indicators:string[];anchors:Record<string,string[]>}> = {
  8:{chips:['SN74LS00N','SN74LS04N'],input:['A','B'],output:['S','Co'],drivers:['U1.11','U2.2'],indicators:['R4','R3'],
      anchors:{A:['U1.2','U1.9','SW1.2'],B:['U1.1','U1.5','SW2.2'],T:['U1.3','U1.10','U1.4','U2.1'],U:['U1.8','U1.12'],V:['U1.6','U1.13']}},
  9:{chips:['SN74LS86AN','SN74LS08N','SN74LS32N'],input:['A','B','Ci'],output:['S','Co'],drivers:['U1.6','U3.3'],indicators:['R4','R5'],
      anchors:{A:['U1.1','U2.2','SW1.2'],B:['U1.2','U2.1','SW2.2'],Ci:['U1.5','U2.5','SW3.2'],T:['U1.3','U1.4','U2.4'],U:['U2.3','U3.2'],V:['U2.6','U3.1']}},
  10:{chips:['SN74LS04N','SN74LS08N'],input:['A','B'],output:['D0','D1','D2','D3'],drivers:['U2.3','U2.6','U2.8','U2.11'],indicators:['R6','R5','R4','R3'],
      anchors:{A:['U1.1','U2.9','U2.13','SW1.2'],B:['U1.3','U2.5','U2.12','SW2.2'],An:['U1.2','U2.2','U2.4'],Bn:['U1.4','U2.1','U2.10']}},
  11:{chips:['SN74LS11N','SN74LS11N'],input:['In','AB','C','D'],output:['X','Y','Z','W'],drivers:['U1.12','U1.6','U1.8','U2.12'],indicators:['R5','R6','R7','R8'],
      anchors:{In:['U1.1','U1.5','U1.9','U2.13','SW1.2'],AB:['U1.2','U1.4','U1.10','U2.1','SW2.2'],C:['U1.13','U1.3','SW3.2'],D:['U1.11','U2.2','SW4.2']}},
  12:{chips:['CD4001BE'],input:['R','S'],output:['Q','Qn'],drivers:['U1.4','U1.3'],indicators:['R4','R3'],
      anchors:{R:['U1.1','SW1.2'],S:['U1.6','SW2.2'],Q:['U1.4','U1.2'],Qn:['U1.3','U1.5']}},
  13:{chips:['SN74LS00N'],input:['D','Clk'],output:['Q','Qn'],drivers:['U1.11','U1.8'],indicators:['R4','R3'],
      anchors:{D:['U1.1','SW1.2'],Clk:['U1.2','U1.5','SW2.2'],P:['U1.3','U1.4','U1.9'],N:['U1.6','U1.13'],Q:['U1.11','U1.10'],Qn:['U1.8','U1.12']}},
};

const low:Memory={Q:0,Qn:1}, high:Memory={Q:1,Qn:0}, forbidden:Memory={Q:0,Qn:0};
const priorStates=[blankMemory,low,high,forbidden];
const binary=[0,1] as const;
const ternary=[0,1,null] as const;
const range=(names:readonly string[], alphabet:readonly Bit[]):Signals[] =>
  names.reduce<Signals[]>((rows,key)=>rows.flatMap(row=>alphabet.map(v=>({...row,[key]:v}))),[{}]);
const word=(x:Signals)=>Object.values(x).map(v=>v??'?').join('');
const knownOrUnknown=(p:Memory):[Bit,Bit]=>p.Q!==null&&p.Qn!==null&&(p.Q+p.Qn===1)?[p.Q,p.Qn]:[null,null];

// Separate arithmetic/Boolean and state-machine oracles, not copies of the gate solver.
function known(e:Experiment,s:Signals,p:Memory):Bit[] {
  const {A,B,Ci,C,D,AB,In,R,S,Clk}=s;
  switch(e.id){
    case 8:{const n=A!+B!;return [n%2 as Bit,Number(n>=2) as Bit];}
    case 9:{const n=A!+B!+Ci!;return [n%2 as Bit,Number(n>=2) as Bit];}
    case 10:return [0,1,2,3].map(i=>Number(i===2*A!+B!) as Bit);
    case 11:{const x=Number(In===1&&AB===1&&C===1) as Bit,z=Number(In===1&&AB===1&&D===1) as Bit;return [x,x,z,z];}
    case 12:return R===1&&S===1?[0,0]:R===1?[1,0]:S===1?[0,1]:knownOrUnknown(p);
    case 13:return Clk===1?[(1-D!) as Bit,D]:knownOrUnknown(p);
    default: throw new Error('Unexpected experiment');
  }
}
const actual=(e:Experiment,s:Signals,p:Memory=blankMemory)=>{const y=simulate(e,s,p);return e.outputs.map(n=>y[n]);};

type Unwired = {split:string[];merged:string[];roots:Map<string,string[]>};
function continuity(c:Circuit,p:Placement,extraPoints:ReadonlyMap<string,Point>=new Map()):Unwired{
  const parent=new Map<string,string>();
  const root=(k:string):string=>{
    const up=parent.get(k);
    if(!up||up===k)return k;
    const h=root(up);parent.set(k,h);return h;
  };
  const physical=(x:Point):string=>x.kind==='hole'?'s:'+stripKey(x):x.kind==='rail'?'r:'+x.rail+':'+(p.board.splitRails?(x.col<railMiddle(p.board)?'left':'right'):'solid'):'x:'+pointKey(x);
  for(const w of p.jumpers)parent.set(root(physical(w.from)),root(physical(w.to)));
  const points=new Map<string,Point>(extraPoints);
  for(const ic of p.ics)for(const pin of ic.pins)points.set(ic.ref+'.'+pin.name,pin.hole);
  for(const part of p.parts)for(const leg of part.legs)points.set(part.ref+'.'+leg.pin,leg.hole);
  const roots=new Map<string,string[]>();
  for(const n of c.nets){
    const keys=n.pins.map(ref=>{const t=points.get(ref);assert(t,ref);return root(physical(t));});
    for(const supply of p.supplies.filter(s=>s.net===n.name)) keys.push(root(physical({kind:'rail',rail:supply.rail,col:p.board.railStart})));
    roots.set(n.name,[...new Set(keys)]);
  }
  const owners=new Map<string,string>();
  const merged:string[]=[];
  for(const [n,list] of roots)for(const k of list){
    const old=owners.get(k);
    if(old&&old!==n)merged.push([old,n].sort().join('/'));else owners.set(k,n);
  }
  return {split:[...roots].filter(([,list])=>list.length!==1).map(([n])=>n),merged:[...new Set(merged)],roots};
}

for(const e of experiments){
  const ref=reference[e.id], c=makeCircuit(e,catalog), p=placeCircuit(c,catalog), pts=testPoints(e,p);
  const icPins=new Map(p.ics.flatMap(ic=>ic.pins.map(pin=>[ic.ref+'.'+pin.number,ic.ref+'.'+pin.name])));
  const check=(pass:number,title:string,body:()=>void)=>test('Deney '+e.id+' / '+String(pass).padStart(2,'0')+' '+title,body);

  check(1,'handout chips, input labels, outputs and indicator references',()=>{
    assert.deepEqual(e.chips,ref.chips);
    assert.deepEqual(e.inputs,ref.input);
    assert.deepEqual(e.outputs,ref.output);
    assert.deepEqual(e.outputs.map(n=>e.lamps.find(([,signal])=>signal===n)?.[0]),ref.indicators);
    if(e.id===11){assert.equal(e.lamps.length,8);assert.equal(e.inputs.includes('A')||e.inputs.includes('B'),false);}
  });

  check(2,'signal paths go to the expected numbered chip pins',()=>{
    const net=(n:string)=>c.nets.find(t=>t.name===n)?.pins??[];
    for(const [n,pins] of Object.entries(ref.anchors)){
      const actualPins=net(n).filter(t=>/^U\d+\.|^SW\d+\./.test(t));
      if(!e.outputs.includes(n))assert.equal(actualPins.length,pins.length,n);
      for(const pin of pins)assert(net(n).includes(icPins.get(pin)??''),n+' / '+pin);
    }
    ref.output.forEach((n,i)=>{
      assert(net(n).includes(icPins.get(ref.drivers[i])??''),n+' driver');
      assert(net(n).includes(ref.indicators[i]+'.1'),n+' indicator');
      const terminal=pts.outputs.find(x=>x.net===n)!;
      assert.equal(terminal.ref+'.'+terminal.number,ref.drivers[i]);
    });
    e.lamps.forEach(([resistor,signal],i)=>{
      const led='D'+(i+1);
      assert(net(signal).includes(resistor+'.1'),resistor+' input');
      assert.deepEqual([...net('IND_'+(i+1))].sort(),[resistor+'.2',led+'.A'].sort());
      assert(net('GND').includes(led+'.K'),led+' cathode');
      assert(p.parts.some(x=>x.ref===resistor&&x.kind==='resistor'&&x.value==='390'));
    });
  });

  check(3,'complete 0/1 truth table against an independent model',()=>{
    for(const row of range(e.inputs,binary))
      for(const prior of e.memory?priorStates:[blankMemory])
        assert.deepEqual(actual(e,row,prior),known(e,row,prior),word(row)+' '+JSON.stringify(prior));
  });

  check(4,'every combination with an unplugged input',()=>{
    for(const row of range(e.inputs,ternary).filter(s=>Object.values(s).includes(null))){
      for(const prior of e.memory?priorStates:[blankMemory]){
        const possibilities=range(e.inputs,binary).filter(s=>e.inputs.every(n=>row[n]===null||row[n]===s[n]));
        const ys=possibilities.map(s=>known(e,s,prior));
        const expected=e.outputs.map((_,i)=>ys.every(y=>y[i]===ys[0][i])?ys[0][i]:null);
        assert.deepEqual(actual(e,row,prior),expected,word(row)+' '+JSON.stringify(prior));
      }
    }
  });

  check(5,'switching sequence and retained state, where applicable',()=>{
    const sequence: [Signals,Bit[]][] = e.id===12?[
      [{R:0,S:0},[null,null]],[{R:1,S:0},[1,0]],[{R:0,S:0},[1,0]],[{R:0,S:1},[0,1]],[{R:0,S:0},[0,1]],[{R:1,S:1},[0,0]],[{R:0,S:0},[null,null]],
    ]:e.id===13?[
      [{D:0,Clk:0},[null,null]],[{D:0,Clk:1},[1,0]],[{D:1,Clk:1},[0,1]],[{D:1,Clk:0},[0,1]],[{D:0,Clk:0},[0,1]],[{D:0,Clk:1},[1,0]],[{D:1,Clk:0},[1,0]],
    ]:range(e.inputs,binary).reverse().map(s=>[s,known(e,s,blankMemory)]);
    let prior=blankMemory;
    for(const [input,expected] of sequence){
      const out=simulate(e,input,prior);
      assert.deepEqual(e.outputs.map(n=>out[n]),expected,word(input));
      prior={Q:out.Q??null,Qn:out.Qn??null};
    }
  });

  check(6,'all jumper ends and strips connect exactly the intended nets',()=>{
    const state=continuity(c,p);
    assert.deepEqual(state.split,[]);
    assert.deepEqual(state.merged,[]);
    const unique=new Set<string>();
    for(const j of p.jumpers)for(const endpoint of [j.from,j.to]){
      const id=pointKey(endpoint);assert(!unique.has(id),j.id+' shares '+id);unique.add(id);
    }
  });

  check(7,'regulated supply rails, DIP notch orientation and per-chip power pins',()=>{
    const state=continuity(c,p);
    assert.deepEqual(p.supplies.map(s=>[s.net,s.volts]).sort(),[['GND',0],['VCC',5]]);
    assert.notDeepEqual(state.roots.get('VCC'),state.roots.get('GND'));
    for(const u of p.ics.filter(u=>u.ref.startsWith('U'))){
      const pin14=u.pins.find(t=>t.number===14)!,pin7=u.pins.find(t=>t.number===7)!,pin1=u.pins.find(t=>t.number===1)!;
      assert(c.nets.find(n=>n.name==='VCC')?.pins.includes(u.ref+'.'+pin14.name));
      assert(c.nets.find(n=>n.name==='GND')?.pins.includes(u.ref+'.'+pin7.name));
      assert.equal(pin14.hole.row,'e');assert.equal(pin7.hole.row,'f');assert.equal(pin1.hole.row,'f');
      assert.equal(pin1.hole.col,pin14.hole.col);
      const cap='C'+u.ref.slice(1);
      assert(p.parts.some(x=>x.ref===cap&&x.kind==='capacitor'&&x.value==='100n'));
      assert(c.nets.find(n=>n.name==='VCC')?.pins.includes(cap+'.1'));
      assert(c.nets.find(n=>n.name==='GND')?.pins.includes(cap+'.2'));
    }
  });

  check(8,'deliberately removed jumper and virtual rail short both fail the checker',()=>{
    const i=p.jumpers.findIndex(w=>e.inputs.includes(w.net)&&w.purpose==='link');
    assert(i>=0,'expected at least one signal jumper');
    const wire=p.jumpers[i];
    const opened={...p,jumpers:p.jumpers.filter((_,n)=>n!==i)};
    assert(continuity(c,opened).split.includes(wire.net),wire.id+' should open '+wire.net);
    const {zero,one}=pts.inputs[0];
    const shorted:Placement={...p,jumpers:[...p.jumpers,{id:'test-only-short',net:'test',purpose:'link',from:zero,to:one}]};
    assert(continuity(c,shorted).merged.includes('GND/VCC'));
  });

  check(9,'probe holes, COM and rail coordinates agree with the same drawing',()=>{
    const used=new Set(p.jumpers.flatMap(j=>[j.from,j.to]).map(pointKey));
    for(const outputs of pts.outputs){
      assert(outputs.probe);
      assert.equal(stripKey(outputs.probe),stripKey(outputs.pin));
      assert(!used.has(pointKey(outputs.probe)));
    }
    for(const q of pts.inputs){
      for(const [hole,n] of [[q.com,2],[q.zero,3],[q.one,1]] as const){
        assert.deepEqual(hole,p.ics.find(u=>u.ref===q.ref)?.pins.find(t=>t.number===n)?.hole);
        for(const orientation of ['a-top','j-top'] as const)assert(printable(hole,orientation).endsWith(String(hole.col)));
      }
      assert.equal(new Set([q.com,q.zero,q.one].map(stripKey)).size,3);
    }
  });

  check(10,'example on screen and print sheet has the documented result',()=>{
    const demo=labExamples[e.id];
    assert.deepEqual(Object.keys(demo.inputs),e.inputs);
    assert.deepEqual(Object.keys(demo.outputs),e.outputs);
    assert.deepEqual(known(e,demo.inputs,blankMemory),Object.values(demo.outputs));
    assert.deepEqual(actual(e,demo.inputs,blankMemory),Object.values(demo.outputs));
  });

  check(11,'no switch in the bench plan; one real jumper per input and no rail short',()=>{
    const bench=benchPlacement(p,pts);
    assert.deepEqual(bench.ics.map(u=>u.part),e.chips);
    assert.deepEqual(bench.jumpers,p.jumpers);
    const pads=new Map<string,Point>();
    for(const t of pts.inputs){
      const sw=p.ics.find(u=>u.ref===t.ref)!;
      for(const pin of sw.pins)pads.set(sw.ref+'.'+pin.name,pin.hole);
    }
    const occupied=new Set([
      ...bench.ics.flatMap(u=>u.pins.map(pin=>pin.hole)),...bench.parts.flatMap(p=>p.legs.map(l=>l.hole)),
      ...bench.jumpers.flatMap(j=>[j.from,j.to]),
    ].map(pointKey));
    assert.equal(new Set([...pads.values()].map(pointKey)).size,pts.inputs.length*3);
    for(const pad of pads.values())assert(!occupied.has(pointKey(pad)),'target hole is free');
    for(const row of range(e.inputs,ternary)){
      const wired=withInputJumpers(bench,pts,row);
      const movable=wired.jumpers.slice(bench.jumpers.length);
      assert.equal(movable.length,Object.values(row).filter(bit=>bit!==null).length);
      const state=continuity(c,wired,pads);
      const low=state.roots.get('GND')![0], high=state.roots.get('VCC')![0];
      assert.notEqual(low,high,word(row)+' must not short the two rails');
      assert.deepEqual(state.split,[]);
      for(const t of pts.inputs){
        const bit=row[t.net], wire=movable.find(x=>x.net===t.net), root=state.roots.get(t.net)![0];
        if(bit===null){assert(!wire);assert(root!==low&&root!==high);}
        else{
          assert(wire);
          assert.deepEqual(wire.from,t.com);
          assert.deepEqual(wire.to,bit===0?t.zero:t.one);
          assert.equal(root,bit===0?low:high);
        }
      }
    }
  });
}
