'use strict';
const el = id => document.getElementById(id);
const fmt = n => n.toLocaleString('en-IN', {maximumFractionDigits: 1});
const litres = n => fmt(n) + ' L';
const patterns = [[12,0,4,18,3,0,0,6,21,0,0,4,2,0], Array(14).fill(5), [70,...Array(13).fill(0)]];
let day = 0;
let csv = '';
function readings(text) {
  const parts = text.trim().split(/\s*,\s*|\s+/);
  if (parts.length !== 14 || parts.some(v => !/^(?:\d+\.?\d*|\.\d+)$/.test(v) || +v > 2000)) return null;
  return parts.map(Number);
}
function render() {
  const i = el('weather').selectedIndex;
  el('manual').hidden = i !== 3;
  const rain = i === 3 ? readings(el('custom').value) : patterns[i];
  el('error').textContent = rain ? '' : 'Enter 14 values from 0 to 2,000 mm. Previous results are still shown.';
  el('csv').disabled = !rain;
  if (!rain) return;
  const [a,b,c,d] = ['roof','roofB','tank','need'].map(k => Number(el(k).value));
  const area = [a,b], names = ['A','B'];
  const series = area.map(x => simulate(rain,x,c,d));
  const stats = area.map(x => summarize(rain,x,c,d));
  const sizes = area.map(x => minimumTank(rain,x,d,0.9));
  el('capacity').value = litres(c);
  el('demand').value = litres(d);
  el('scale').textContent = '0 – ' + litres(c);
  el('totalRain').textContent = fmt(rain.reduce((sum,x)=>sum+x,0)) + ' mm rain';
  names.forEach((name,j) => {
    const suffix = j ? 'B' : '';
    el('area'+suffix).value = area[j]+' m²';
    el('name'+name).textContent = el('head'+name).textContent = 'Roof '+name+' · '+area[j]+' m²';
    el('score'+suffix).value = fmt(stats[j].coverage*100)+'%';
    el('days'+name).textContent = (14-stats[j].shortDays)+' of 14 days fully watered';
  });
  const delta = stats[1].used-stats[0].used;
  const larger = b>a ? 1 : 0;
  const extra = stats[larger].spill - stats[1-larger].spill;
  el('takeaway').textContent = a===b ? 'Both roofs are the same size. Move either roof slider to compare them.' :
    (Math.abs(delta)<1e-8 ? 'Both gardens receive the same amount of water.' :
    'Roof '+names[larger]+' supplies '+litres(Math.abs(delta))+' more water over 14 days.') +
    (extra>0.05 ? ' Its tank also loses an extra '+litres(extra)+' to overflow.' : '');
  function detail(j) {
    return 'Day '+(j+1)+' · '+fmt(rain[j])+' mm rain · Stored A '+litres(series[0][j].stored)+' / B '+litres(series[1][j].stored);
  }
  el('bars').replaceChildren(...rain.map((_,j)=>{
    const button=document.createElement('button');
    button.title=detail(j);
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',j===day);
    series.forEach((rows,k)=>{
      const bar=document.createElement('span');
      bar.className=k?'b':'a';
      bar.style.height=rows[j].stored/c*100+'%';
      button.append(bar);
    });
    button.onclick=()=>{day=j;render();el('bars').children[j].focus()};
    return button;
  }));
  el('detail').textContent=detail(day);
  const metrics=[
    ['Collected before overflow',j=>litres(series[j].reduce((s,r)=>s+r.inflow,0))],
    ['Used for watering',j=>litres(stats[j].used)],
    ['Unmet demand',j=>litres(Math.max(0,14*d-stats[j].used))],
    ['Overflow',j=>litres(stats[j].spill)],
    ['Left after day 14',j=>litres(series[j][13].stored)],
    ['Smallest tank for 90%',j=>sizes[j]===null?'—':litres(sizes[j])]
  ];
  el('balance').replaceChildren(...metrics.map(([title,get])=>{
    const tr=document.createElement('tr');
    [title,get(0),get(1)].forEach((value,k)=>{
      const td=document.createElement(k?'td':'th');
      if(!k)td.scope='row';
      td.textContent=value;
      tr.append(td);
    });
    return tr;
  }));
  const rows=['day,rain_mm,roof,area_m2,tank_l,demand_l,inflow_l,used_l,spill_l,stored_l'];
  rain.forEach((mm,j)=>series.forEach((days,k)=>{
    const r=days[j];
    rows.push([j+1,mm,names[k],area[k],c,d,...[r.inflow,r.used,r.spill,r.stored].map(x=>x.toFixed(3))].join(','));
  }));
  csv=rows.join('\r\n');
}
el('csv').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  link.download='raincheck.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
el('prev').onclick=()=>{day=(day+13)%14;render()};
el('next').onclick=()=>{day=(day+1)%14;render()};
el('settings').oninput=render;
el('settings').onreset=()=>{day=0;setTimeout(render)};
render();
