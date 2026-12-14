
import {useEffect,useMemo,useState} from 'react';
import {ALL_ROWS, RAILS, railColumns, railY, rowY, printedHole, printedRow, pointKey, railMiddle} from '../../core/src/board.ts';
import type {Lettering,Point,RailOrder} from '../../core/src/board.ts';
import type {Placement} from '../../core/src/place.ts';
import type {LedBehaviour} from '../../core/src/expect.ts';
import {buildSteps} from '../../core/src/steps.ts';
import type {BuildStep} from '../../core/src/steps.ts';
import {catalog,prepare} from './lab-placement.ts';
import {SceneView} from './SceneView.tsx';
import {has3D} from './scene/has3d.ts';
import type {ViewMode} from './scene/BoardScene.ts';
import {experiments,makeCircuit,simulate,pretty,blankMemory} from './lab-data.ts';
import type {Experiment,Signals,Memory,Bit} from './lab-data.ts';
import './lab.css';

const BASE_RAILS: RailOrder = {top:'red-blue',bottom:'blue-red'};
const gfx = {
  logo:<svg viewBox="0 0 34 34" fill="none" aria-hidden="true"><rect width="34" height="34" rx="10" fill="#087f66"/><path d="M9 11h6v12H9m10-12h6v12h-6m-4-6h4" stroke="white" strokeWidth="2" strokeLinecap="round"/><circle cx="9" cy="11" r="1.7" fill="white"/><circle cx="25" cy="23" r="1.7" fill="white"/></svg>,
  arrow:<svg className="lab-arrow" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4 12 12 4M6 4h6v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
};
const slug=(id:number)=>'/deney/'+id;
const idx=(path:string)=>Number(/^\/deney\/(\d+)\/?$/.exec(path)?.[1] ?? 0);
const nameOf=(p:Point,l:Lettering)=>p.kind==='hole'?printedHole(p,l):p.kind==='socket'?p.ref+' '+p.mark:p.rail.replace('top','Üst ').replace('bottom','Alt ')+' / '+p.col;
const palette=['#4a69a6','#a85420','#287f63','#8a5aad','#ae3e60','#567b33','#866625','#2d7b89'];
const level=(v:Bit|undefined)=>v===0?'0':v===1?'1':'?';

