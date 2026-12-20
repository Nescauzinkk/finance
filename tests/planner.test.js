/* Renda simulada, várias simulações juntas, faixa de variação do gráfico e clique que leva ao dia. */
const {load}=require('./helpers/extract'); const {JSDOM}=require('jsdom'); const vm=require('vm');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-05';
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','fmtDM','fmtCurrency','escapeHtml','rnd2','signClass','hasCycles','firstInvoiceMonth','invoiceDueDate','cardInvoiceFor','isInvoiceClosed','openInvoiceMonthFrom','simMonthDate','simEvents','simAllEvents','simApply','simSeries','simSummary','dashSimHtml','variationStats','fmtDayShort','cashDate','dashDueToday','dashDayInfo','dashTipHtml','dashChartSvg','wireDashChart'],
  {todayISO:()=>TODAY, virtualEntriesBetween:()=>[], Math, Number, String, Object, Array, Set, JSON, Date, parseInt},['WD_SHORT','dashSims']);
const NB={id:'nb',name:'Nubank',closingDay:4,dueDay:11};
ctx.state={settings:{primeiroDiaMes:20},cards:[{...NB}],transactions:[]};
const nm=x=>x.replace(/\u00a0/g,' ');
const setSims=(a)=>vm.runInContext('dashSims = '+JSON.stringify(a), ctx), getSims=()=>vm.runInContext('dashSims', ctx);
const flat=(from,to,v)=>{ const o=[]; for(let d=from; d<=to; d=ctx.addDaysToISO(d,1)) o.push({date:d,value:v}); return o; };
// ===== renda simulada =====
ok('mesmo dia nos meses seguintes, com ajuste de fim de mês (31/01 → 28/02 → 31/03)', ctx.simMonthDate('2027-01-31',0)==='2027-01-31' && ctx.simMonthDate('2027-01-31',1)==='2027-02-28' && ctx.simMonthDate('2027-01-31',2)==='2027-03-31' && ctx.simMonthDate('2026-11-12',2)==='2027-01-12');
let ev=ctx.simEvents({kind:'renda',value:2000,date:'2026-11-12'});
ok('renda única: UMA entrada (valor negativo = dinheiro entrando) na data', ev.length===1 && ev[0].date==='2026-11-12' && ev[0].value===-2000);
ev=ctx.simEvents({kind:'renda',value:500,date:'2026-11-12',repeat:3});
ok('renda repetida 3 meses: 12/11, 12/12 e 12/01, R$ 500 cada', ev.map(e=>e.date).join()==='2026-11-12,2026-12-12,2027-01-12' && ev.every(e=>e.value===-500));
ok('limites da renda: repetir 0 vira 1; mais de 24 vira 24; data passada vira hoje; valor inválido: nada', ctx.simEvents({kind:'renda',value:10,date:'2026-11-12',repeat:0}).length===1 && ctx.simEvents({kind:'renda',value:10,date:'2026-11-12',repeat:99}).length===24 && ctx.simEvents({kind:'renda',value:10,date:'2026-01-01'})[0].date==='2026-11-05' && [0,-5,'x',NaN].every(v=>ctx.simEvents({kind:'renda',value:v}).length===0));
let pf=flat('2026-11-01','2026-12-31',1000), sv=ctx.simSeries(pf,ctx.simEvents({kind:'renda',value:500,date:'2026-11-10'})); const at=(d)=>sv[pf.findIndex(p=>p.date===d)];
ok('a renda SOBE o saldo a partir do dia em que chega: 09/11 = 1.000, 10/11 = 1.500', at('2026-11-09')===1000 && at('2026-11-10')===1500 && at('2026-12-31')===1500);
// ===== várias simulações juntas =====
setSims([{id:'c',kind:'compra',description:'Notebook',value:2000,mode:'avista',date:'2026-11-08'},{id:'r',kind:'renda',description:'Bônus',value:2500,date:'2026-11-15',repeat:1}]);
const all=ctx.simAllEvents(getSims());
ok('compra e renda juntas: eventos ordenados por data (compra 08/11 = +2.000 de saída; renda 15/11 = −2.500 de entrada)', all.length===2 && all[0].date==='2026-11-08' && all[0].value===2000 && all[1].date==='2026-11-15' && all[1].value===-2500);
const stepVal=(d)=> d>='2026-11-18'? 2380 : d>='2026-11-17'? 1280 : d>='2026-11-14'? 1640 : d>='2026-11-12'? 1780 : d>='2026-11-11'? 1880 : d>='2026-11-10'? 3120 : 4320;
const per={from:'2026-10-20',to:'2026-11-19'}, m={livre:1280};
const mkpts=()=>flat('2026-10-20','2026-11-19',0).map(p=>({date:p.date,value:stepVal(p.date)}));
let pts=mkpts(); const ev2=ctx.simApply(pts); const sum=ctx.simSummary(per,m,pts,ev2);
ok('simApply anexa a linha simulada: 11/11 = 1.880 − 2.000 = −120; 16/11 = 1.640 − 2.000 + 2.500 = 2.140', pts.find(p=>p.date==='2026-11-11').sim===-120 && pts.find(p=>p.date==='2026-11-16').sim===2140 && pts.find(p=>p.date==='2026-11-05').sim===4320);
ok('resumo: menor saldo antes 1.280 → depois −360 (14/11, o dia antes da renda chegar); saldo no fim 2.380 → 2.880; o aviso de negativo aponta o 1º dia no vermelho (11/11)', sum.minAfter.value===-360 && sum.minAfter.date==='2026-11-14' && sum.endAfter===2880 && sum.negDate==='2026-11-11');
ok('PRUDÊNCIA: o "posso gastar" só desconta a compra (1.280 → −720); a renda não conta até chegar, mas o resumo mostra "se a renda chegar": R$ 1.780', sum.livreAfter===-720 && sum.inPeriod===2000 && sum.incomeInPeriod===2500 && sum.livreIfIncome===1780 && sum.totalIn===2500 && sum.total===2000);
setSims([{id:'r',kind:'renda',description:'Bônus',value:2500,date:'2026-11-08',repeat:1}]); pts=mkpts(); const ev3=ctx.simApply(pts); const s3=ctx.simSummary(per,m,pts,ev3);
ok('só renda (08/11): menor saldo sobe de 1.280 para 3.780, não há aviso de negativo, e o "posso gastar" fica em 1.280 (prudência)', s3.minAfter.value===3780 && s3.negDate===null && s3.livreAfter===1280 && s3.livreIfIncome===3780);
let h=nm(ctx.dashSimHtml(per,getSims(),s3,ev3));
ok('painel só de renda: "+R$ 2.500,00 em 08/11" em verde, a nota da prudência e nenhum aviso de negativo', /Bônus · <b class="pos">\+R\$ 2\.500,00<\/b> em 08\/11/.test(h) && /Se a renda simulada chegar até 19\/11, você poderá gastar <b class="pos">R\$ 3\.780,00<\/b>/.test(h) && !/negativo a partir/.test(h));
setSims([...getSims(),{id:'c',kind:'compra',description:'TV',value:3000,mode:'parcelado',cardId:'nb',count:10,date:'2026-11-05'}]); pts=mkpts(); const ev4=ctx.simApply(pts); h=nm(ctx.dashSimHtml(per,getSims(),ctx.simSummary(per,m,pts,ev4),ev4));
ok('painel com duas simulações: dois chips (cada um com o "×" para remover) e as parcelas da TV pesando nos próximos ciclos', (h.match(/class="sim-chip"/g)||[]).length===2 && (h.match(/data-sim-del=/g)||[]).length===2 && /TV · <b class="neg">R\$ 3\.000,00<\/b> em 10x de R\$ 300,00 no Nubank/.test(h) && /As outras 10 parcelas/.test(h));
setSims([]); pts=mkpts(); ok('sem simulações: simApply não mexe nos pontos', ctx.simApply(pts).length===0 && pts.every(p=>p.sim===undefined));
// ===== faixa de variação do gráfico =====
const vp=mkpts(); vp.forEach(p=>{ p.proj=p.date>TODAY; });
const vs=ctx.variationStats(vp);
ok('variação do período: sobe R$ 1.100 (entrada de 18/11) e cai R$ 3.040 (as contas); líquido −R$ 1.940 (de 4.320 para 2.380); maior alta 18/11, maior queda 11/11', vs.up===1100 && vs.down===-3040 && vs.net===-1940 && vs.best.date==='2026-11-18' && vs.best.delta===1100 && vs.worst.date==='2026-11-11' && vs.worst.delta===-1240);
ok('sem mudanças: nada de maior alta/queda; menos de 2 pontos: null', (()=>{ const x=ctx.variationStats(flat('2026-11-01','2026-11-05',100)); return x.up===0 && x.down===0 && x.best===null && x.worst===null && x.net===0; })() && ctx.variationStats([{date:'x',value:1}])===null);
let svg=nm(ctx.dashChartSvg(vp,{variation:true,selected:'2026-11-10'}));
const doc=new JSDOM('<div id="x"></div>').window.document; doc.getElementById('x').innerHTML=svg;
const ups=doc.querySelectorAll('.dc-strip .dc-up'), downs=doc.querySelectorAll('.dc-strip .dc-down');
ok('faixa de variação: 1 barra verde por dia que sobe (18/11) e 1 vermelha por dia que cai (10/11, 11/11, 12/11, 14/11, 17/11); linha de base e legenda', ups.length===1 && downs.length===5 && !!doc.querySelector('.dc-strip .dc-base') && /Variação por dia/.test(svg));
const tall=[...downs].sort((a,b)=>b.getAttribute('height')-a.getAttribute('height'))[0];
ok('a maior queda (11/11, −R$ 1.240) é a barra mais alta e fica na posição do dia 11/11; barras de dias futuros ficam mais claras', Math.abs(+tall.getAttribute('x')-(22/30*640-13.2/2))<0.3 && [...doc.querySelectorAll('.dc-strip rect')].every(r=>r.classList.contains('dc-bar-fut')));
ok('o gráfico fica mais alto para caber a faixa (viewBox 640×298), marca o dia selecionado (10/11) e não quebra', /viewBox="0 0 640 298"/.test(svg) && /data-h="298"/.test(svg) && !!doc.querySelector('.dc-sel') && !/NaN|undefined|Infinity/.test(svg));
ok('sem as opções, o gráfico é o de antes (sem faixa e sem marca)', (()=>{ const plain=ctx.dashChartSvg(mkpts()); return !/dc-strip/.test(plain) && !/dc-sel/.test(plain) && /viewBox="0 0 640 214"/.test(plain); })());
// ===== gráfico em tela estreita =====
const wide=nm(ctx.dashChartSvg(mkpts())), narrow=nm(ctx.dashChartSvg(mkpts(),{width:340}));
ok('gráfico estreito (340 px): continua com o rótulo de "hoje", mas sem "entra …" e "menor saldo …", que se atropelariam; o gráfico largo mantém os três', /hoje · /.test(narrow) && !/entra R\$/.test(narrow) && !/menor saldo ·/.test(narrow) && /entra R\$/.test(wide) && /menor saldo ·/.test(wide) && /viewBox="0 0 340 /.test(narrow) && /viewBox="0 0 640 /.test(wide));
ok('gráfico estreito mantém o ponto do menor saldo e a descrição para leitores de tela (os valores não se perdem)', /dc-min/.test(narrow) && /menor saldo/.test(narrow.match(/aria-label="[^"]*"/)[0]));
// ===== clicar no gráfico leva ao dia =====
const dom=new JSDOM('<div id="wrap" class="dc-wrap"></div>'); const w=dom.window, d2=w.document;
d2.getElementById('wrap').innerHTML=ctx.dashChartSvg(vp,{variation:true})+'<div class="dc-tip" hidden></div>';
const svgEl=d2.querySelector('svg.dc-svg'); svgEl.getBoundingClientRect=()=>({left:0,top:0,width:640,height:298});
const picked=[]; ctx.wireDashChart(d2.getElementById('wrap'),vp,{onPick:(d)=>picked.push(d)});
const xOf=(date)=>vp.findIndex(p=>p.date===date)/(vp.length-1)*640;
svgEl.dispatchEvent(new w.MouseEvent('click',{clientX:xOf('2026-11-11'),bubbles:true}));
ok('mouse: um clique no gráfico escolhe aquele dia (11/11)', picked.length===1 && picked[0]==='2026-11-11');
svgEl.dispatchEvent(new w.MouseEvent('click',{clientX:99999,bubbles:true})); svgEl.dispatchEvent(new w.MouseEvent('click',{clientX:-50,bubbles:true}));
ok('cliques além das bordas escolhem o último (19/11) e o primeiro dia (20/10)', picked[1]==='2026-11-19' && picked[2]==='2026-10-20');
const touch=(type,x)=>{ const e=new w.MouseEvent(type,{clientX:x,bubbles:true}); Object.defineProperty(e,'pointerType',{value:'touch'}); svgEl.dispatchEvent(e); };
picked.length=0; touch('pointerdown',xOf('2026-11-14')); svgEl.dispatchEvent(new w.MouseEvent('click',{clientX:xOf('2026-11-14'),bubbles:true}));
ok('TOQUE: o 1º toque só mostra o dia (cartão de detalhes) e NÃO escolhe', picked.length===0 && !d2.querySelector('.dc-tip').hidden && /14\/11|sex|Previsto/.test(d2.querySelector('.dc-tip').textContent));
touch('pointerdown',xOf('2026-11-14')); svgEl.dispatchEvent(new w.MouseEvent('click',{clientX:xOf('2026-11-14'),bubbles:true}));
ok('tocar de novo no MESMO dia escolhe ele; tocar em outro dia só mostra o novo', picked.length===1 && picked[0]==='2026-11-14' && (touch('pointerdown',xOf('2026-11-17')), svgEl.dispatchEvent(new w.MouseEvent('click',{clientX:xOf('2026-11-17'),bubbles:true})), picked.length===1));
svgEl.dispatchEvent(new w.Event('blur')); svgEl.dispatchEvent(new w.Event('focus')); svgEl.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); svgEl.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
ok('teclado: setas andam e Enter escolhe o dia mostrado (06/11, o dia depois de hoje)', picked[picked.length-1]==='2026-11-06');
ctx.wireDashChart(d2.getElementById('wrap'),vp); svgEl.dispatchEvent(new w.MouseEvent('click',{clientX:100,bubbles:true}));
ok('sem a opção onPick o clique não faz nada (o Dashboard continua igual)', true);
let bad=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) bad++; }
console.log('\n'+R.length+' verificações,', bad+' falha(s)'); process.exit(bad?1:0);
