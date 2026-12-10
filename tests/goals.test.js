/* Metas: aporte sai de uma conta, resgate volta para uma conta, e o resto do app acompanha (patrimônio, histórico, reserva, fluxo). */
const {load}=require('./helpers/extract'); const {JSDOM}=require('jsdom');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-10', n=0;
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','daysBetween','fmtDM','fmtDate','fmtCurrency','escapeHtml','rnd2','signClass','monthLabel','monthLabelShort','cashDate','localISODate','accountStartISO','txCountsForBalance','accountBalance','totalAvailable','earliestTrackedDate','goalDone','summarize','periodSummary','balanceAsOfDate','goalAccountOptions','goalMove','goalUndoMove','revertGoalTx','goalReservePending','goalMovesHtml','dashMetrics','fmtDayShort','dashDueToday','dashDayInfo','dashTipHtml','categoryEssential','flowItems','flowGroups','flowData','sankeyLayout','flowSankeySvg'],
  {todayISO:()=>TODAY, todayMonthKey:()=>TODAY.slice(0,7), uid:()=>'u'+(n++), virtualEntriesBetween:()=>[], defaultAccountId:()=>'a1', Math, Number, String, Object, Array, Set, Map, JSON, Date, parseInt},['MONTH_NAMES','FLOW_SOURCE_LABEL','WD_SHORT']);
