/* Simulador dos Relatórios: variação de receita/despesa por ciclo, em 12 ciclos, em tela cheia. */
const {load}=require('./helpers/extract'); const {JSDOM}=require('jsdom');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-05';
const virt=(f,t)=>{ const o=[]; for(let d=f; d<=t; d=ctx.addDaysToISO(d,1)){ if(d<=f) continue; if(d>='2026-12-01'){ const day=d.slice(8,10); if(day==='05') o.push({type:'receita',value:4000,date:d,status:'pendente',virtual:true,category:'Salário'}); if(day==='10') o.push({type:'despesa',value:1500,date:d,status:'pendente',virtual:true,category:'Casa'}); } } return o; };
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','fmtDM','fmtCurrency','escapeHtml','rnd2','signClass','monthLabel','monthLabelShort','cashDate','summarize','periodSummary','cycleFor','hasCycles','cycleAt','cycleLabel','firstDataDate','cycleNet','accumulatedBeforeCycle','projectionCycles','renderSimulador','simulateVariation','simReportHtml'],
  {todayISO:()=>TODAY, todayMonthKey:()=>TODAY.slice(0,7), virtualEntriesBetween:(f,t)=>virt(f,t), Math, Number, String, Object, Array, Set, JSON, Date, parseInt},['MONTH_NAMES']);
