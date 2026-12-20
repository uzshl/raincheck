const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync('model.js','utf8'),ctx,{timeout:1000});
const {simulate}=ctx;
assert.equal(simulate([10],10,100,20)[0].stored,60);
assert.equal(simulate([10],10,50,20)[0].spill,30);
assert.equal(simulate([10,0],10,50,20)[1].stored,10);
for(let j=1;j<=100;j++){
 const rain=Array.from({length:14},(_,i)=>(j*i*7)%35);
 const cap=50+j*7,demand=10+j*2;
 let stored=0;
 let rows=simulate(rain,25,cap,demand);
 assert.equal(rows.length,14);
 rows.forEach(({inflow,used,spill,stored:end},i)=>{
 assert.equal(inflow,rain[i]*20);
 assert.equal(used,Math.min(demand,cap,stored+inflow));
 assert.equal(spill,Math.max(0,stored+inflow-cap));
 assert.equal(end,stored+inflow-used-spill);
 stored=end;
 });
}
const html=fs.readFileSync('index.html','utf8');
const fields={};
const make=()=>({style:{},children:[],append(s){this.children.push(s)},replaceChildren(...kids){this.children=kids},setAttribute(){},focus(){}});
for(const [,id] of html.matchAll(/id="(\w+)"/g))fields[id]=make();
Object.assign(fields.weather,{selectedIndex:0});
fields.custom.value='';fields.roof.value=40;fields.roofB.value=20;fields.tank.value=500;fields.need.value=120;
ctx.document={getElementById:k=>fields[k],createElement:make};
for(const file of ["compare.js","app.js"])vm.runInContext(fs.readFileSync(file,"utf8"),ctx);
assert.equal(fields.bars.children.length,14);
fields.bars.children[3].onclick();assert.match(fields.detail.textContent,/Day 4 /);
fields.weather.selectedIndex=2;ctx.render();assert.equal(fields.score.value,'29.8%');
fields.weather.selectedIndex=3;ctx.render();assert.ok(fields.error.textContent);
fields.custom.value=Array(14).fill(0).join(',');ctx.render();assert.equal(fields.score.value,'0%');
console.log('PASS: 1,400 simulated days, overflow, carryover, chart selection, rainfall changes and validation');
for(const i of [0,1,2]){
 fields.weather.selectedIndex=i;ctx.render();
 assert.equal(fields.balance.children[0].children[1].textContent,'2,240 L');
 console.log('Pattern',i+1,fields.score.value,'demand met');
}
const {summarize,minimumTank}=ctx;
assert.equal(summarize([100,100],20,50,100).shortDays,2);
assert.equal(summarize([100,100],20,50,100).coverage,0.5);
assert.equal(minimumTank([0,0],20,100,0.9),null);
assert.equal(minimumTank([100,0],20,100,0.9),200);
fields.weather.selectedIndex=0;
fields.roof.value=20;fields.roofB.value=40;ctx.render();
const pair=()=>[fields.score.value,fields.scoreB.value];
const original=pair();
console.log(original,fields.takeaway.textContent);
assert.equal(vm.runInContext('csv',ctx).split('\r\n').length,29);
fields.roof.value=40;fields.roofB.value=20;ctx.render();
assert.deepEqual(pair(),original.reverse());
fields.roofB.value=40;ctx.render();
assert.equal(fields.score.value,fields.scoreB.value);
assert.equal(ctx.readings('1,,2,3,4,5,6,7,8,9,10,11,12,13'),null);
for(let i=0;i<60;i++){
 const r=Array.from({length:14},(_,j)=>(j*19+i*7)%31);
 const cap=minimumTank(r,i+5,120,0.9);
 if(cap!==null)assert.ok(summarize(r,i+5,cap,120).coverage>=.9-1e-12);
 if(cap!==50)assert.ok(summarize(r,i+5,cap===null?3000:cap-50,120).coverage<.9);
}
console.log('PASS: roof symmetry, minimum sizes, small tanks, input errors and CSV rows');