function Header({e}:{e?:Experiment}) {
  return <header className="lab-header">
    <a href="/" className="lab-brand">{gfx.logo}<span>Mantık Lab<small>Devre masası</small></span></a>
    <nav aria-label="Deney seçimi">
      {experiments.map(x=><a key={x.id} href={slug(x.id)} aria-current={e?.id===x.id?'page':undefined}>{String(x.id).padStart(2,'0')}</a>)}
    </nav>
  </header>;
}
function Footer() {
 return <footer className="lab-footer"><span>Öğrenme aracı · İdeal dijital mantık modeli</span><span><a href="/source.tar.gz">Kaynak kod</a> · <a href="/LICENSE.txt">AGPL-3.0</a> · <a href="https://github.com/boraiks/circuitplan.com">CircuitPlan</a> tabanlı</span></footer>;
}
function HeroBoard(){
 return <svg className="lab-hero-art" viewBox="0 0 560 220" aria-hidden="true" role="presentation">
  <defs><pattern id="dots" x="35" y="31" width="12" height="11" patternUnits="userSpaceOnUse"><rect x="2" y="2" width="3" height="3" rx=".5" fill="#9eb5ad"/></pattern></defs>
  <rect x="18" y="28" width="524" height="166" rx="17" fill="#061d19" opacity=".47" transform="translate(0 10)"/>
  <rect x="18" y="28" width="524" height="166" rx="17" fill="#faf9ec"/>
  <rect x="34" y="42" width="491" height="135" fill="url(#dots)"/>
  <path d="M33 52H527M33 173H527" stroke="#b34045" fill="none" strokeWidth="2"/>
  <path d="M33 63H527M33 162H527" stroke="#396ab0" fill="none" strokeWidth="2"/>
  <path d="M19 111H541" stroke="#cbd8cd" strokeWidth="12"/>
  <path d="M76 94V67H110V92M92 133C92 167 292 145 292 133M224 132C224 154 347 150 347 134M306 90C304 49 439 78 439 91M416 132C416 151 463 151 463 133" fill="none" stroke="#449d85" strokeWidth="4" strokeLinecap="round"/>
  <path d="M68 129C88 145 166 143 176 127M185 82Q282 16 370 82M297 123Q365 150 420 119" fill="none" stroke="#e39444" strokeWidth="3.4" strokeLinecap="round"/>
  {[108,255,390].map((x,i)=><g key={x}><rect x={x} y="89" width="73" height="43" rx="6" fill="#182e2a"/><circle cx={x+1} cy="110" r="5" fill="#cbd8cd"/><text x={x+40} y="115" textAnchor="middle" fill="#eef7e8" fontSize="12" fontWeight="700">{['7486','7408','7432'][i]}</text></g>)}
  <circle cx="495" cy="92" r="7" fill="#fcbd66"/><circle cx="495" cy="130" r="7" fill="#38a677"/>
 </svg>;
}
function Home(){
 return <div className="lab-shell">
   <Header/>
   <main className="lab-main">
     <section className="lab-hero"><div>
       <p className="lab-kicker light">2026–27 · DİJİTAL MANTIK</p>
       <h1>Devreyi gör.<br/>Sonra kur.</h1>
       <p>8–13. deneyler için delik delik bağlantı haritası, adım adım kurulum ve döndürülebilir 3D.</p>
       <a className="lab-cta light" href="#deneyler">Deneyleri aç <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 3v10m-4-4 4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg></a>
     </div><figure><HeroBoard/><figcaption>Temsili breadboard çizimi</figcaption></figure></section>
     <section id="deneyler" className="lab-list"><header><div><p className="lab-kicker">LABORATUVAR FÖYÜ</p><h2>Deneyler</h2></div><span className="lab-status">06 deney</span></header>
     <div className="lab-grid">{experiments.map(e=><a className="lab-card" href={slug(e.id)} key={e.id}>
       <span className="lab-number">{String(e.id).padStart(2,'0')}</span><div><span className="lab-kicker">{e.memory?'BELLEK':'KOMBİNASYONEL'}</span><h3>{e.title}</h3><p>{e.intro}</p></div>{gfx.arrow}
     </a>)}</div>
     </section>
   </main><Footer/>
 </div>;
}

