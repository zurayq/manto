
import { CIRCUIT_FORMAT } from '../../core/src/circuit.ts';
import type { Circuit, Part } from '../../core/src/circuit.ts';
import type { Catalog } from '../../core/src/catalog.ts';

type GateType = 'and' | 'nand' | 'or' | 'nor' | 'xor' | 'not';
type Gate = readonly [GateType, number, readonly number[], number, readonly string[], string];
type Lamp = readonly [string, string];
export type Bit = 0 | 1 | null;
export type Signals = Record<string, Bit>;
export type Memory = { Q: Bit; Qn: Bit };
export const blankMemory: Memory = {Q: null, Qn: null};
export type Experiment = {
  id: number; page: number; title: string; name: string; intro: string;
  chips: readonly string[]; inputs: readonly string[]; outputs: readonly string[];
  gates: readonly Gate[]; lamps: readonly Lamp[]; notes: readonly string[]; memory?: boolean;
};

export const pinRefs: Record<string, string> = {
  Ci: 'Cᵢ', Co: 'Cₒ', Qn: 'Q′', AB: 'A/B', In: 'Giriş', Clk: 'Clk',
  D0:'0',D1:'1',D2:'2',D3:'3',
};
export const pretty = (label: string) => pinRefs[label] ?? label;
export const experiments: readonly Experiment[] = [
  {
    id: 8, page: 9, title: 'Yarım Toplayıcı', name:'Half adder',
    intro: '7400 ve 7404 ile iki bitin toplamını ve eldeyi gözlemle.',
    chips: ['SN74LS00N','SN74LS04N'], inputs:['A','B'], outputs:['S','Co'],
    gates:[
      ['nand',0,[2,1],3,['A','B'],'T'],
      ['nand',0,[9,10],8,['A','T'],'U'],
      ['nand',0,[4,5],6,['T','B'],'V'],
      ['nand',0,[12,13],11,['U','V'],'S'],
      ['not',1,[1],2,['T'],'Co'],
    ],
    lamps:[['R1','A'],['R2','B'],['R3','Co'],['R4','S']], notes:[],
  },
  {
    id: 9, page: 10, title: 'Tam Toplayıcı', name:'Full adder',
    intro:'Üç girişle toplam (S) ve elde (Cₒ) çıkışlarını karşılaştır.',
    chips:['SN74LS86AN','SN74LS08N','SN74LS32N'], inputs:['A','B','Ci'], outputs:['S','Co'],
    gates:[
      ['xor',0,[1,2],3,['A','B'],'T'], ['xor',0,[4,5],6,['T','Ci'],'S'],
      ['and',1,[1,2],3,['B','A'],'U'], ['and',1,[4,5],6,['T','Ci'],'V'],
      ['or',2,[1,2],3,['V','U'],'Co'],
    ],
    lamps:[['R1','A'],['R2','B'],['R3','Ci'],['R4','S'],['R5','Co']], notes:[],
  },
  {
    id: 10, page: 11, title: 'Binary–Decimal Decoder', name:'2-to-4 decoder',
    intro:'İki girişten dört etkin-yüksek çıkış üret. A en anlamlı bittir.',
    chips:['SN74LS04N','SN74LS08N'], inputs:['A','B'], outputs:['D0','D1','D2','D3'],
    gates:[
      ['not',0,[1],2,['A'],'An'], ['not',0,[3],4,['B'],'Bn'],
      ['and',1,[1,2],3,['Bn','An'],'D0'], ['and',1,[4,5],6,['An','B'],'D1'],
      ['and',1,[10,9],8,['Bn','A'],'D2'], ['and',1,[13,12],11,['A','B'],'D3'],
    ],
    lamps:[['R1','B'],['R2','A'],['R3','D3'],['R4','D2'],['R5','D1'],['R6','D0']], notes:[],
  },
  {
    id: 11, page: 12, title: 'Demultiplexer', name:'Demultiplexer',
    intro:'7411 kapılarını föyde çizildiği gibi incele. Bu çizimde A ve B aynı düğüme bağlı.',
    chips:['SN74LS11N','SN74LS11N'], inputs:['In','AB','C','D'], outputs:['X','Y','Z','W'],
    gates:[
      ['and',0,[1,2,13],12,['In','AB','C'],'X'],
      ['and',0,[3,4,5],6,['C','AB','In'],'Y'],
      ['and',0,[10,11,9],8,['AB','D','In'],'Z'],
      ['and',1,[1,2,13],12,['AB','D','In'],'W'],
    ],
    lamps:[['R1','AB'],['R2','AB'],['R3','C'],['R4','D'],['R5','X'],['R6','Y'],['R7','Z'],['R8','W']],
    notes:[
      'Föyde A ve B, ilk 7411’in 10 numaralı pinine giden çizgide nokta ile birleşiyor. Birleşen iki uca ayrı 0 ve 1 verme. Güvenli izleme için A/B tek giriş olarak gösteriliyor.',
      'Malzeme tablosu 9 LED ve 9 direnç diyor; şemada 8 gösterge çizili. Planda sadece çizilen 8 dal var. Bu, bağımsız seçim girişli klasik demultiplexer ile aynı değildir.',
    ],
  },
  {
    id: 12, page: 13, title: 'NOR ile RS Flip-Flop', name:'NOR SR latch',
    intro:'İki NOR kapısıyla durum saklamayı ve yasak giriş durumunu gör.',
    chips:['CD4001BE'], inputs:['R','S'], outputs:['Q','Qn'], memory:true,
    gates:[['nor',0,[1,2],3,['R','Q'],'Qn'],['nor',0,[5,6],4,['Qn','S'],'Q']],
    lamps:[['R1','S'],['R2','R'],['R3','Qn'],['R4','Q']],
    notes:['Çıkış adları föydeki gibi: 4001 pin 3 = Q′, pin 4 = Q. Bu etiketlerle R=1, S=0 iken Q=1; S=1, R=0 iken Q=0.',
      'R=S=1 iken iki çıkış da 0 olur (yasak durum). İkisi aynı anda 0’a dönerse kalan durum garanti edilmez. Başlangıç durumu da belirsizdir.'],
  },
  {
    id: 13, page: 14, title:'NAND ile D Flip-Flop', name:'Gated D latch',
    intro:'Clk=1 iken çıkış izler; Clk=0 iken son durumu tutar.',
    chips:['SN74LS00N'], inputs:['D','Clk'], outputs:['Q','Qn'], memory:true,
    gates:[
      ['nand',0,[1,2],3,['D','Clk'],'P'],['nand',0,[4,5],6,['P','Clk'],'N'],
      ['nand',0,[9,10],8,['P','Q'],'Qn'],['nand',0,[12,13],11,['Qn','N'],'Q'],
    ],
    lamps:[['R1','Clk'],['R2','D'],['R3','Qn'],['R4','Q']],
    notes:['Föy “D Flip Flop” diyor; bu çizim kenar tetiklemeli değil, seviye duyarlı bir D mandalıdır.',
      'Föyün etiketleri korunmuştur: pin 8 = Q′ ve pin 11 = Q. Clk=1 iken bu etiketlerle Q′=D ve Q=D̄; Clk=0 son durumu tutar.'],
  },
];