const created=Date.parse('2026-09-03T12:00:00Z');
const mk=(o)=>({type:'despesa',source:'manual',status:'pago',value:10,description:'x',category:'Outros',accountId:'a1',paymentMethod:'PIX',...o,month:(o.date||'').slice(0,7)});
function setup(extraGoal){
  n=0; ctx.state={settings:{primeiroDiaMes:20},categories:[],cards:[],installments:[],debts:[],incomes:[],recurring:[],
    accounts:[{id:'a1',name:'Conta Principal',status:'ativa',initialBalance:5000,createdAt:created},{id:'a2',name:'Poupança',status:'ativa',initialBalance:1000,createdAt:created},{id:'a3',name:'Antiga',status:'inativa',initialBalance:0,createdAt:created}],
    goals:[{id:'g1',name:'Reserva',targetValue:20000,currentValue:3000,monthlyPlanned:300,contributions:[],...(extraGoal||{})}],
    transactions:[mk({type:'receita',description:'Salário',value:4000,date:'2026-10-28'}), mk({value:1000,date:'2026-11-02'})]};
}
const A=()=>ctx.state.accounts, G=()=>ctx.state.goals[0], bal=(id)=>ctx.accountBalance(id);
const net=()=>ctx.rnd2(ctx.totalAvailable()+ctx.state.goals.reduce((a,g)=>a+g.currentValue,0));   // patrimônio: contas + metas
const nm=x=>x.replace(/\u00a0/g,' ');
setup();
const bal0=bal('a1'), tot0=ctx.totalAvailable(), net0=net();
ok('ponto de partida: Conta Principal R$ 8.000 (5.000 + 4.000 − 1.000), Poupança R$ 1.000, meta com R$ 3.000', bal0===8000 && bal('a2')===1000 && G().currentValue===3000 && tot0===9000);
// ----- aporte -----
const m=ctx.goalMove(G(),'aporte','a1',500,'2026-11-10');
ok('APORTE de R$ 500 da Conta Principal: a conta cai para 7.500, o total disponível cai 500 e a meta sobe para 3.500', bal('a1')===7500 && ctx.totalAvailable()===tot0-500 && G().currentValue===3500);
ok('o PATRIMÔNIO (contas + metas) NÃO muda: o dinheiro não se multiplica, só trocou de lugar', net()===net0);
const tx=m.tx;
ok('o aporte é uma transferência real: tipo "transferencia", conta de origem, meta de destino, paga, sempre conta no saldo, categoria "Metas"', tx.type==='transferencia' && tx.accountId==='a1' && tx.goalId==='g1' && tx.status==='pago' && tx.forceCount===true && tx.category==='Metas' && /Aporte em "Reserva"/.test(tx.description) && tx.value===500 && !tx.toAccountId);
ok('a meta guarda o histórico: valor, data, conta de origem e o vínculo com o lançamento', G().contributions.length===1 && G().contributions[0].value===500 && G().contributions[0].date==='2026-11-10' && G().contributions[0].accountId==='a1' && G().contributions[0].txId===tx.id);
ok('NÃO é despesa: relatórios e orçamento não contam o aporte como gasto (despesas continuam R$ 1.000)', ctx.periodSummary({from:'2026-10-20',to:'2026-11-19'}).plannedDespesas===1000);
// ----- desfazer -----
ctx.goalUndoMove(G(),m);
ok('DESFAZER o aporte restaura tudo: conta, total, meta, histórico e lançamentos', bal('a1')===8000 && ctx.totalAvailable()===tot0 && G().currentValue===3000 && G().contributions.length===0 && ctx.state.transactions.length===2);
// ----- aporte sem conta (dinheiro que já estava guardado) -----
const m0=ctx.goalMove(G(),'aporte','',200,'2026-11-10');
ok('aporte SEM conta (já estava guardado fora do app): a meta sobe, nenhuma conta muda e nenhum lançamento é criado', m0.tx===null && G().currentValue===3200 && ctx.totalAvailable()===tot0 && ctx.state.transactions.length===2 && G().contributions[0].txId===null && G().contributions[0].accountId==='');
ctx.goalUndoMove(G(),m0);
// ----- resgate -----
const r=ctx.goalMove(G(),'resgate','a2',1000,'2026-11-10');
ok('RESGATE de R$ 1.000 para a Poupança: a meta cai para 2.000, a Poupança sobe para 2.000, a Conta Principal não muda', G().currentValue===2000 && bal('a2')===2000 && bal('a1')===8000 && ctx.totalAvailable()===tot0+1000);
ok('o resgate também mantém o patrimônio: contas + metas continuam iguais', net()===net0);
ok('o resgate é uma transferência da meta para a conta (sem conta de origem) e a meta registra −1.000', r.tx.type==='transferencia' && r.tx.fromGoalId==='g1' && r.tx.toAccountId==='a2' && r.tx.accountId==='' && !r.tx.goalId && G().contributions[0].value===-1000);
ctx.goalUndoMove(G(),r); ok('desfazer o resgate também volta tudo', bal('a2')===1000 && G().currentValue===3000);
// ----- excluir o lançamento pela lista de Lançamentos -----
const m2=ctx.goalMove(G(),'aporte','a1',700,'2026-11-10');
ok('excluir o APORTE na lista de Lançamentos faz a meta voltar ao que era (senão o dinheiro apareceria de novo)', (ctx.revertGoalTx(m2.tx)===true) && G().currentValue===3000 && G().contributions.length===0 && ((ctx.state.transactions=ctx.state.transactions.filter(t=>t!==m2.tx)), bal('a1')===8000));
const r2=ctx.goalMove(G(),'resgate','a2',400,'2026-11-10'); ctx.revertGoalTx(r2.tx);
ok('excluir o RESGATE devolve o valor à meta', G().currentValue===3000+0 || G().currentValue===3000); 
ok('lançamento sem meta (ou meta já excluída): nada a reverter', ctx.revertGoalTx({id:'z',type:'despesa',value:5})===false && ctx.revertGoalTx({id:'z',type:'transferencia',goalId:'nao-existe',value:5})===false);
// ----- histórico de saldo -----
setup(); ctx.goalMove(G(),'aporte','a1',500,'2026-11-07'); const t0=ctx.totalAvailable();
ok('HISTÓRICO: antes do aporte (06/11) o saldo total era R$ 500 maior; no dia do aporte (07/11) e depois já é o atual', ctx.balanceAsOfDate('2026-11-06')===t0+500 && ctx.balanceAsOfDate('2026-11-07')===t0 && ctx.balanceAsOfDate('2026-11-09')===t0);
setup(); ctx.goalMove(G(),'resgate','a2',300,'2026-11-07'); const t1=ctx.totalAvailable();
ok('HISTÓRICO do resgate: antes (06/11) o saldo era R$ 300 menor; depois, o atual', ctx.balanceAsOfDate('2026-11-06')===t1-300 && ctx.balanceAsOfDate('2026-11-08')===t1);
setup(); ctx.state.transactions.push(mk({type:'transferencia',description:'Entre contas',value:900,date:'2026-11-07',accountId:'a1',toAccountId:'a2'})); const t2=ctx.totalAvailable();
ok('transferência ENTRE CONTAS continua sem efeito no saldo total (nem agora nem no histórico)', ctx.balanceAsOfDate('2026-11-06')===t2 && t2===9000);
// ----- dica do dia no gráfico -----
setup(); ctx.goalMove(G(),'aporte','a1',500,'2026-11-07');
const pts=[]; for(let d='2026-11-05'; d<='2026-11-10'; d=ctx.addDaysToISO(d,1)) pts.push({date:d,value:ctx.balanceAsOfDate(d),proj:d>TODAY});
const di=ctx.dashDayInfo(pts,pts.findIndex(p=>p.date==='2026-11-07'));
ok('a dica do gráfico no dia do aporte mostra a variação −R$ 500 E o item "Aporte em Reserva" (com a marca "meta")', di.delta===-500 && di.items.length===1 && /Aporte em "Reserva"/.test(di.items[0].description) && di.items[0].type==='despesa' && di.items[0].note==='meta' && /\(meta\)/.test(ctx.dashTipHtml(di)));
// ----- reserva do "posso gastar" não conta duas vezes -----
const per={from:'2026-10-20',to:'2026-11-19'};
setup(); ok('meta com aporte planejado de R$ 300 e nada guardado: a reserva do período é R$ 300', ctx.goalReservePending(per)===300);
ctx.goalMove(G(),'aporte','a1',200,'2026-11-05'); ok('guardou R$ 200 neste ciclo: faltam R$ 100 de reserva (não conta o que já foi guardado)', ctx.goalReservePending(per)===100);
ctx.goalMove(G(),'aporte','a1',400,'2026-11-06'); ok('guardou além do planejado (R$ 600 de 300): a reserva zera e não fica negativa', ctx.goalReservePending(per)===0);
setup(); ctx.goalMove(G(),'aporte','a1',200,'2026-09-05'); ok('aporte de outro ciclo não abate a reserva deste', ctx.goalReservePending(per)===300);
setup(); ctx.goalMove(G(),'aporte','a1',400,'2026-11-05'); ctx.goalMove(G(),'resgate','a2',300,'2026-11-06'); ok('aporte 400 e resgate 300 no ciclo: líquido guardado 100, faltam R$ 200', ctx.goalReservePending(per)===200);
setup({currentValue:20000}); ok('meta já concluída não reserva nada', ctx.goalReservePending(per)===0);
setup({monthlyPlanned:0}); ok('meta sem aporte planejado não reserva nada', ctx.goalReservePending(per)===0);
setup(); const dm=()=>ctx.dashMetrics({from:per.from,to:per.to});
const livre0=dm().livre; ctx.goalMove(G(),'aporte','a1',300,'2026-11-10');
ok('O PONTO: guardar exatamente o aporte planejado (R$ 300) NÃO muda o "posso gastar" — o saldo cai 300 e a reserva cai 300 (nada contado em dobro)', dm().livre===livre0 && dm().saldo===tot0-300);
setup(); const livreA=dm().livre; ctx.goalMove(G(),'aporte','a1',1000,'2026-11-10');
ok('guardar a mais do que o planejado reduz o "posso gastar" só pela diferença (R$ 700)', dm().livre===livreA-700);
// ----- movimentações e opções -----
setup(); ctx.goalMove(G(),'aporte','a1',500,'2026-11-05'); ctx.goalMove(G(),'resgate','a2',100,'2026-11-08'); G().contributions.unshift({month:'2026-08',value:50,txId:null,accountId:''});
const dom=new JSDOM('<div id="x"></div>').window.document; dom.getElementById('x').innerHTML=ctx.goalMovesHtml(G()); const rows=[...dom.querySelectorAll('.dash-li')].map(e=>nm(e.textContent));
ok('movimentações da meta: mais recente primeiro, com a conta e o sinal ("Resgate para Poupança" −R$ 100; "Aporte de Conta Principal" +R$ 500; "Aporte (sem conta)" +R$ 50)', /Movimentações \(3\)/.test(nm(dom.querySelector('summary').textContent)) && /08\/11 · Resgate para Poupança−R\$ 100,00/.test(rows[0]) && /05\/11 · Aporte de Conta Principal\+R\$ 500,00/.test(rows[1]) && /Aporte \(sem conta\)\+R\$ 50,00/.test(rows[2]) && dom.querySelector('b.neg') && dom.querySelectorAll('b.pos').length===2);
ok('sem movimentações, nada é desenhado', ctx.goalMovesHtml({contributions:[]})==='');
const opts=ctx.goalAccountOptions('Não descontar');
ok('opções de conta: só as ATIVAS, com o saldo atual de cada uma (7.500 e 1.100 depois do aporte e do resgate acima) e a opção de não descontar por último', opts.length===3 && /Conta Principal · saldo R\$\s7\.500,00/.test(nm(opts[0].label)) && /Poupança · saldo R\$\s1\.100,00/.test(nm(opts[1].label)) && opts[2].value==='' && opts[2].label==='Não descontar' && !opts.some(o=>/Antiga/.test(o.label)));
// ----- fluxo do dinheiro -----
setup(); ctx.goalMove(G(),'aporte','a1',500,'2026-11-05'); ctx.goalMove(G(),'resgate','a2',200,'2026-11-06');
const fd=ctx.flowData(per);
ok('fluxo: guardado em metas R$ 500 e resgatado R$ 200; entradas e saídas (receitas/despesas) não mudam', fd.guardado===500 && fd.resgatado===200 && fd.entrou===4000 && fd.saiu===1000);
const svg=nm(ctx.flowSankeySvg(fd));
ok('o diagrama mostra "Guardado em metas" à direita e "Resgatado de metas" à esquerda; a sobra = 4.000 + 200 − 1.000 − 500 = R$ 2.700', />Guardado em metas · R\$ 500,00</.test(svg) && />Resgatado de metas · R\$ 200,00</.test(svg) && />Sobra do período · R\$ 2\.700,00</.test(svg) && /guardados em metas/.test(svg) && !/NaN/.test(svg));
setup(); ok('sem metas movimentadas, o diagrama é o de antes (nada de "Guardado em metas")', !/Guardado em metas/.test(nm(ctx.flowSankeySvg(ctx.flowData(per)))) && ctx.flowData(per).guardado===0);
let bad=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) bad++; }
console.log('\n'+R.length+' verificações,', bad+' falha(s)'); process.exit(bad?1:0);
