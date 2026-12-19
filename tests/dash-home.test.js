/* Dashboard: teto por dia no cartão principal e cartão de saúde financeira. */
const {load}=require('./helpers/extract'); const {JSDOM}=require('jsdom');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-05';
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','daysBetween','fmtDM','fmtCurrency','escapeHtml','rnd2','signClass','monthLabel','cashDate','localISODate','accountStartISO','txCountsForBalance','accountBalance','totalAvailable','earliestTrackedDate','goalDone','summarize','periodSummary','cycleFor','hasCycles','cycleAt','cycleLabel','goalReservePending','dashMetrics','budgetPeriod','manualCashSpent','allowancePeriod','allowanceInfo','dashDayLineHtml','dashHealthHtml'],
  {todayISO:()=>TODAY, todayMonthKey:()=>TODAY.slice(0,7), virtualEntriesBetween:()=>[], Math, Number, String, Object, Array, Set, JSON, Date, parseInt},['MONTH_NAMES']);
const T=(id,o)=>({id,type:'despesa',source:'manual',description:id,category:'Outros',value:10,status:'pago',accountId:'a1',paymentMethod:'PIX',date:'2026-11-02',month:'2026-11',...o});
function base(extra){
  ctx.state={settings:{primeiroDiaMes:20},categories:[],goals:[],debts:[],installments:[],incomes:[],recurring:[],
   accounts:[{id:'a1',name:'Conta Principal',status:'ativa',initialBalance:1780,createdAt:Date.parse('2026-09-03T12:00:00Z')}], cards:[{id:'nb',name:'Nubank',closingDay:4,dueDay:11}],
   transactions:[T('Salário',{type:'receita',value:4100,date:'2026-10-28',month:'2026-10',source:'income'}),T('Transporte',{value:620,date:'2026-10-22',month:'2026-10'}),T('Mercado',{value:600,date:'2026-10-25',month:'2026-10'}),T('Lazer pago',{value:340,date:'2026-11-02'}),
    T('Aluguel',{value:1200,date:'2026-11-10',status:'pendente',source:'recurring'}),T('Fatura Nubank',{value:1240,date:'2026-11-11',status:'pendente',cardId:'nb',source:'installment'}),T('Internet',{value:100,date:'2026-11-12',status:'pendente',source:'recurring'}),
    T('Luz',{value:140,date:'2026-11-14',status:'pendente',source:'recurring'}),T('Academia',{value:360,date:'2026-11-17',status:'pendente',source:'recurring'}),T('Pensão',{type:'receita',value:1100,date:'2026-11-18',status:'pendente',source:'income'}),...(extra||[])]};
}
const nm=x=>x.replace(/\u00a0/g,' ').replace(/\s+/g,' ');
const html=(h)=>{ const d=new JSDOM('<div id="x"></div>').window.document; d.getElementById('x').innerHTML=h; return d; };
// ===== período =====
base(); const cycle={mode:'ciclo',from:'2026-10-20',to:'2026-11-19',label:'Ciclo'}, month={mode:'mes',from:'2026-11-01',to:'2026-11-30',label:'novembro'}, d30={mode:'30d',from:'2026-11-05',to:'2026-12-04',label:'Próximos 30 dias'};
let p=ctx.allowancePeriod(cycle), bp=ctx.budgetPeriod();
ok('período do Dashboard em ciclo = o período do Orçamento (31 dias, hoje é o dia 17, faltam 15)', p.daysTotal===31 && p.dayIndex===17 && p.daysLeft===15 && p.daysLeft===bp.daysLeft && p.dayIndex===bp.dayIndex);
ok('em "mês": novembro tem 30 dias, hoje é o dia 5 e faltam 26 (hoje incluído)', (p=ctx.allowancePeriod(month), p.daysTotal===30 && p.dayIndex===5 && p.daysLeft===26));
ok('em "próximos 30 dias": 30 dias, hoje é o 1º e faltam 30', (p=ctx.allowancePeriod(d30), p.daysTotal===30 && p.dayIndex===1 && p.daysLeft===30));
TODAY='2026-11-19'; ok('no último dia do período falta 1 dia (hoje), nunca zero (não divide por zero)', ctx.allowancePeriod(cycle).daysLeft===1); TODAY='2026-11-05';
// ===== teto por período =====
const m1=ctx.dashMetrics(cycle); let al=ctx.allowanceInfo(ctx.allowancePeriod(cycle), m1), al0=ctx.allowanceInfo();
ok('o teto do Dashboard (ciclo) é IDÊNTICO ao do Orçamento: R$ 1.280 ÷ 15 = R$ 85,33 por dia; mesma sobra de hoje e mesmo "amanhã"', al.perDay===85.33 && al.perDay===al0.perDay && al.leftToday===al0.leftToday && al.tomorrow===al0.tomorrow && al.livre===1280);
const mm=ctx.dashMetrics(month); al=ctx.allowanceInfo(ctx.allowancePeriod(month), mm);
ok('no período "mês" usa o livre DAQUELE período dividido pelos dias que faltam no mês (26)', al.livre===mm.livre && al.perDay===ctx.rnd2(mm.livre/26) && al.per.daysLeft===26);
const m30=ctx.dashMetrics(d30); al=ctx.allowanceInfo(ctx.allowancePeriod(d30), m30);
ok('em "próximos 30 dias": livre ÷ 30', al.perDay===ctx.rnd2(m30.livre/30) && al.per.daysLeft===30);
ok('o Orçamento continua igual sem argumentos (compatível com o que já existia)', ctx.allowanceInfo().perDay===85.33 && ctx.allowanceInfo().per.daysLeft===15);
// ===== linha do teto no cartão principal =====
al=ctx.allowanceInfo(ctx.allowancePeriod(cycle), m1); let d=html(ctx.dashDayLineHtml(al,cycle,m1)); let t=nm(d.body.textContent);
ok('sem gasto hoje: "R$ 85,33 por dia (R$ 1.280,00 ÷ 15 dias, hoje incluído)" e "Hoje: ainda pode gastar R$ 85,33"', /R\$ 85,33 por dia \(R\$ 1\.280,00 ÷ 15 dias, hoje incluído\)/.test(t) && /Hoje: ainda pode gastar R\$ 85,33/.test(t) && !/gasto R\$/.test(t));
ok('a barrinha de hoje começa vazia e verde; o valor por dia é verde', /width:0%/.test(d.querySelector('.dash-bar i').getAttribute('style')) && /var\(--pos\)/.test(d.querySelector('.dash-bar i').getAttribute('style')) && !!d.querySelector('b.pos'));
base([T('Almoço',{value:50,date:'2026-11-05'})]); const m2=ctx.dashMetrics(cycle); al=ctx.allowanceInfo(ctx.allowancePeriod(cycle),m2); t=nm(html(ctx.dashDayLineHtml(al,cycle,m2)).body.textContent); d=html(ctx.dashDayLineHtml(al,cycle,m2));
ok('gastou R$ 50 hoje: ainda pode R$ 35,33, mostra "gasto R$ 50,00 de R$ 85,33" e a barra enche 59%', /ainda pode gastar R\$ 35,33/.test(t) && /gasto R\$ 50,00 de R\$ 85,33/.test(t) && /width:59%/.test(d.querySelector('.dash-bar i').getAttribute('style')));
base([T('Churrasco',{value:150,date:'2026-11-05'})]); const m3=ctx.dashMetrics(cycle); al=ctx.allowanceInfo(ctx.allowancePeriod(cycle),m3); d=html(ctx.dashDayLineHtml(al,cycle,m3)); t=nm(d.body.textContent);
ok('gastou R$ 150 hoje (acima do teto de R$ 85,33): mostra "R$ 64,67 acima do teto", em vermelho, com a barra cheia e vermelha', /R\$ 64,67 acima do teto/.test(t) && !!d.querySelector('.dash-day-today b.neg') && /width:100%/.test(d.querySelector('.dash-bar i').getAttribute('style')) && /var\(--neg\)/.test(d.querySelector('.dash-bar i').getAttribute('style')));
base([T('Viagem',{value:300,date:'2026-11-04'}),T('Jantar',{value:280,date:'2026-11-03'}),T('Bar',{value:200,date:'2026-11-02'})]); const m4=ctx.dashMetrics(cycle); al=ctx.allowanceInfo(ctx.allowancePeriod(cycle),m4); t=nm(html(ctx.dashDayLineHtml(al,cycle,m4)).body.textContent);
ok('ritmo recente alto: avisa "No ritmo dos últimos 7 dias, o livre acaba em dd/mm" (antes do fim do ciclo)', al.runoutDate!==null && /No ritmo dos últimos 7 dias, o livre acaba em \d\d\/\d\d/.test(t));
base([T('Conta grande',{value:2500,date:'2026-11-15',status:'pendente',source:'recurring'})]); const m5=ctx.dashMetrics(cycle); al=ctx.allowanceInfo(ctx.allowancePeriod(cycle),m5); d=html(ctx.dashDayLineHtml(al,cycle,m5));
ok('sem margem (o que vence é maior que o saldo): só diz "Sem margem para gastar até 19/11." em vermelho, sem valor por dia', m5.livre<0 && /Sem margem para gastar até 19\/11\./.test(nm(d.body.textContent)) && !/por dia/.test(d.body.textContent) && !!d.querySelector('.neg'));
// ===== cartão de saúde financeira =====
const item=(key,label,display,status,tip)=>({key,label,display,status,tip:tip||'dica '+key});
const mkInd=(over)=>{ const list=[item('poupanca','Taxa de poupança','38,3%','verde'),item('metas','Guardado em metas','8,3%','amarelo'),item('compromissos','Compromissos fixos','40,0%','verde'),item('essenciais','Gastos essenciais','36,7%','verde'),item('reserva','Reserva (cobertura)','4,2 meses','amarelo'),item('endividamento','Endividamento','1,6 mês','verde'),item('cartao','Uso do limite do cartão','15,0%','verde'),item('variacao','Variação dos gastos','+23,3%','vermelho','Olhe o Comparativo.')]; (over||[]).forEach(([k,v])=>Object.assign(list.find(i=>i.key===k),v));
  const c=(s)=>list.filter(i=>i.status===s).length; return {list,verde:c('verde'),amarelo:c('amarelo'),vermelho:c('vermelho'),sem:c('sem'),worst:list.find(i=>i.status==='vermelho')||list.find(i=>i.status==='amarelo')||null}; };
