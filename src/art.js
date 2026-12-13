/* ============================================================
   ILLUSTRATIONS : paysage généré + silhouette propre à chaque carte
   ============================================================ */
function rng(seed){ let a = seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function ridge(r,y,amp,step,mode,phase){
  let d = `M0 130 L0 ${y}`;
  if(mode==='jag'){ let x=0; while(x<200){ x+=step*(0.7+r()*0.6); d+=` L${Math.min(x,200).toFixed(1)} ${(y-r()*amp).toFixed(1)}`; } }
  else if(mode==='wave'){ for(let x=0;x<=200;x+=4){ d+=` L${x} ${(y-amp*0.5+Math.sin(x/step+phase)*amp*0.5).toFixed(1)}`; } }
  else { for(let i=0;i<200;i+=step){ d+=` Q${(i+step/2).toFixed(1)} ${(y-r()*amp*1.6).toFixed(1)} ${(i+step).toFixed(1)} ${(y-r()*amp*.6).toFixed(1)}`; } }
  return d+' L200 130 Z';
}

const MF = {
  bug:(v,F,D)=>`<circle r="19" fill="${F}" opacity=".14"/><ellipse cx="-9" cy="-1" rx="9" ry="5" transform="rotate(-30 -9 -1)" fill="${F}" opacity=".7"/><ellipse cx="9" cy="-1" rx="9" ry="5" transform="rotate(30 9 -1)" fill="${F}" opacity=".7"/><ellipse cy="3" rx="5" ry="10" fill="${F}"/><circle cy="-9" r="4.4" fill="${F}"/><path d="M-1 -12 L-6 -20 M1 -12 L6 -20" stroke="${F}" stroke-width="1.3" fill="none"/><path d="M-3 4 H3 M-3 9 H3" stroke="${D}" stroke-width="1.3"/>${v==='holy'?`<ellipse cy="-17" rx="6" ry="1.7" fill="none" stroke="${F}" stroke-width="1.3"/>`:''}`,
  quad:(v,F,D)=>{
    const o = {fox:{e:'p',t:'big'},cat:{e:'p',t:'up'},hog:{e:'r',sp:1,t:'none'},deer:{e:'p',h:'ant',t:'sm',neck:1},dog:{e:'f',t:'up'},boar:{e:'r',tusk:1,t:'sm',big:1},bear:{e:'r',t:'sm',big:1},wolf:{e:'p',t:'big',big:1},bull:{e:'r',h:'bull',t:'sm',big:1},rabbit:{e:'long',t:'pom',small:1},unicorn:{e:'p',h:'uni',t:'big',neck:1}}[v]||{e:'p',t:'sm'};
    const hx = -14, hy = o.neck ? -9 : -3;
    let s = `<g transform="translate(0 ${o.neck?0:1}) scale(${o.big?1.1:o.small?.92:1})">`;
    s += `<path d="M-10 8 V21 M-4 9 V21 M7 9 V21 M13 8 V21" stroke="${F}" stroke-width="3.4" stroke-linecap="round"/>`;
    if(o.neck) s += `<path d="M-15 -8 L-6 -2 L-4 10 L-14 4Z" fill="${F}"/>`;
    s += `<ellipse cx="2" cy="6" rx="${o.big?18:15}" ry="${o.big?10:8}" fill="${F}"/>`;
    if(o.t==='big') s += `<path d="M16 5 Q32 4 29 -12 Q22 -3 14 -1Z" fill="${F}"/>`;
    else if(o.t==='up') s += `<path d="M16 4 Q27 2 24 -13" stroke="${F}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
    else if(o.t==='pom') s += `<circle cx="19" cy="5" r="4" fill="${F}"/>`;
    else if(o.t==='sm') s += `<circle cx="19" cy="4" r="3" fill="${F}"/>`;
    if(o.sp) for(let i=0;i<6;i++){ s += `<path d="M${-8+i*4.4} 0 L${-6+i*4.4} -7 L${-3+i*4.4} 0Z" fill="${F}"/>`; }
    s += `<circle cx="${hx}" cy="${hy}" r="${o.big?8:7}" fill="${F}"/><ellipse cx="${hx-6}" cy="${hy+2}" rx="5.5" ry="3.6" fill="${F}"/>`;
    if(o.e==='p') s += `<path d="M${hx-4} ${hy-5} L${hx-2} ${hy-15} L${hx+2} ${hy-6}Z M${hx+2} ${hy-5} L${hx+6} ${hy-14} L${hx+8} ${hy-4}Z" fill="${F}"/>`;
    else if(o.e==='r') s += `<circle cx="${hx-3}" cy="${hy-7}" r="3.2" fill="${F}"/><circle cx="${hx+5}" cy="${hy-6}" r="3.2" fill="${F}"/>`;
    else if(o.e==='f') s += `<ellipse cx="${hx+4}" cy="${hy+1}" rx="3" ry="6" transform="rotate(14 ${hx+4} ${hy+1})" fill="${F}" stroke="${D}" stroke-width=".8"/>`;
    else if(o.e==='long') s += `<ellipse cx="${hx-1}" cy="${hy-14}" rx="2.6" ry="9" transform="rotate(-10 ${hx-1} ${hy-14})" fill="${F}"/><ellipse cx="${hx+5}" cy="${hy-13}" rx="2.6" ry="9" transform="rotate(12 ${hx+5} ${hy-13})" fill="${F}"/>`;
    if(o.h==='ant') s += `<path d="M${hx} ${hy-6} L${hx-4} ${hy-20} M${hx-4} ${hy-14} L${hx-9} ${hy-16} M${hx+4} ${hy-6} L${hx+9} ${hy-20} M${hx+7} ${hy-14} L${hx+12} ${hy-15}" stroke="${F}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    if(o.h==='bull') s += `<path d="M${hx-5} ${hy-5} Q${hx-12} ${hy-9} ${hx-9} ${hy-16} M${hx+6} ${hy-5} Q${hx+13} ${hy-9} ${hx+10} ${hy-16}" stroke="${F}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    if(o.h==='uni') s += `<path d="M${hx-1} ${hy-6} L${hx-3} ${hy-22} L${hx+3} ${hy-6}Z" fill="${F}"/>`;
    if(o.tusk) s += `<path d="M${hx-10} ${hy+3} L${hx-13} ${hy-3} M${hx-6} ${hy+4} L${hx-7} ${hy-3}" stroke="${F}" stroke-width="1.8" stroke-linecap="round"/>`;
    s += `<circle cx="${hx-3}" cy="${hy-1}" r="1.3" fill="${D}"/></g>`;
    return s;
  },
  brazier:(v,F,D)=>`<path d="M-14 -2 H14 L9 10 H-9Z" fill="${F}"/><path d="M-3 10 L-6 22 M3 10 L6 22 M0 10 V22 M-9 22 H9" stroke="${F}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M0 -22 Q9 -12 6 -6 Q10 -8 11 -2 H-11 Q-12 -9 -5 -12 Q-2 -17 0 -22Z" fill="${F}"/><path d="M0 -12 Q4 -7 2 -3 H-3 Q-4 -7 0 -12Z" fill="${D}" opacity=".6"/>`,
  human:(v,F,D)=>{
    const T = {smith:'hammer',bard:'hat lute',flamecrown:'crown flame',gob:'gob sword',hat:'hat staff',captain:'hat sword',druid:'hood staff',queen:'crown flare',mother:'leaf flare',ranger:'hood staff',cloak:'hood',veil:'hood veil',scythe:'hood scythe',king:'crown blank',sword:'sword',shield:'shield sword',wings:'wings halo',wings6:'wings wings2 halo',staff:'staff'}[v]||'';
    const t = T.split(' '), h = x=>t.includes(x); let s = '';
    if(h('wings')) s += `<path d="M-5 0 L-27 -17 L-23 3 L-27 14 L-7 10Z M5 0 L27 -17 L23 3 L27 14 L7 10Z" fill="${F}" opacity=".72"/>`;
    if(h('wings2')) s += `<path d="M-5 -5 L-23 -25 L-17 -5Z M5 -5 L23 -25 L17 -5Z" fill="${F}" opacity=".5"/>`;
    s += h('flare') ? `<path d="M-17 22 L-7 -2 Q0 -6 7 -2 L17 22Z" fill="${F}"/>` : `<path d="M-11 22 L-7 -2 Q0 -6 7 -2 L11 22Z" fill="${F}"/>`;
    if(h('gob')) s += `<path d="M-6 -11 L-16 -16 L-7 -6Z M6 -11 L16 -16 L7 -6Z" fill="${F}"/>`;
    if(h('hood')){
      s += `<path d="M-8 -1 Q-7 -21 0 -23 Q7 -21 8 -1Z" fill="${F}"/><ellipse cy="-10" rx="3.9" ry="5.2" fill="${D}"/>`;
      s += `<circle cx="-1.6" cy="-10.5" r=".9" fill="${F}"/><circle cx="1.6" cy="-10.5" r=".9" fill="${F}"/>`;
      if(h('veil')) s += `<path d="M-9 -3 Q0 4 9 -3 L11 6 Q0 12 -11 6Z" fill="${F}" opacity=".5"/>`;
    } else {
      s += `<circle cy="-10" r="6.3" fill="${F}"/>`;
      if(!h('blank')) s += `<circle cx="-2.2" cy="-10.5" r="1" fill="${D}"/><circle cx="2.2" cy="-10.5" r="1" fill="${D}"/>`;
    }
    if(h('crown')) s += `<path d="M-6.5 -14 L-7 -21 L-3.3 -17.5 L0 -23 L3.3 -17.5 L7 -21 L6.5 -14Z" fill="${F}" stroke="${D}" stroke-width=".7"/>`;
    if(h('flame')) s += `<path d="M-3 -23 Q0 -30 3 -23 Q5 -27 6 -21 H-6 Q-5 -27 -3 -23Z" fill="${F}"/>`;
    if(h('leaf')) for(let i=0;i<5;i++){ const a=(-150+i*30)*Math.PI/180; s += `<ellipse cx="${(Math.cos(a)*8).toFixed(1)}" cy="${(-10+Math.sin(a)*8).toFixed(1)}" rx="2.6" ry="1.4" transform="rotate(${-150+i*30+90} ${(Math.cos(a)*8).toFixed(1)} ${(-10+Math.sin(a)*8).toFixed(1)})" fill="${F}"/>`; }
    if(h('hat')) s += `<path d="M-11 -13 H11 L5 -22 H-5Z" fill="${F}" stroke="${D}" stroke-width=".7"/>`;
    if(h('halo')) s += `<ellipse cy="-22" rx="8" ry="2.4" fill="none" stroke="${F}" stroke-width="1.6"/>`;
    if(h('staff')) s += `<path d="M16 -20 V22" stroke="${F}" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="-21" r="3" fill="${F}"/><path d="M8 4 L16 0" stroke="${F}" stroke-width="2.2"/>`;
    if(h('hammer')) s += `<path d="M17 -6 V22" stroke="${F}" stroke-width="2.4" stroke-linecap="round"/><rect x="10" y="-14" width="14" height="9" rx="1.5" fill="${F}"/><path d="M8 4 L17 0" stroke="${F}" stroke-width="2.2"/>`;
    if(h('sword')) s += `<path d="M17 -20 V10 M12 8 H22" stroke="${F}" stroke-width="2.3" stroke-linecap="round"/><path d="M17 -23 L15.2 -18 H18.8Z" fill="${F}"/><path d="M8 4 L16 2" stroke="${F}" stroke-width="2.2"/>`;
    if(h('shield')) s += `<path d="M-23 -2 H-9 V8 Q-9 17 -16 20 Q-23 17 -23 8Z" fill="${F}" stroke="${D}" stroke-width="1.2"/><path d="M-16 1 V16 M-21 8 H-11" stroke="${D}" stroke-width="1.2"/>`;
    if(h('lute')) s += `<ellipse cx="-15" cy="9" rx="6" ry="8" transform="rotate(25 -15 9)" fill="${F}" stroke="${D}" stroke-width=".8"/><path d="M-12 3 L-6 -9" stroke="${F}" stroke-width="2"/><circle cx="-15" cy="9" r="1.7" fill="${D}"/>`;
    if(h('scythe')) s += `<path d="M17 -22 V22" stroke="${F}" stroke-width="2" stroke-linecap="round"/><path d="M17 -22 Q-2 -26 -5 -8 Q6 -19 17 -16Z" fill="${F}"/><path d="M8 5 L17 0" stroke="${F}" stroke-width="2.2"/>`;
    return s;
  },
  sparks:(v,F,D)=>{ const r=rng(7), star=(x,y,k)=>`<path d="M${x} ${y-k} Q${x} ${y} ${x+k} ${y} Q${x} ${y} ${x} ${y+k} Q${x} ${y} ${x-k} ${y} Q${x} ${y} ${x} ${y-k}Z" fill="${F}"/>`; return star(0,0,13)+star(-14,-12,6)+star(14,-9,7)+star(10,14,5)+star(-13,12,6)+`<circle cx="5" cy="-16" r="1.6" fill="${F}"/><circle cx="-6" cy="19" r="1.4" fill="${F}"/>`; },
  lizard:(v,F,D)=>`<path d="M-26 14 Q-14 20 -6 12 Q2 4 12 10 Q18 13 22 8 L26 12 L21 16 Q12 20 6 15 Q-4 9 -9 18 Q-20 26 -26 14Z" fill="${F}"/><ellipse cx="2" cy="4" rx="13" ry="7" fill="${F}"/><path d="M-6 8 V18 M2 9 V19 M10 8 V18" stroke="${F}" stroke-width="3" stroke-linecap="round"/><path d="M12 2 Q20 -2 22 -9 L28 -6 Q26 2 18 6Z" fill="${F}"/><circle cx="24" cy="-7" r="1.2" fill="${D}"/><path d="M-6 -3 L-4 -8 L-1 -3 L2 -8 L5 -3" fill="none" stroke="${F}" stroke-width="1.6"/>`,
  flame:(v,F,D)=>`<path d="M0 -24 Q14 -10 11 2 Q16 -2 15 8 Q13 22 0 22 Q-13 22 -15 8 Q-16 -2 -10 -4 Q-10 -10 0 -24Z" fill="${F}"/><path d="M0 -4 Q8 4 6 12 Q4 19 0 19 Q-5 19 -6 12 Q-7 5 0 -4Z" fill="${D}" opacity=".55"/>`,
  dragon:(v,F,D)=>`<path d="M-2 0 L-17 -24 L-8 -17 L-4 -28 L2 -15 L12 -24 L10 -4Z" fill="${F}" opacity=".85"/><path d="M-26 17 Q-18 8 -8 12 Q2 14 8 8 Q12 2 10 -8 L15 -12 Q17 -19 24 -20 L28 -16 L22 -13 Q22 -6 18 4 Q10 18 -4 20 Q-16 22 -26 17Z" fill="${F}"/><path d="M-6 17 V23 M6 15 V23" stroke="${F}" stroke-width="3.2" stroke-linecap="round"/><path d="M16 -18 L14 -26 M20 -19 L22 -26" stroke="${F}" stroke-width="2" stroke-linecap="round"/><circle cx="22" cy="-16.5" r="1.2" fill="${D}"/>`,
  bird:(v,F,D)=>{
    const sc = v==='small'?.72:v==='griffon'?1.12:1;
    let s = `<g transform="scale(${sc})">`;
    if(v==='phoenix') s += `<path d="M-10 6 Q-22 14 -28 26 Q-18 20 -14 24 Q-8 16 -4 12Z M-8 4 Q-26 6 -30 -4 Q-20 -2 -14 -4Z" fill="${F}" opacity=".8"/>`;
    s += `<path d="M-14 6 L-27 10 L-24 14 L-12 12Z" fill="${F}"/>`;
    s += `<path d="M-14 5 Q-6 -7 8 -4 Q15 0 11 9 Q-1 15 -14 5Z" fill="${F}"/>`;
    s += `<path d="M-3 -1 Q-12 -24 -27 -21 Q-20 -10 -8 5Z" fill="${F}" opacity=".9"/>`;
    if(v==='griffon') s += `<path d="M1 -2 Q10 -26 27 -22 Q20 -10 8 5Z" fill="${F}" opacity=".7"/>`;
    s += `<circle cx="11" cy="-8" r="5.2" fill="${F}"/><path d="M15 -9 L23 -6 L15 -4.5Z" fill="${F}"/><circle cx="12.5" cy="-9" r="1.1" fill="${D}"/>`;
    if(v==='crow') s += `<path d="M8 -12 L5 -17 M10 -13 L9 -19" stroke="${F}" stroke-width="1.4"/>`;
    if(v==='griffon') s += `<path d="M7 -12 L4 -19 L10 -13Z" fill="${F}"/>`;
    s += `<path d="M-2 11 V16 M3 11 V16" stroke="${F}" stroke-width="1.6"/></g>`;
    return s;
  },
  bolt:(v,F,D)=>`<path d="M4 -24 L-12 3 H-2 L-6 24 L14 -5 H3Z" fill="${F}"/>`,
  hammer:(v,F,D)=>`<g transform="rotate(35)"><rect x="-3" y="-8" width="6" height="32" rx="2" fill="${F}"/><rect x="-15" y="-22" width="30" height="16" rx="2.5" fill="${F}"/><path d="M-9 -19 V-9 M0 -19 V-9" stroke="${D}" stroke-width="1.2"/></g>`,
  burst:(v,F,D)=>{ let d=''; for(let i=0;i<16;i++){ const a=i/16*Math.PI*2, r=i%2?11:25; d += `${i?'L':'M'}${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)} `; } return `<path d="${d}Z" fill="${F}"/><circle r="6" fill="${D}" opacity=".5"/>`; },
  crab:(v,F,D)=>`<path d="M-16 6 L-24 14 M-12 9 L-19 19 M16 6 L24 14 M12 9 L19 19" stroke="${F}" stroke-width="2.4" stroke-linecap="round"/><ellipse cy="4" rx="15" ry="10" fill="${F}"/><path d="M-12 -2 Q-24 -8 -20 -17 Q-14 -13 -9 -7Z M12 -2 Q24 -8 20 -17 Q14 -13 9 -7Z" fill="${F}"/><path d="M-6 -6 V-12 M6 -6 V-12" stroke="${F}" stroke-width="1.8"/><circle cx="-6" cy="-13" r="2" fill="${F}"/><circle cx="6" cy="-13" r="2" fill="${F}"/>`,
  kelp:(v,F,D)=>`<path d="M-10 22 Q-18 8 -8 -2 Q0 -12 -9 -23 Q4 -14 -1 -3 Q-8 8 -2 22Z M4 22 Q-4 6 6 -6 Q14 -16 8 -24 Q22 -12 14 0 Q8 10 12 22Z" fill="${F}"/><circle cx="-10" cy="-8" r="1.7" fill="${D}"/><circle cx="12" cy="-6" r="1.7" fill="${D}"/>`,
  net:(v,F,D)=>{ let s=`<path d="M-22 -14 Q0 -22 22 -14 L14 16 Q0 24 -14 16Z" fill="${F}" opacity=".18" stroke="${F}" stroke-width="1.8"/>`; for(let i=-2;i<=2;i++) s+=`<path d="M${i*8} -19 L${i*5} 20" stroke="${F}" stroke-width="1"/>`; for(let j=0;j<4;j++) s+=`<path d="M${-20+j*2} ${-10+j*8} Q0 ${-14+j*8} ${20-j*2} ${-10+j*8}" stroke="${F}" stroke-width="1" fill="none"/>`; return s; },
  mermaid:(v,F,D)=>`<circle cy="-14" r="5.6" fill="${F}"/><path d="M-10 -13 Q-14 0 -7 3 L-4 -8Z M10 -13 Q14 0 7 3 L4 -8Z" fill="${F}" opacity=".8"/><path d="M-5 -8 Q-8 4 -3 12 Q-2 18 -9 22 L0 19 L9 22 Q2 18 3 12 Q8 4 5 -8Z" fill="${F}"/><path d="M-3 12 Q0 16 3 12" stroke="${D}" stroke-width="1"/>`,
  wave:(v,F,D)=>{ const big = v==='big'; let s=''; for(let i=0;i<3;i++){ const y=-10+i*11, a=big?9:6; s += `<path d="M-26 ${y} Q-17 ${y-a} -9 ${y} T9 ${y} T26 ${y}" stroke="${F}" stroke-width="${3.2-i*.4}" fill="none" stroke-linecap="round"/>`; } if(big) s += `<path d="M-24 22 Q-24 -8 -8 -20 Q4 -24 6 -14 Q-4 -12 -2 -2 Q4 8 22 12 L24 22Z" fill="${F}" opacity=".85"/>`; return s; },
  kraken:(v,F,D)=>{ let s=`<path d="M-14 -2 Q-14 -24 0 -24 Q14 -24 14 -2Z" fill="${F}"/>`; for(let i=0;i<5;i++){ const x=-12+i*6; s += `<path d="M${x} -2 Q${x+(i%2?-8:8)} 8 ${x+(i%2?5:-5)} 14 Q${x+(i%2?-4:4)} 20 ${x+(i%2?6:-6)} 22" stroke="${F}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`; } return s+`<circle cx="-5" cy="-11" r="2.3" fill="${D}"/><circle cx="5" cy="-11" r="2.3" fill="${D}"/>`; },
  serpent:(v,F,D)=>`<path d="M-24 18 Q-18 0 -8 10 Q2 20 8 4 Q12 -8 6 -14 Q4 -22 14 -22 Q22 -22 20 -14 Q26 -12 22 -8 L16 -10 Q12 -6 14 4 Q10 26 -4 24 Q-14 22 -18 12 Q-20 22 -24 18Z" fill="${F}"/><circle cx="16" cy="-17" r="1.4" fill="${D}"/>${v==='crest'?`<path d="M8 -22 L10 -29 L13 -23 L16 -30 L18 -23 L22 -27 L21 -20Z" fill="${F}"/>`:''}`,
  rock:(v,F,D)=>`<path d="M-17 22 L-14 4 L-6 -4 L5 -3 L14 5 L18 22Z" fill="${F}"/><path d="M-4 -4 Q-4 -14 -12 -18 Q-2 -20 0 -9 Q2 -20 12 -19 Q4 -14 4 -3Z" fill="${F}"/><path d="M-9 8 L-3 13 M6 10 L9 16" stroke="${D}" stroke-width="1.2"/>`,
  grove:(v,F,D)=>{ const tr=(x,y,k)=>`<path d="M${x} ${y-24*k} L${x-11*k} ${y-8*k} H${x-5*k} L${x-14*k} ${y+4*k} H${x+14*k} L${x+5*k} ${y-8*k} H${x+11*k}Z" fill="${F}"/><rect x="${x-1.7*k}" y="${y+4*k}" width="${3.4*k}" height="${7*k}" fill="${F}"/>`; return tr(-13,8,.8)+tr(14,10,.75)+tr(0,14,1); },
  vines:(v,F,D)=>`<path d="M-18 22 Q-26 6 -14 0 Q-4 -6 -10 -16 Q-8 -24 0 -22 M0 22 Q10 8 -2 -2 Q-12 -12 2 -20 M16 22 Q24 6 12 -2 Q4 -10 14 -18" stroke="${F}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M-14 0 Q-22 -2 -22 -9 Q-14 -7 -14 0Z M-10 -16 Q-17 -22 -13 -28 Q-6 -22 -10 -16Z M12 -2 Q20 -2 20 -10 Q12 -8 12 -2Z M-2 -2 Q-10 -4 -9 -12 Q-1 -9 -2 -2Z" fill="${F}"/>`,
  flower:(v,F,D)=>{ let s=''; for(let i=0;i<6;i++){ s += `<ellipse cy="-11" rx="5.2" ry="10" transform="rotate(${i*60})" fill="${F}"/>`; } return `<path d="M0 6 V22 M0 14 Q8 8 13 12" stroke="${F}" stroke-width="2.2" fill="none"/>`+s.replace(/cy="-11"/g,'cy="-9"')+`<circle cy="0" r="5" fill="${D}"/>`; },
  tree:(v,F,D)=>{ const big=v==='big', k=big?1.08:1; return `<g transform="scale(${k})"><path d="M-6 22 Q-5 8 -8 0 Q-22 -2 -22 -13 Q-20 -24 -8 -22 Q-4 -28 5 -23 Q20 -24 22 -12 Q22 -2 8 0 Q5 8 7 22Z" fill="${F}"/><circle cx="-3" cy="-1" r="1.8" fill="${D}"/><circle cx="4" cy="-1" r="1.8" fill="${D}"/><path d="M-3 6 Q0 8 3 6" stroke="${D}" stroke-width="1.2" fill="none"/>${big?`<path d="M-16 22 Q-8 18 -6 22 M16 22 Q8 18 6 22" stroke="${F}" stroke-width="2.4" fill="none"/>`:''}</g>`; },
  drop:(v,F,D)=>`<path d="M0 -24 Q16 -2 14 8 Q12 20 0 20 Q-12 20 -14 8 Q-16 -2 0 -24Z" fill="${F}"/><path d="M-7 6 Q-7 12 -2 14" stroke="${D}" stroke-width="1.6" fill="none" opacity=".6"/>`,
  ghost:(v,F,D)=>{ const sm=v==='small'?.82:1; return `<g transform="scale(${sm})"><path d="M-14 22 V-6 Q-14 -24 0 -24 Q14 -24 14 -6 V22 L9 17 L4.5 22 L0 17 L-4.5 22 L-9 17Z" fill="${F}"/><ellipse cx="-5" cy="-8" rx="2.6" ry="3.6" fill="${D}"/><ellipse cx="5" cy="-8" rx="2.6" ry="3.6" fill="${D}"/><ellipse cy="1" rx="2" ry="2.8" fill="${D}" opacity=".7"/>${v==='crown'?`<path d="M-8 -22 L-9 -30 L-4 -26 L0 -33 L4 -26 L9 -30 L8 -22Z" fill="${F}"/>`:''}${v==='bell'?`<path d="M17 -4 Q17 -12 24 -12 Q31 -12 31 -4 L33 0 H15Z" fill="${F}"/><circle cx="24" cy="2" r="1.6" fill="${F}"/>`:''}</g>`; },
  lantern:(v,F,D)=>`<path d="M-4 -23 Q0 -28 4 -23 M0 -22 V-18" stroke="${F}" stroke-width="2" fill="none"/><path d="M-9 -18 H9 L12 -12 V10 L8 18 H-8 L-12 10 V-12Z" fill="${F}"/><rect x="-6" y="-11" width="12" height="22" rx="2" fill="${D}" opacity=".6"/><path d="M-10 21 H10" stroke="${F}" stroke-width="3"/>`,
  swirl:(v,F,D)=>{ let d='M0 0'; for(let i=1;i<=60;i++){ const a=i*.28, r=i*.4; d += ` L${(Math.cos(a)*r).toFixed(1)} ${(Math.sin(a)*r).toFixed(1)}`; } return `<path d="${d}" stroke="${F}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="19" cy="-16" r="1.8" fill="${F}"/><circle cx="-17" cy="15" r="1.5" fill="${F}"/>`; },
  wisp:(v,F,D)=>`<circle r="20" fill="${F}" opacity=".12"/><path d="M0 -22 Q12 -8 10 4 Q8 14 0 14 Q-8 14 -10 4 Q-12 -8 0 -22Z" fill="${F}"/><circle cx="-3.5" cy="2" r="1.7" fill="${D}"/><circle cx="3.5" cy="2" r="1.7" fill="${D}"/><path d="M-5 20 Q0 24 5 20" stroke="${F}" stroke-width="1.6" fill="none"/>`,
  eye:(v,F,D)=>`<path d="M-25 0 Q0 -22 25 0 Q0 22 -25 0Z" fill="${F}"/><circle r="9" fill="${D}"/><circle r="4" fill="${F}"/><path d="M0 -26 V-20 M-14 -22 L-11 -17 M14 -22 L11 -17" stroke="${F}" stroke-width="2" stroke-linecap="round"/>`,
  mirror:(v,F,D)=>`<ellipse cy="-4" rx="14" ry="18" fill="${F}"/><ellipse cy="-4" rx="10.5" ry="14.5" fill="${D}" opacity=".6"/><path d="M-2 -18 L3 -4 L-3 2 L2 12" stroke="${F}" stroke-width="1.4" fill="none"/><path d="M-6 14 L-9 22 H9 L6 14" fill="${F}"/>`,
  sunray:(v,F,D)=>{ let s=`<circle cy="-10" r="7" fill="${F}"/>`; for(let i=0;i<9;i++){ const a=(-170+i*20)*Math.PI/180; s += `<path d="M${(Math.cos(a)*11).toFixed(1)} ${(-10+Math.sin(a)*11).toFixed(1)} L${(Math.cos(a)*(i%2?19:26)).toFixed(1)} ${(-10+Math.sin(a)*(i%2?19:26)).toFixed(1)}" stroke="${F}" stroke-width="2.4" stroke-linecap="round"/>`; } return s+`<path d="M-9 20 L0 8 L9 20Z" fill="${F}" opacity=".6"/>`; },
  chapel:(v,F,D)=>`<path d="M-17 22 V0 L0 -14 L17 0 V22Z" fill="${F}"/><path d="M0 -14 V-26 M-4 -22 H4" stroke="${F}" stroke-width="2.4"/><path d="M-4 22 V10 Q0 4 4 10 V22Z" fill="${D}" opacity=".65"/><circle cy="-2" r="3.6" fill="${D}" opacity=".65"/>`,
  bell:(v,F,D)=>`<path d="M-3 -24 H3 V-19 H-3Z" fill="${F}"/><path d="M0 -19 Q-14 -17 -14 0 Q-14 8 -18 14 H18 Q14 8 14 0 Q14 -17 0 -19Z" fill="${F}"/><circle cy="19" r="3.6" fill="${F}"/>`,
  sun:(v,F,D)=>{ let s=''; for(let i=0;i<12;i++){ const a=i*30*Math.PI/180; s += `<path d="M${(Math.cos(a)*14).toFixed(1)} ${(Math.sin(a)*14).toFixed(1)} L${(Math.cos(a)*(i%2?20:26)).toFixed(1)} ${(Math.sin(a)*(i%2?20:26)).toFixed(1)}" stroke="${F}" stroke-width="2.6" stroke-linecap="round"/>`; } s += `<circle r="11" fill="${F}"/>`; if(v==='face') s += `<circle cx="-4" cy="-2" r="1.5" fill="${D}"/><circle cx="4" cy="-2" r="1.5" fill="${D}"/><path d="M-4 4 Q0 7 4 4" stroke="${D}" stroke-width="1.3" fill="none"/>`; return s; },
  seahorse:(v,F,D)=>`<path d="M2 -22 Q12 -22 12 -14 L19 -13 L12 -10 Q12 0 8 6 Q4 14 -2 14 Q-8 14 -6 22 Q-16 22 -12 10 Q-10 4 -6 0 Q0 -8 -4 -14 Q-6 -22 2 -22Z" fill="${F}"/><path d="M-8 -14 L-14 -18 L-12 -10Z M-4 2 L-12 4 L-6 8Z" fill="${F}" opacity=".8"/><circle cx="4" cy="-17" r="1.3" fill="${D}"/>`,
  jelly:(v,F,D)=>{ let s=`<path d="M-17 2 Q-17 -22 0 -22 Q17 -22 17 2Z" fill="${F}"/>`; for(let i=0;i<5;i++){ const x=-12+i*6; s += `<path d="M${x} 2 Q${x+3} 9 ${x-2} 15 Q${x-5} 20 ${x} 23" stroke="${F}" stroke-width="2" fill="none" stroke-linecap="round"/>`; } return s+`<circle cx="-5" cy="-9" r="1.8" fill="${D}"/><circle cx="5" cy="-9" r="1.8" fill="${D}"/>`; },
  map:(v,F,D)=>`<path d="M-20 -12 L-7 -16 L7 -12 L20 -16 V14 L7 18 L-7 14 L-20 18Z" fill="${F}"/><path d="M-7 -16 V14 M7 -12 V18" stroke="${D}" stroke-width="1.2"/><path d="M-14 6 Q-6 -4 0 4 T13 -6" stroke="${D}" stroke-width="1.6" fill="none" stroke-dasharray="3 2"/><path d="M10 -10 L16 -3 M16 -10 L10 -3" stroke="${D}" stroke-width="1.8"/>`,
  whale:(v,F,D)=>`<path d="M-26 6 Q-24 -12 -4 -14 Q16 -14 22 -2 Q26 -10 30 -16 Q32 -6 28 2 Q26 10 14 14 Q-8 20 -26 6Z" fill="${F}"/><path d="M-6 -14 Q-6 -22 -10 -26 M-6 -14 Q-2 -22 2 -25" stroke="${F}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="-16" cy="-1" r="1.5" fill="${D}"/><path d="M-22 8 Q-8 14 8 10" stroke="${D}" stroke-width="1.2" fill="none" opacity=".6"/>`,
  turtle:(v,F,D)=>`<path d="M-8 20 V26 M8 20 V26 M-18 14 L-24 20 M18 14 L24 20" stroke="${F}" stroke-width="3.2" stroke-linecap="round"/><path d="M-22 14 Q-22 -10 0 -10 Q22 -10 22 14Z" fill="${F}"/><path d="M-12 14 Q-12 0 0 -2 Q12 0 12 14 M0 -10 V14" stroke="${D}" stroke-width="1.2" fill="none" opacity=".7"/><path d="M-20 4 L-31 0 Q-34 -4 -29 -6 Q-24 -6 -21 -2Z" fill="${F}"/><path d="M-6 -10 Q-3 -17 0 -10" fill="${F}"/><path d="M5 -10 L8 -17 L11 -10Z M-3 -12 L-6 -20 L1 -12Z" fill="${F}"/>`,
  crystal:(v,F,D)=>`<path d="M0 -26 L10 -12 L8 14 L0 24 L-8 14 L-10 -12Z" fill="${F}"/><path d="M0 -26 L-4 -4 L0 24 L4 -4Z" fill="${D}" opacity=".3"/><path d="M-16 6 L-24 -6 L-20 14Z M16 6 L24 -6 L20 14Z" fill="${F}" opacity=".7"/>`,
  lighthouse:(v,F,D)=>`<path d="M-8 22 L-5 -8 H5 L8 22Z" fill="${F}"/><path d="M-6 6 H6 M-7 14 H7" stroke="${D}" stroke-width="2.2"/><rect x="-7" y="-14" width="14" height="6" fill="${F}"/><path d="M-5 -14 V-20 H5 V-14Z" fill="${D}" opacity=".6"/><path d="M-6 -20 L0 -26 L6 -20Z" fill="${F}"/><path d="M8 -17 L26 -23 V-11Z M-8 -17 L-26 -23 V-11Z" fill="${F}" opacity=".35"/>`
};
/* ============================================================
   DIRECTION ARTISTIQUE « COMICS » : fonds vifs, lignes de vitesse,
   trame de points, silhouette rétroéclairée. Personnages génériques.
   ============================================================ */
const HERO_POSE = ['human:sword','human:shield','human:staff','human:wings','human:hat','human:cloak','human:bard','human:wings6'];
const VIL_POSE = ['human:hood','human:scythe','human:gob','human:crown','human:hammer','human:veil','human:flamecrown','human:king'];
const MOT = {2:'quad:dog', 18:'quad:dog', 45:'quad:bear', 49:'lizard', 53:'tree:big', 54:'flame', 61:'human:shield', 62:'crystal', 63:'bolt'};
function motifFor(c){
  if(MOT[c.id]) return MOT[c.id];
  const list = c.type==='Vilain' ? VIL_POSE : HERO_POSE;
  return list[(c.id*7+3) % list.length];
}
function motifSVG(m, F, D){
  const i = m.indexOf(':'), k = i<0 ? m : m.slice(0,i), v = i<0 ? '' : m.slice(i+1);
  return (MF[k]||MF.burst)(v, F, D);
}
const hsl = (h,s,l,a) => `hsla(${((h%360)+360)%360},${s}%,${l}%,${a==null?1:a})`;
function comicBg(r, h, tag, fx, fy){
  let s = `<defs><radialGradient id="${tag}b" cx="${fx/200}" cy="${fy/130}" r=".85"><stop offset="0" stop-color="${hsl(h+25,95,72)}"/><stop offset=".45" stop-color="${hsl(h,80,48)}"/><stop offset="1" stop-color="${hsl(h-15,75,14)}"/></radialGradient>`+
    `<pattern id="${tag}d" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r=".85" fill="#000"/></pattern>`+
    `<radialGradient id="${tag}v" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient></defs>`;
  s += `<rect width="200" height="130" fill="url(#${tag}b)"/>`;
  for(let i=0;i<30;i++){ const a = i/30*Math.PI*2 + r()*.1, w = .025+r()*.03, L = 260;
    s += `<path d="M${fx} ${fy} L${(fx+Math.cos(a)*L).toFixed(1)} ${(fy+Math.sin(a)*L).toFixed(1)} L${(fx+Math.cos(a+w)*L).toFixed(1)} ${(fy+Math.sin(a+w)*L).toFixed(1)}Z" fill="${i%2?'#fff':hsl(h-20,70,20)}" opacity="${i%2?.13:.16}"/>`; }
  s += `<rect width="200" height="130" fill="url(#${tag}d)" opacity=".16"/>`;
  return s;
}
function skyline(r, h, y0){
  let s = '', x = -4;
  while(x<204){ const w = 9+r()*16, ht = 14+r()*40; s += `<rect x="${x.toFixed(1)}" y="${(y0-ht).toFixed(1)}" width="${w.toFixed(1)}" height="${(ht+40).toFixed(1)}" fill="${hsl(h-20,60,9)}"/>`;
    if(r()<.4) s += `<rect x="${(x+w/2-1).toFixed(1)}" y="${(y0-ht-8).toFixed(1)}" width="2" height="8" fill="${hsl(h-20,60,9)}"/>`;
    for(let k=0;k<4;k++) if(r()<.55) s += `<rect x="${(x+2+r()*(w-5)).toFixed(1)}" y="${(y0-ht+4+r()*(ht-6)).toFixed(1)}" width="1.6" height="2.2" fill="${hsl(h+40,100,78)}" opacity=".8"/>`;
    x += w + r()*3; }
  return s;
}
function hills(r, h, y0, amp){
  let d = `M0 130 L0 ${y0}`; for(let x=0;x<=200;x+=10){ d += ` L${x} ${(y0 - r()*amp).toFixed(1)}`; } d += ' L200 130Z';
  return `<path d="${d}" fill="${hsl(h-20,60,9)}"/>`;
}
function art(c){
  const r = rng(c.id*7919+13), tag = 'k'+c.id+'_U_';
  const h = c.token ? 200 : (c.type==='Vilain' ? [0,280,320,20,300][c.id%5] : [205,45,190,230,170][c.id%5]) + (r()*24-12);
  const fx = 80+r()*40, fy = 46+r()*16;
  let s = `<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`+comicBg(r,h,tag,fx,fy);
  s += r()<.6 ? skyline(r,h,112+r()*8) : hills(r,h,112,14);
  const m = motifFor(c), rim = hsl(h+30,100,82), body = '#0b0d18';
  s += `<g transform="translate(100 82) scale(2.05)"><g transform="translate(-1.1 -1)">${motifSVG(m, rim, rim)}</g>${motifSVG(m, body, rim)}</g>`;
  s += `<rect width="200" height="130" fill="url(#${tag}v)"/></svg>`;
  return s;
}
function locArt(i){
  const L = LOCS[i], r = rng(i*104729+7), tag = 'l'+i+'_U_', h = L.hue;
  let s = `<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`+comicBg(r,h,tag,100,40);
  s += (i%3===2) ? hills(r,h,100,22) : skyline(r,h,104);
  s += `<rect width="200" height="130" fill="url(#${tag}v)"/></svg>`;
  return s;
}
function heroArt(k){
  const H = HEROES[k], r = rng(k.length*977+k.charCodeAt(0)), tag = 'h'+k+'_U_', h = H.hue;
  let s = `<svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`;
  if(H.scene==='sky'){
    s += comicBg(r,h,tag,100,30);
    for(let i=0;i<5;i++){ const y = 70+i*10; s += `<ellipse cx="${(r()*200).toFixed(0)}" cy="${y}" rx="${(30+r()*30).toFixed(0)}" ry="7" fill="#fff" opacity=".55"/>`; }
    s += `<path d="M-10 120 Q90 70 210 16" stroke="${hsl(5,90,55)}" stroke-width="5" fill="none" opacity=".9"/><path d="M-10 126 Q90 78 210 24" stroke="${hsl(48,100,60)}" stroke-width="2" fill="none" opacity=".9"/>`;
  } else if(H.scene==='rings'){
    s += comicBg(r,h,tag,100,62);
    for(let i=0;i<5;i++){ const R = 12+i*13; let d=''; for(let k=0;k<6;k++){ const a=k/6*Math.PI*2+i*.3; d += `${k?'L':'M'}${(100+Math.cos(a)*R).toFixed(1)} ${(62+Math.sin(a)*R).toFixed(1)} `; } s += `<path d="${d}Z" fill="none" stroke="${hsl(140,100,80)}" stroke-width="${2.2-i*.3}" opacity="${.9-i*.15}"/>`; }
    s += `<circle cx="100" cy="62" r="9" fill="#eaffef"/>`;
  } else if(H.scene==='mars'){
    s += comicBg(r,h,tag,140,34);
    s += `<circle cx="150" cy="30" r="13" fill="${hsl(30,90,80)}"/><circle cx="62" cy="22" r="6" fill="${hsl(20,70,70)}"/>`;
    s += hills(r,h+10,92,20) + `<path d="M0 130 L0 108 Q60 96 120 110 T200 104 L200 130Z" fill="${hsl(5,60,6)}"/>`;
  } else {
    s += comicBg(r,h,tag,140,28);
    s += `<circle cx="140" cy="28" r="15" fill="#f4f1e6"/>`;
    s += `<path d="M30 130 L120 20 L132 24 L44 130Z" fill="#fff" opacity=".18"/>`;
    s += skyline(r,h,98) + skyline(r,h-10,118);
  }
  s += `<rect width="200" height="130" fill="url(#${tag}v)"/></svg>`;
  return s;
}

/* ---------- illustrations des compétences de héros (selon l'effet) ---------- */
function powerArt(fx){
  const m = hpMatch(fx), k0 = m ? m.pat.split(':')[0] : 'energy';
  const k = {glchoice:'con', batarang:'gadget', copyrnd:'mimic'}[k0] || k0;
  const P = {
    dmgOne:{h:8,   g:'<path d="M18 44 L86 54 L86 60 L18 50Z" fill="#ff5a3c"/><path d="M18 50 L86 66 L86 72 L18 56Z" fill="#ff5a3c"/><path d="M22 46 L86 56 M22 52 L86 68" stroke="#fff3b0" stroke-width="2.2"/><circle cx="18" cy="47" r="7" fill="#ffe28a"/><circle cx="18" cy="53" r="7" fill="#ffe28a"/><circle cx="84" cy="62" r="12" fill="#ffb347" opacity=".75"/>'},
    dmgAll:{h:20,  g:'<circle cx="50" cy="50" r="10" fill="#fff3b0"/><circle cx="50" cy="50" r="22" fill="none" stroke="#ff9a3c" stroke-width="6"/><circle cx="50" cy="50" r="36" fill="none" stroke="#ff5a3c" stroke-width="4" stroke-dasharray="10 6"/>'},
    heal:{h:140,   g:'<circle cx="50" cy="50" r="26" fill="#9dffb0" opacity=".35"/><path d="M42 26h16v16h16v16H58v16H42V58H26V42h16Z" fill="#eafff0" stroke="#2fbf6a" stroke-width="3"/>'},
    buffAtk:{h:38, g:'<path d="M30 70 L50 30 L70 70 L58 70 L50 52 L42 70Z" fill="#ffd23c" stroke="#7a4b00" stroke-width="3"/><path d="M30 86 L50 54 L70 86Z" fill="#ffb000" opacity=".6"/>'},
    buffHp:{h:200, g:'<path d="M50 20 L76 30 L74 56 Q70 74 50 84 Q30 74 26 56 L24 30Z" fill="#7fd0ff" stroke="#eaf6ff" stroke-width="4"/><path d="M50 32 L64 38 L62 55 Q59 66 50 72Z" fill="#eaf6ff" opacity=".7"/>'},
    tok:{h:220,    g:'<g fill="#eaf0ff"><circle cx="38" cy="38" r="9"/><path d="M24 76 Q24 52 38 52 Q52 52 52 76Z"/><circle cx="64" cy="34" r="9" opacity=".75"/><path d="M50 72 Q50 48 64 48 Q78 48 78 72Z" opacity=".75"/></g>'},
    con:{h:125,    g:'<circle cx="50" cy="50" r="28" fill="none" stroke="#5dff8a" stroke-width="9"/><circle cx="50" cy="50" r="28" fill="none" stroke="#e9ffe9" stroke-width="2.5"/><path d="M50 10 V22 M50 78 V90 M10 50 H22 M78 50 H90" stroke="#5dff8a" stroke-width="4" stroke-linecap="round"/>'},
    mimic:{h:150,  g:'<path d="M50 22 Q74 22 74 50 Q74 78 50 78Z" fill="#7cf0c0"/><path d="M50 22 Q26 22 26 50 Q26 78 50 78Z" fill="#2f8f70"/><circle cx="40" cy="46" r="4" fill="#ffd23c"/><circle cx="60" cy="46" r="4" fill="#ff5a3c"/><path d="M38 62 Q50 68 62 62" stroke="#0b0e17" stroke-width="3" fill="none"/>'},
    gadget:{h:45,  g:'<rect x="14" y="44" width="72" height="14" rx="4" fill="#e6c35c"/><rect x="20" y="36" width="14" height="28" rx="3" fill="#c9a03a" stroke="#6b4e10" stroke-width="2"/><rect x="43" y="36" width="14" height="28" rx="3" fill="#c9a03a" stroke="#6b4e10" stroke-width="2"/><rect x="66" y="36" width="14" height="28" rx="3" fill="#c9a03a" stroke="#6b4e10" stroke-width="2"/><circle cx="50" cy="51" r="5" fill="#fff3b0"/>'},
    draw:{h:260,   g:'<rect x="26" y="28" width="30" height="42" rx="4" fill="#3a6fd6" stroke="#e6c35c" stroke-width="3" transform="rotate(-12 41 49)"/><rect x="44" y="30" width="30" height="42" rx="4" fill="#5a8ff0" stroke="#e6c35c" stroke-width="3" transform="rotate(10 59 51)"/>'},
    sun:{h:45,     g:'<circle cx="50" cy="50" r="18" fill="#fff3b0"/><circle cx="50" cy="50" r="13" fill="#ffd23c"/>'+Array.from({length:12},(_,i)=>{ const a=i*Math.PI/6; return `<path d="M${(50+24*Math.cos(a)).toFixed(1)} ${(50+24*Math.sin(a)).toFixed(1)} L${(50+38*Math.cos(a)).toFixed(1)} ${(50+38*Math.sin(a)).toFixed(1)}" stroke="#ffe28a" stroke-width="4" stroke-linecap="round"/>`; }).join('')},
    energy:{h:205, g:'<path d="M56 16 L30 56 L48 56 L42 86 L70 42 L52 42Z" fill="#9fd4ff" stroke="#eaf6ff" stroke-width="3" stroke-linejoin="round"/>'}
  }[k] || {h:205, g:''};
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="pg" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="${hsl(P.h,70,38)}"/><stop offset="1" stop-color="${hsl(P.h,60,10)}"/></radialGradient></defs><rect width="100" height="100" fill="url(#pg)"/>${Array.from({length:10},(_,i)=>`<path d="M50 50 L${(50+70*Math.cos(i*.628)).toFixed(1)} ${(50+70*Math.sin(i*.628)).toFixed(1)} L${(50+70*Math.cos(i*.628+.25)).toFixed(1)} ${(50+70*Math.sin(i*.628+.25)).toFixed(1)}Z" fill="#fff" opacity=".06"/>`).join('')}${P.g}</svg>`;
}