function LabMap({p,steps,at,active,signals,e,rails,letters,onPick}:{
  p:Placement;steps:BuildStep[];at:number;active:string|null;signals:Signals;e:Experiment;
  rails:RailOrder;letters:Lettering;onPick:(id:string)=>void;
}){
  const x=(col:number)=>40+(col-1)*17;
  const y=(row:number)=>62+15*row;
  const xy=(h:Point):[number,number]=>[x(h.col),y(h.kind==='rail'?railY(h.rail,rails):h.kind==='socket'?h.y:rowY(h.row))];
  const cols=Array.from({length:p.board.columns},(_,i)=>i+1);
  const visible=new Set(steps.slice(0,at+1).flatMap(v=>v.item?.id??[]));
  const all=at===steps.length-1||steps[at]?.group==='Check';
  const step=all?null:steps[at];
  const targets=active?p.jumpers.filter(j=>j.id===active).flatMap(j=>[j.from,j.to]):step?.targets??[];
  const lampNet=Object.fromEntries(e.lamps.map((pair,i)=>['D'+(i+1),pair[1]]));
  const physicalSwitch=Object.fromEntries(e.inputs.map((n,i)=>['SW'+(i+1),n]));
  const netColor=(n:string)=>p.supplies.some(s=>s.net===n&&s.volts===0)?'#253d3c':p.supplies.some(s=>s.net===n&&s.volts>0)?'#af4845':palette[[...n].reduce((a,c)=>a+c.charCodeAt(0),0)%palette.length];
  const extent=x(p.board.columns)+34;
  const edges=railColumns(p.board);
  return <div className="lab-map-scroll" tabIndex={0} aria-label="Yatay kaydırılabilir breadboard planı">
  <svg className="lab-map" viewBox={'0 0 '+extent+' 300'} role="img" aria-label={'Deney '+e.id+' üstten breadboard planı'}>
    <rect x="12" y="4" width={extent-24} height="286" rx="11" fill="#fdfdf5" stroke="#c1d3c8"/>
    <rect x="13" y="141" width={extent-26} height="20" fill="#e2e8df"/>
    {RAILS.map(rail=>{
      const red=rail.endsWith('+'), c=red?'#a73c3d':'#365ca0', ry=y(railY(rail,rails));
      const mid=x(railMiddle(p.board));
      return <g key={rail}>
        <text x="29" y={ry+3} textAnchor="middle" fill={c} fontSize="12">{rail.slice(-1)}</text>
        <path d={p.board.splitRails?'M40 '+ry+' H'+(mid-6)+' M'+(mid+6)+' '+ry+' H'+(extent-35):'M40 '+ry+' H'+(extent-35)} stroke={c} strokeWidth="1.2" transform={'translate(0 '+(ry<62?-5:5)+')'}/>
        {edges.map(col=><rect key={col} x={x(col)-2} y={ry-2} width="4" height="4" rx=".65" fill="#a6b6af"/>)}
      </g>;
    })}
    {ALL_ROWS.map(row=><g key={row}>
      <text x="28" y={y(rowY(row))+3} textAnchor="middle" fontSize="10" fill="#516760">{printedRow(row,letters)}</text>
      <text x={extent-22} y={y(rowY(row))+3} textAnchor="middle" fontSize="10" fill="#516760">{printedRow(row,letters)}</text>
      {cols.map(col=><rect key={col} x={x(col)-2} y={y(rowY(row))-2} width="4" height="4" rx=".65" fill="#a5b7af"/>)}
    </g>)}
    {cols.filter(n=>n===1||n%5===0||n===p.board.columns).map(n=><g key={n} fill="#486057" fontSize="9" textAnchor="middle"><text x={x(n)} y="54">{n}</text><text x={x(n)} y="243">{n}</text></g>)}
    {p.jumpers.map(j=>{
      const [a,b]=[xy(j.from),xy(j.to)], hot=j.id===active||j.id===step?.item?.id;
      const d='M '+a.join(' ')+' Q '+((a[0]+b[0])/2+((j.id.charCodeAt(j.id.length-1)%7)-3)*3)+' '+((a[1]+b[1])/2-4)+' '+b.join(' ');
      return <g key={j.id} data-jumper={j.id} onClick={()=>onPick(j.id)} style={{cursor:'pointer'}} opacity={hot?1:active?0.27:(all||visible.has(j.id)?0.93:0.22)}>
        <title>{pretty(j.net)}: {nameOf(j.from,letters)} → {nameOf(j.to,letters)}</title>
        <path d={d} stroke="transparent" strokeWidth="10" fill="none"/>
        {hot&&<path d={d} stroke="#b5e8a1" strokeWidth="7" fill="none"/>}
        <path d={d} stroke={netColor(j.net)} strokeWidth={hot?3:1.85} strokeLinecap="round" fill="none"/>
      </g>;
    })}
    {p.ics.map(u=>{
      const pp=u.pins.map(k=>xy(k.hole)), x1=Math.min(...pp.map(v=>v[0])),x2=Math.max(...pp.map(v=>v[0])), y1=Math.min(...pp.map(v=>v[1])),y2=Math.max(...pp.map(v=>v[1]));
      const isDIP=u.package.type==='DIP';
      const width=x2-x1+14, cy=(y1+y2)/2;
      const label=physicalSwitch[u.ref]??u.part.replace(/^SN|^CD|LS|AN$|N$|BE$/g,'');
      return <g key={u.ref} opacity={all||visible.has(u.ref)||step?.item?.id===u.ref?1:0.30}>
        <title>{u.ref} · {u.part}</title>
        {pp.map(([a,b],i)=><rect key={i} x={a-1.5} y={b-3} width="3" height="6" fill="#7a8987"/>)}
        <rect x={x1-7} y={isDIP?y1+3:cy-5} width={width} height={isDIP?y2-y1-6:10} rx="4" fill="#23312e"/>
        {isDIP&&<circle cx={x1-7} cy={cy} r="5" fill="#e2e8df"/>}
        {isDIP&&u.pins.map((pin,i)=><text key={pin.number} x={pp[i][0]} y={pp[i][1]+(pp[i][1]<cy?10:-4)} fill="#f8fbf2" fontSize="7" textAnchor="middle">{pin.number}</text>)}
        <text x={(x1+x2)/2} y={cy+(isDIP?3:-8)} textAnchor="middle" fill={isDIP?'#f6faf6':'#245145'} fontSize={isDIP?10:11} fontWeight="720">{isDIP?u.ref+' · '+label:pretty(label)}</text>
      </g>;
    })}
    {p.parts.map(c=>{
      const a=xy(c.legs[0].hole), b=xy(c.legs[1].hole), mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const signal=lampNet[c.ref], on=signal&&signals[signal]===1, dir=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
      return <g key={c.ref} opacity={all||visible.has(c.ref)||step?.item?.id===c.ref?1:0.24}>
        <title>{c.ref}{signal?' · '+pretty(signal):''}</title>
        <path d={'M'+a.join(' ')+' L'+b.join(' ')} stroke="#61716a" strokeWidth="1.7"/>
        {c.kind==='led'?<circle cx={mid[0]} cy={mid[1]} r="5.5" fill={on?'#44bf77':'#d9e4d5'} stroke="#34745c"/>:
        <g transform={'translate('+mid.join(' ')+') rotate('+dir+')'}>
          <rect x="-7.5" y="-3.5" width="15" height="7" rx="2" fill={c.kind==='capacitor'?'#d1a35a':'#e8c898'} stroke="#ad8e58" strokeWidth=".7"/>
          {c.kind==='resistor'&&['#d67a3c','#f6efdd','#765641'].map((color,i)=><path key={i} d={'M '+(-4+i*4)+' -3 v 6'} stroke={color} strokeWidth="1.5"/>)}
        </g>}
        <text x={mid[0]} y={mid[1]-7} textAnchor="middle" fontSize="8.5" fill="#2e4e42" stroke="#fdfdf5" strokeWidth="2.4" paintOrder="stroke" fontWeight="700">{signal?pretty(signal):c.ref}</text>
      </g>;
    })}
    {targets.map(t=>{const [a,b]=xy(t);return <g key={pointKey(t)}><circle cx={a} cy={b} r="6.8" stroke="#117f52" strokeWidth="1.6" fill="#b4efae99"/><text x={a} y={b-8} textAnchor="middle" fontSize="9" fill="#14543e" stroke="#fdfdf5" strokeWidth="3" paintOrder="stroke" fontWeight="750">{nameOf(t,letters)}</text></g>;})}
   </svg></div>;
}