base(); let ind=mkInd(); d=html(ctx.dashHealthHtml(ind)); t=nm(d.body.textContent);
ok('cartão de saúde: título "Saúde financeira · ciclo atual", "5 de 8 indicadores no caminho · ver todos" e abre Relatórios → Indicadores', /Saúde financeira · ciclo atual/.test(t) && /5 de 8 indicadores no caminho · ver todos/.test(t) && d.querySelector('.dash-health').dataset.goto==='relatorios' && d.querySelector('.dash-health').dataset.sub==='indicadores');
ok('mostra 4 indicadores: poupança, compromissos, reserva e o que mais precisa de atenção (a variação, que é crítica)', [...d.querySelectorAll('.dash-ind .stat-label')].map(e=>e.textContent).join('|')==='Taxa de poupança|Compromissos fixos|Reserva (cobertura)|Variação dos gastos');
ok('cada indicador mostra valor, cor do semáforo e selo ("No caminho", "Atenção", "Crítico")', d.querySelectorAll('.dash-ind.ind-verde').length===2 && d.querySelectorAll('.dash-ind.ind-amarelo').length===1 && d.querySelectorAll('.dash-ind.ind-vermelho').length===1 && /No caminho/.test(t) && /Atenção/.test(t) && /Crítico/.test(t) && /38,3%/.test(t) && /\+23,3%/.test(t));
ok('"Comece por aqui" aponta o pior indicador com a dica', /Comece por aqui: Variação dos gastos\. Olhe o Comparativo\./.test(t));
ind=mkInd([['variacao',{status:'verde',display:'+1,0%'}],['reserva',{status:'verde'}],['metas',{status:'verde'}]]); d=html(ctx.dashHealthHtml(ind));
ok('tudo no caminho: o 4º é o endividamento (não repete) e some o "Comece por aqui"', [...d.querySelectorAll('.dash-ind .stat-label')].map(e=>e.textContent).join('|')==='Taxa de poupança|Compromissos fixos|Reserva (cobertura)|Endividamento' && !/Comece por aqui/.test(d.body.textContent) && /8 de 8 indicadores no caminho/.test(nm(d.body.textContent)));
ind=mkInd([['reserva',{status:'vermelho',display:'1,0 mês',tip:'Construa a reserva.'}]]); d=html(ctx.dashHealthHtml(ind));
ok('se o pior já está entre os 3 fixos (reserva crítica), o 4º é o endividamento e a dica é a da reserva', [...d.querySelectorAll('.dash-ind .stat-label')].map(e=>e.textContent).join('|')==='Taxa de poupança|Compromissos fixos|Reserva (cobertura)|Endividamento' && /Comece por aqui: Reserva \(cobertura\)\. Construa a reserva\./.test(nm(d.body.textContent)));
ind=mkInd(); ind.list.forEach(i=>{i.status='sem'; i.display='—';}); ind.sem=8; ind.verde=0; ind.amarelo=0; ind.vermelho=0; ind.worst=null;
ok('sem nenhum dado ainda: o cartão NÃO aparece (nada de cartão vazio para quem acabou de começar)', ctx.dashHealthHtml(ind)==='');
ind=mkInd([['poupanca',{label:'<b>Poupança</b> & "x"'}]]); ok('nomes são escapados (nada de HTML solto)', !/<b>Poupança<\/b>/.test(ctx.dashHealthHtml(ind)) && /&lt;b&gt;Poupança/.test(ctx.dashHealthHtml(ind)));
let bad=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) bad++; }
console.log('\n'+R.length+' verificações,', bad+' falha(s)'); process.exit(bad?1:0);