export function makeCircuit(e: Experiment, catalog: Catalog): Circuit {
  const parts: Part[] = [];
  const nets = new Map<string, string[]>();
  const used = new Set<string>();
  const add = (name: string, pin: string) => {
    if (used.has(pin)) throw new Error('Pin used twice: '+pin);
    used.add(pin);
    nets.set(name,[...(nets.get(name) ?? []),pin]);
  };
  e.chips.forEach((part,i)=>parts.push({ref:'U'+(i+1),kind:'ic',part}));
  for(const [,chip,pins,out,ins,signal] of e.gates){
    const def = catalog.entry(e.chips[chip]);
    if(!def)throw new Error('Unknown chip: '+e.chips[chip]);
    const key=(p:number,t:string)=>{
      const pin=def.pins.find(x=>x.number===p);
      if(!pin||pin.type!==t)throw new Error(def.id+': pin '+p+' is not '+t);
      return 'U'+(chip+1)+'.'+pin.name;
    };
    pins.forEach((p,i)=>add(ins[i],key(p,'input')));
    add(signal,key(out,'output'));
  }
  for(let i=0;i<e.chips.length;i++){
    const def=catalog.entry(e.chips[i]);
    if(!def)throw new Error('Unknown chip: '+e.chips[i]);
    for(const p of def.pins){
      const pRef='U'+(i+1)+'.'+p.name;
      if(p.type==='supply')add('VCC',pRef);
      if(p.type==='ground'||(p.type==='input'&&!used.has(pRef)))add('GND',pRef);
    }
    const ref='C'+(i+1);
    parts.push({kind:'capacitor',ref,value:'100n'});
    add('VCC',ref+'.1');add('GND',ref+'.2');
  }
  const terminals: NonNullable<Circuit['terminals']> = [];
  for(const [i,s] of e.inputs.entries()){
    const ref='SW'+(i+1);
    parts.push({ref,kind:'ic',part:'EG1218'});
    add('VCC',ref+'.1');add('GND',ref+'.3');add(s,ref+'.COM');
    terminals.push({name:pretty(s),pin:ref+'.COM'});
  }
  for(const [i,[name,signal]] of e.lamps.entries()){
    const led='D'+(i+1);
    parts.push({ref:name,kind:'resistor',value:'390'},{ref:led,kind:'led',value:e.inputs.includes(signal)?'yellow':'green'});
    add(signal,name+'.1');add('IND_'+(i+1),name+'.2');add('IND_'+(i+1),led+'.A');add('GND',led+'.K');
  }
  for(const name of e.outputs){
    const pin=nets.get(name)?.find(p=>p.startsWith('U'));
    if(pin)terminals.push({name:pretty(name),pin});
  }
  return {format:CIRCUIT_FORMAT,title:'Deney '+e.id+' · '+e.title,supplies:[{net:'VCC',volts:5},{net:'GND',volts:0}],parts,terminals,nets:[...nets].map(([name,pins])=>({name,pins}))};
}