function ExperimentPage({e}:{e:Experiment}){
 const model=useMemo(()=>{
   try {return {data:prepare(makeCircuit(e,catalog))};}
   catch(e){return {error:e instanceof Error?e.message:String(e)};}
 },[e]);
 if(!model.data)return <div className="lab-shell"><Header e={e}/><main className="lab-main"><h1>{e.title}</h1><p role="alert">Yerleşim doğrulanmadı: {model.error}</p></main><Footer/></div>;
 return <Workbench key={e.id} e={e} data={model.data}/>;
}

const stepNames: Record<BuildStep['group'],string> = {Kit:'Malzemeler',Power:'Besleme',Chips:'Entegreler',Wires:'Kablolar',Parts:'Parçalar',Jumpers:'Köprüler',Check:'Kontrol'};
function Workbench({e,data}:{e:Experiment;data:ReturnType<typeof prepare>}){
 const [show,setShow]=useState<'map'|'3d'>('map');
 const [view,setView]=useState<ViewMode>('tilted');
 const [step,setStep]=useState<number|null>(null);
 const [letters,setLetters]=useState<Lettering>('a-top');
 const [bottom,setBottom]=useState<RailOrder['bottom']>(BASE_RAILS.bottom);
 const [selected,setSelected]=useState<string|null>(null);
 const [state,setState]=useState<{inputs:Signals; memory:Memory}>(()=>({inputs:Object.fromEntries(e.inputs.map(n=>[n,n==='In'?1:0])),memory:blankMemory}));
 const signals=simulate(e,state.inputs,state.memory);
 const edit=(inputs:Signals)=>setState((old)=>{const now=simulate(e,old.inputs,old.memory);return {inputs,memory:{Q:now.Q??null,Qn:now.Qn??null}};});
 const rails=useMemo(()=>({...BASE_RAILS,bottom}),[bottom]);
 const steps=useMemo(()=>buildSteps(data.circuit,catalog,data.placement,rails,letters),[data,rails,letters]);
 const finished=Object.fromEntries(e.lamps.flatMap(([,label],i)=>signals[label]===1?[['D'+(i+1),{kind:'on'} as LedBehaviour]]:[]));
 const sceneSteps=useMemo(()=>steps.map((s,i)=>i!==steps.length-1?s:{...s,finish:{leds:finished,see:[],look:[]}}),[steps,JSON.stringify(finished)]);
 const at=step??steps.length-1;
 const highlight=step!==null?steps[at]:null;
 const picked=data.placement.jumpers.find(w=>w.id===selected);
 const pick=(id:string)=>{setStep(null);setSelected(id===selected?null:id);};
 const begin=()=>{setSelected(null);setStep(0);};
 const pip=(v:Bit, n:string)=> <b className={'lab-bit bit-'+level(v)} title={v===null?'Belirsiz':undefined} aria-label={pretty(n)+': '+(v===null?'belirsiz':v)}>{level(v)}</b>;
 const print=()=>{setShow('map');setStep(null);setSelected(null);setTimeout(()=>window.print(),80);};
 const truth=e.memory?[]:Array.from({length:2**e.inputs.length},(_,m)=>Object.fromEntries(e.inputs.map((k,i)=>[k,((m>>(e.inputs.length-1-i))&1) as Bit])));
 const kit=steps[0]?.kit??[];
 const pointLabels=(w:Placement['jumpers'][number])=>nameOf(w.from,letters)+' → '+nameOf(w.to,letters);
 const selectedInputPorts=e.inputs.map((n,i)=>{
    const sw=data.placement.ics.find(u=>u.ref==='SW'+(i+1));const pick=(p:number)=>sw?.pins.find(k=>k.number===p)?.hole;
    return {n, at:[pick(2),pick(3),pick(1)].map(p=>p?nameOf(p,letters):'—')};
 });
 return <div className="lab-shell">
  <Header e={e}/>
  <main className="lab-main lab-work">
   <div className="lab-crumb"><a href="/">Deneyler</a><span aria-hidden="true">/</span>Deney {e.id}</div>
   <header className="lab-title"><div><p className="lab-kicker">DENEY {String(e.id).padStart(2,'0')} · FÖY S. {e.page}</p><h1>{e.title}</h1><p>{e.intro}</p></div><a className="lab-next" href={e.id<13?slug(e.id+1):'/'}>{e.id<13?'Sonraki deney':'Tüm deneyler'} {gfx.arrow}</a></header>
   {e.notes.length>0&&<aside className="lab-note"><b>Föy notu</b>{e.notes.map(n=><p key={n}>{n}</p>)}</aside>}
   <section className="lab-bench" aria-label="Çalışma masası">
    <div className="lab-bar">
     <div className="lab-view-buttons" role="group" aria-label="Görünüm">
      <button type="button" onClick={()=>setShow('map')} aria-pressed={show==='map'}>Üstten plan</button>
      <button type="button" onClick={()=>setShow('3d')} aria-pressed={show==='3d'}>3D görünüm</button>
     </div>
     <div className="lab-view-aux">
      {show==='3d'&&has3D&&<label>Kamera <select value={view} onChange={v=>setView(v.target.value as ViewMode)}><option value="tilted">Açılı</option><option value="top">Üstten</option><option value="free">Serbest</option></select></label>}
      <label>Satırlar <select value={letters} onChange={v=>setLetters(v.target.value as Lettering)}><option value="a-top">a üstte</option><option value="j-top">j üstte</option></select></label>
      <label>Alt ray <select value={bottom} onChange={v=>setBottom(v.target.value as RailOrder['bottom'])}><option value="blue-red">Mavi, kırmızı</option><option value="red-blue">Kırmızı, mavi</option></select></label>
      <button type="button" onClick={print}>Yazdır</button>
     </div>
    </div>
    <div className="lab-board-content">
     {show==='map'?<LabMap p={data.placement} steps={steps} at={at} active={selected} signals={signals} e={e} rails={rails} letters={letters} onPick={pick}/>:
      <div className="lab-3d scene-panel" data-available={has3D?'yes':'no'}>
       <SceneView placement={data.placement} steps={sceneSteps} index={at} view={view} rails={rails} lettering={letters}/>
       {!has3D&&<button className="lab-3d-fallback" onClick={()=>setShow('map')}>Doğrulanmış üstten planı aç</button>}
      </div>}
    </div>
    <div className="lab-board-foot"><span><i className="supply-red"/> +5 V</span><span><i className="supply-black"/> GND</span><span>Ray konumu sütun numarasıyla gösterilir.</span>{picked&&<strong aria-live="polite">{pretty(picked.net)}: {pointLabels(picked)}</strong>}</div>
   </section>

   <section className="lab-guide" aria-label="Adım adım kurulum">
    <div><p className="lab-kicker">{highlight?stepNames[highlight.group]+' · '+(at+1)+' / '+steps.length:'KURULUM REHBERİ'}</p>
    <h2>{highlight?highlight.title:'Bir seferde bir bağlantı'}</h2><p>{highlight?.detail??'Akım vermeden önce her adımın deliklerini kontrol et.'}</p>
    {highlight?.at.length?<p className="lab-targets">{highlight.at.join(' · ')}</p>:null}
    {highlight?.notes.map(n=><p key={n}>{n}</p>)}{highlight?.checklist&&<ul>{highlight.checklist.map(n=><li key={n}>{n}</li>)}</ul>}
    </div>
    <div className="lab-guide-actions">
     {step===null?<button className="lab-cta" type="button" onClick={begin}>Kuruluma başla {gfx.arrow}</button>:<>
       <button type="button" onClick={()=>setStep(Math.max(0,at-1))} disabled={at===0}>Geri</button>
       <button className="lab-cta" type="button" onClick={()=>setStep(at<steps.length-1?at+1:null)}>{at<steps.length-1?'İleri':'Tamam'}</button>
       <button type="button" onClick={()=>setStep(null)}>Tüm devre</button>
     </>}
    </div>
   </section>

   <div className="lab-columns">
    <section className="lab-box">
     <p className="lab-kicker">İDEAL DİJİTAL TEST</p><h2>Girişleri değiştir</h2>
     <p>Bir giriş için 0, 1 veya bağlı değil seç. ? değeri belirsizdir. Model akım ve gerilim ölçmez.</p>
     <div className="lab-picks">{e.inputs.map(n=><label key={n}>{pretty(n)}<select aria-label={pretty(n)+' girişi'} value={state.inputs[n]??'x'} onChange={event=>edit({...state.inputs,[n]:event.target.value==='x'?null:Number(event.target.value) as Bit})}><option value="0">0 · GND</option><option value="1">1 · +5 V</option><option value="x">Bağlı değil</option></select></label>)}</div>
     <div className="lab-outputs" aria-live="polite">{e.outputs.map(n=><span key={n}>{pretty(n)} {pip(signals[n],n)}</span>)}
       {e.memory&&<button type="button" onClick={()=>setState({inputs:Object.fromEntries(e.inputs.map(n=>[n,0])),memory:blankMemory})}>Durumu sıfırla</button>}
     </div>
     {truth.length>0&&<details className="lab-details" open={truth.length<=8}><summary>Doğruluk tablosu · {truth.length} satır</summary><div className="lab-table-scroll">
     <table><thead><tr>{[...e.inputs,...e.outputs].map(n=><th key={n}>{pretty(n)}</th>)}<th></th></tr></thead><tbody>{truth.map((r,i)=>{
       const out=simulate(e,r);const match=e.inputs.every(n=>r[n]===state.inputs[n]);
       return <tr key={i} data-current={match}>{[...e.inputs,...e.outputs].map(k=><td key={k}>{level(out[k])}</td>)}<td><button onClick={()=>edit(r)} type="button" aria-label={'Satır '+(i+1)+' girişlerini ayarla'}>Dene</button></td></tr>;
     })}</tbody></table></div></details>}
     {e.memory&&<p className="lab-subnote">Bu devre durum saklar. Önce bir giriş kombinasyonuyla durumu kur, sonra tutma durumuna geç. Deney {e.id} için yukarıdaki föy notunu kontrol et.</p>}
    </section>
    <section className="lab-box">
      <p className="lab-kicker">TEZGAHTA</p><h2>Parçalar ve uçlar</h2>
      <div className="lab-kit">{kit.map((k,i)=><span key={i}>{k.count} × {k.label}</span>)}</div>
      <p className="lab-subnote">100 nF besleme kondansatörleri ve kullanılmayan girişlerin GND bağlantıları güvenilir kurulum için eklenmiştir; föyün işlevini değiştirmez.</p>
      <details className="lab-details"><summary>Anahtar olmadan giriş kablosu</summary>
       <p>Anahtarı takmadan COM deliğine tek test kablosu bağla. Diğer ucu aşağıdaki 0 veya 1 deliğine tak, ikisine birden değil. Bu iki delik besleme bağlantıları yapıldıktan sonra kullanılabilir.</p>
       <table><thead><tr><th>Giriş</th><th>COM</th><th>0</th><th>1</th></tr></thead><tbody>{selectedInputPorts.map(r=><tr key={r.n}><th>{pretty(r.n)}</th>{r.at.map((a,i)=><td key={i}><code>{a}</code></td>)}</tr>)}</tbody></table>
      </details>
      <aside className="lab-hardware"><strong>Besleme öncesi</strong><p>Yalnızca regüle 5 V kullan. Boştaki giriş 0 değildir. Föydeki 390 Ω çıkış LED’leri özellikle TTL/LS veya CD4001’in 5 V sürüş kapasitesini aşabilir. İlk testte çıkış LED dallarını takma; lojik prob veya uygun LED sürücüsü kullan. PDF’deki dallar plan üzerinde referans olarak korunur.</p></aside>
    </section>
   </div>
   <section className="lab-box lab-wirelist"><p className="lab-kicker">TAM BAĞLANTI LİSTESİ</p><h2>Kablolar</h2>
    <div className="lab-table-scroll"><table><thead><tr><th>Bağlantı</th><th>Delikler</th><th></th></tr></thead>
    <tbody>{data.placement.jumpers.map(w=><tr key={w.id} data-current={selected===w.id}><td>{pretty(w.net)}</td><td><code>{pointLabels(w)}</code></td><td><button aria-pressed={selected===w.id} onClick={()=>{setShow('map');pick(w.id);requestAnimationFrame(()=>document.querySelector('.lab-bench')?.scrollIntoView({block:'start'}));}} type="button">Planda göster</button></td></tr>)}</tbody></table></div>
   </section>
  </main><Footer/>
 </div>;
}

export function LabApp(){
 const route=location.pathname;
 const id=idx(route);
 const e=experiments.find(n=>n.id===id);
 useEffect(()=>{document.title=e?'Deney '+e.id+' · '+e.title+' | Mantık Lab':'Mantık Lab · 8–13. deneyler';document.documentElement.lang='tr';},[e]);
 if(e)return <ExperimentPage e={e}/>;
 if(route!=='/')return <div className="lab-shell"><Header/><main className="lab-main"><h1>Deney bulunamadı</h1><p>Bu sitede yalnızca 8–13. deneyler bulunur.</p><a href="/">Deneylere dön</a></main><Footer/></div>;
 return <Home/>;
}
