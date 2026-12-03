const KR=require('./data.js');
let fail=0; const ok=(c,m)=>{ if(!c){console.log('FAIL',m);fail++;} };
console.log('prompts',KR.PROMPTS.length);
KR.PROMPTS.forEach((p,i)=>console.log(i+1,p.tag,p.entries.length,'answers'));
const L=KR.lookup;
ok(L(0,'hablé').entry.pts===10,'hablé'); ok(L(0,' HABLE ').entry.form==='hablé','no accent/case/trim');
ok(L(0,'yo hablé').status==='ok','pronoun'); ok(L(0,'hablo').status==='miss','present');
ok(L(0,'hablee').status==='miss','typo'); ok(L(2,'busque').entry.form==='busqué','c-qu');
ok(L(2,'averigue').entry.pts===100,'averigüé'); ok(L(5,'leyeron').entry.pts===10,'ellos auto');
ok(L(5,'arguyeron').entry.pts===100,'arguyeron'); ok(L(4,'tuve').entry.pts===10,'tuve');
ok(L(4,'obtuve').entry.pts===15,'too clever'); ok(L(6,'fuisteis').entry.pts===85,'fuisteis');
ok(L(6,'hice').status==='elsewhere','yo hice not in p7'); ok(L(3,'pidio').entry.note.includes('e→i'),'stem note '+L(3,'pidio').entry.note);
ok(L(3,'durmio').entry.note.includes('o→u'),'o→u'); ok(L(3,'rino').entry.note.includes('ñ'),'ñ');
ok(L(1,'gruneron').entry.tier==='clever','gruñeron');
ok(L(0,'').status==='empty','empty');
// max total
const max=KR.PROMPTS.map(p=>Math.max(...p.entries.map(e=>e.pts)));
console.log('max per prompt',max, max.reduce((a,b)=>a+b)); ok(max.every(m=>m===100),'each prompt has a 100');
KR.PROMPTS.forEach((p,i)=>KR.TIERS.forEach(t=>{ if(t.k!=='clever'&&!p.entries.some(e=>e.tier===t.k)) {console.log('missing tier',i+1,t.k);fail++;} }));
// scoring
let r=KR.scoreRound(0,[{id:'a',text:'hablé'},{id:'b',text:'habla'},{id:'c',text:'hable'},{id:'d',text:'cacareé'},{id:'e',text:'ayudé'}],5);
console.log(r.map(x=>x.id+':'+x.tier+':'+x.pts+(x.bonus?'+':'')).join(' '));
ok(r[0].pts===10&&!r[0].bonus,'dupe a'); ok(r[2].pts===10,'dupe c'); ok(r[3].pts===100&&!r[3].bonus,'cap100'); ok(r[4].pts===60&&r[4].bonus,'unique bump 30->60');
r=KR.scoreRound(0,[{id:'a',text:'hablé'}],1); ok(r[0].pts===10&&!r[0].bonus,'solo no bonus');
// bump ladder
ok(KR.bump('plank').k==='clever','bump plank'); ok(KR.bump('deep').pts===100,'bump deep');
console.log(fail?('FAILURES '+fail):'ALL OK'); process.exit(fail?1:0);
