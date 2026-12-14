import {ALL_ROWS, hole, halfOf, pointKey} from '../../core/src/board.ts';
import type {Hole} from '../../core/src/board.ts';
import {coveredHoles} from '../../core/src/packages.ts';
import type {Placement,PlacedJumper} from '../../core/src/place.ts';
import type {Experiment,Signals} from './lab-data.ts';

type CheckPoint = {label:string; hole:Hole};
export type TestFocus = {label:string; center:Hole; points:CheckPoint[]};

export function testPoints(e:Experiment, p:Placement) {
  const occupied = new Set([
    ...p.ics.flatMap(u=>[...u.pins.map(pin=>pin.hole),...coveredHoles(u.package,u.startCol)]),
    ...p.parts.flatMap(c=>c.legs.map(leg=>leg.hole)),
    ...p.jumpers.flatMap(w=>[w.from,w.to]),
  ].map(pointKey));
  const inputs=e.inputs.map((net,i)=>{
    const sw=p.ics.find(u=>u.ref==='SW'+(i+1));
    const pin=(number:number)=>sw?.pins.find(k=>k.number===number)?.hole;
    const com=pin(2), zero=pin(3), one=pin(1);
    if(!sw||!com||!zero||!one) throw new Error('Missing reserved jumper holes for '+net);
    return {net,ref:sw.ref,com,zero,one};
  });
  const outputs=e.outputs.map(net=>{
    // The net can have feedback inputs, so locate the gate's actual driver, not the first pin in the net.
    const driver=e.gates.find(g=>g[5]===net);
    const ref=driver?'U'+(driver[1]+1):undefined;
    const number=driver?.[3];
    const pin=ref&&p.ics.find(u=>u.ref===ref)?.pins.find(k=>k.number===number)?.hole;
    if(!ref||!number||!pin) throw new Error('Missing output pin for '+net);
    const probe=ALL_ROWS.filter(r=>halfOf(r)===halfOf(pin.row))
      .map(r=>hole(pin.col,r)).find(h=>!occupied.has(pointKey(h)));
    return {net,ref,number,pin,probe};
  });
  return {inputs,outputs};
}

// CircuitPlan reserves three separate, prewired strips with a virtual footprint.
// On the real board these are empty holes, not a switch to install.
export function benchPlacement(p:Placement, points:ReturnType<typeof testPoints>):Placement {
  const reserved=new Set(points.inputs.map(t=>t.ref));
  return {...p,ics:p.ics.filter(u=>!reserved.has(u.ref))};
}

export function inputJumpers(points:ReturnType<typeof testPoints>, inputs:Signals):PlacedJumper[] {
  return points.inputs.flatMap((t,i)=>{
    const bit=inputs[t.net];
    return bit===0||bit===1?[{id:'input-jumper-'+i,net:t.net,purpose:'link',from:t.com,to:bit===0?t.zero:t.one}]:[];
  });
}

export function withInputJumpers(p:Placement,points:ReturnType<typeof testPoints>,inputs:Signals):Placement {
  return {...p,jumpers:[...p.jumpers,...inputJumpers(points,inputs)]};
}