const mk=(o)=>({type:'despesa',status:'pago',value:10,description:'x',category:'Outros',...o,month:(o.date||'').slice(0,7)});
function setup(sd){ ctx.state={settings:{primeiroDiaMes:sd},transactions:[mk({type:'receita',value:3000,date:'2026-10-28'}),mk({value:500,date:'2026-10-30'})],cards:[],installments:[],debts:[]}; }
setup(20);
const base=ctx.projectionCycles(12);
let rows=ctx.simulateVariation(0,0);
ok('sem variação, o simulado é IGUAL ao real: mesmos ciclos, mesmo acumulado, diferença zero em todos', rows.length===12 && rows.every((r,i)=>r.label===base[i].label && r.acumulado===base[i].saldoAcumulado && r.diferenca===0 && r.acumuladoReal===base[i].saldoAcumulado));
rows=ctx.simulateVariation(500,0);
ok('receita +R$ 500 por ciclo: cada ciclo recebe 500 a mais e a diferença acumulada cresce 500 por ciclo (500, 1.000 … 6.000)', rows.every((r,i)=>r.receitas===base[i].receitas+500 && r.despesas===base[i].despesas && r.diferenca===500*(i+1)) && rows[11].diferenca===6000);
rows=ctx.simulateVariation(0,200);
ok('despesa +R$ 200 por ciclo: a diferença acumulada é NEGATIVA e cresce 200 por ciclo (−200 … −2.400)', rows.every((r,i)=>r.despesas===base[i].despesas+200 && r.diferenca===-200*(i+1)) && rows[11].diferenca===-2400);
rows=ctx.simulateVariation(-300,-300);
ok('receita −300 e despesa −300 ao mesmo tempo: efeito zero por ciclo (se anulam) quando nenhum valor chega a zero', rows.slice(1).every((r,i)=>r.diferenca===0 && r.saldo===base[i+1].saldo));
rows=ctx.simulateVariation(-100000,0);
ok('receita nunca fica negativa: uma queda enorme zera a receita (saldo = −despesas), sem valores negativos de receita', rows.every(r=>r.receitas===0 && r.saldo===-r.despesas && r.despesas>=0));
rows=ctx.simulateVariation(0,-100000);
ok('despesa nunca fica negativa: uma redução enorme zera a despesa (saldo = receitas)', rows.every(r=>r.despesas===0 && r.saldo===r.receitas));
rows=ctx.simulateVariation(250.5,-75.25);
ok('o acumulado encadeia (cada ciclo soma o saldo ao anterior) e o primeiro parte do acumulado de antes do ciclo atual; centavos exatos', rows[0].acumulado===ctx.rnd2(ctx.accumulatedBeforeCycle(ctx.cycleAt(0))+rows[0].saldo) && rows.slice(1).every((r,i)=>r.acumulado===ctx.rnd2(rows[i].acumulado+r.saldo)) && rows.every(r=>Math.abs(r.saldo*100-Math.round(r.saldo*100))<1e-6));
// ----- tela -----
const doc=new JSDOM('<div id="x"></div>').window.document; doc.getElementById('x').innerHTML=ctx.renderSimulador();
ok('formulário: dois campos (receita e despesa) cada um com "Aumenta/Diminui" e valor em R$, botão Simular e área de resultado; sem largura máxima no cartão', !!doc.querySelector('#sim-receita') && !!doc.querySelector('#sim-despesa') && [...doc.querySelectorAll('#sim-receita-sinal option, #sim-despesa-sinal option')].map(o=>o.textContent).join()==='Aumenta,Diminui,Aumenta,Diminui' && !!doc.querySelector('#sim-run') && !!doc.querySelector('#sim-result') && doc.querySelector('.sim-card') && !/max-width/.test(doc.querySelector('.sim-card').getAttribute('style')||'') && /próximos 12 ciclos/.test(doc.body.textContent) && /por ciclo/.test(doc.body.textContent));
rows=ctx.simulateVariation(500,200); doc.getElementById('x').innerHTML=ctx.simReportHtml(rows,500,200); const tx=(e)=>e.textContent.replace(/\s+/g,' ').replace(/\u00a0/g,' ');
const cards=[...doc.querySelectorAll('.card')].map(tx);
ok('resumo: efeito por ciclo +R$ 300 (receita +500, despesa +200), acumulado em 12 ciclos e a diferença no fim (+R$ 3.600) e o pior ciclo', /Efeito por ciclo\s?\+R\$ 300,00\s?receita \+R\$ 500,00 · despesa \+R\$ 200,00/.test(cards[0]) && /Diferença no fim\s?\+R\$ 3\.600,00\s?simulado − real/.test(cards[2]) && /Acumulado em 12 ciclos/.test(cards[1]) && /Pior ciclo/.test(cards[3]) && cards.length===4);
const ths=[...doc.querySelectorAll('thead th')].map(tx);
ok('tabela de 7 colunas em largura total, 12 linhas: Ciclo, Receitas, Despesas, Saldo do ciclo, Acumulado, Acumulado sem a mudança, Diferença', ths.join('|')==='Ciclo|Receitas|Despesas|Saldo do ciclo|Acumulado|Acumulado sem a mudança|Diferença' && doc.querySelectorAll('tbody tr').length===12 && doc.querySelectorAll('tbody tr')[0].cells.length===7);
const r0=[...doc.querySelectorAll('tbody tr')[0].cells].map(tx);
ok('linha do primeiro ciclo: rótulo, receitas em verde, despesas em vermelho e a diferença com sinal (+R$ 300,00)', r0[0]===rows[0].label && doc.querySelector('tbody tr td.pos') && doc.querySelector('tbody tr td.neg') && r0[6]==='+R$ 300,00');
const neg=ctx.simulateVariation(-100000,0); doc.getElementById('x').innerHTML=ctx.simReportHtml(neg,-100000,0);
ok('cenário ruim: "pior ciclo" mostra o prejuízo e conta os ciclos no vermelho (12 no plural); sem NaN', /no vermelho/.test(doc.body.textContent) && /12 ciclos no vermelho/.test(tx(doc.body)) && !/NaN|undefined|Infinity/.test(doc.body.innerHTML));
setup(1); const m1=ctx.simulateVariation(100,0); doc.getElementById('x').innerHTML=ctx.simReportHtml(m1,100,0)+ctx.renderSimulador();
ok('mês começando no dia 1: o texto fala em "mês" e a primeira coluna é "Mês"', [...doc.querySelectorAll('thead th')][0].textContent==='Mês' && /Efeito por mês/.test(tx(doc.body)) && /por mês/.test(tx(doc.body)));
let bad=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) bad++; }
console.log('\n'+R.length+' verificações,', bad+' falha(s)'); process.exit(bad?1:0);