function gate(type: GateType, n: number[]): number {
  switch(type){
    case 'and': return n.every(Boolean)?1:0;
    case 'nand': return n.every(Boolean)?0:1;
    case 'or': return n.some(Boolean)?1:0;
    case 'nor': return n.some(Boolean)?0:1;
    case 'xor': return n.reduce((a,b)=>a^b,0);
    case 'not': return n[0]===0?1:0;
  }
}

// Solve the actual pin netlist, not a second set of hardcoded UI equations. For open inputs,
// enumerate both digital possibilities; report only values shared by every legal outcome.
// For latches, persistent outputs disambiguate the two stable solutions in the hold state.
export function simulate(e: Experiment, input: Signals, prev: Memory=blankMemory): Signals {
  const options: Record<string, number>[]=[];
  const gi=e.gates.map(g=>g[5]);
  for(let mask=0;mask<2**e.inputs.length;mask++){
    const ins:Record<string,number>={};
    e.inputs.forEach((k,i)=>{ins[k]=(mask>>i)&1;});
    if(e.inputs.some(n=>input[n]!==null&&input[n]!==ins[n])) continue;
    const stable:Record<string,number>[]=[];
    for(let om=0;om<2**gi.length;om++){
      const state={...ins};
      gi.forEach((k,i)=>{state[k]=(om>>i)&1;});
      if(e.gates.every(([op,,,,xs,y])=>gate(op,xs.map(x=>state[x]))===state[y]))stable.push(state);
    }
    const held=e.memory&&stable.length>1?stable.filter(s=>s.Q===prev.Q&&s.Qn===prev.Qn):[];
    options.push(...(held.length?held:stable));
  }
  return Object.fromEntries([...e.inputs,...gi].map(n=>[n, options.length&&options.every(x=>x[n]===options[0][n])?options[0][n] as 0|1:null]));
}
