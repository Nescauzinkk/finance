/* Dashboard: teto por dia no cartão principal e cartão de saúde financeira. */
const {load}=require('./helpers/extract'); const {JSDOM}=require('jsdom');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-05';
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','daysBetween','fmtDM','fmtCurrency','escapeHtml','rnd2','signClass','monthLabel','cashDate','localISODate','accountStartISO','txCountsForBalance','accountBalance','totalAvailable','earliestTrackedDate','goalDone','summarize','periodSummary','cycleFor','hasCycles','cycleAt','cycleLabel','goalReservePending','dashMetrics','budgetPeriod','manualCashSpent','allowancePeriod','allowanceInfo','heroCopy','reguaData','rgTipHtml','reguaHtml','dashFiguresHtml','dashAttentionHtml','fmtDayShort','dashHealthHtml'],
  {todayISO:()=>TODAY, todayMonthKey:()=>TODAY.slice(0,7), virtualEntriesBetween:()=>[], icon:()=>'<svg class="ic"></svg>', Math, Number, String, Object, Array, Set, JSON, Date, parseInt},['MONTH_NAMES','WD_SHORT']);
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
// ===== frase de hoje =====
const pf=(spent)=>{ base(spent? [T('Gasto do dia',{value:spent,date:TODAY})] : []); const m=ctx.dashMetrics(cycle); const al=ctx.allowanceInfo(ctx.allowancePeriod(cycle),m); return {m,al,h:ctx.heroCopy(al,m,cycle)}; };
let r=pf(0);
ok('sem gasto hoje: "Hoje você pode gastar R$ 85,33" e explica o teto (R$ 1.280,00 livres divididos em 15 dias)', r.h.tone==='pos' && r.h.pre==='Hoje você pode gastar ' && nm(r.h.amount)==='R$ 85,33' && r.h.post==='' && nm(r.h.sub)==='Esse é o teto de hoje: R$ 1.280,00 livres divididos em 15 dias.');
r=pf(50);
ok('gastou R$ 50: "Hoje você ainda pode gastar R$ 35,33" e conta o que já foi gasto', r.h.tone==='pos' && r.h.pre==='Hoje você ainda pode gastar ' && nm(r.h.amount)==='R$ 35,33' && nm(r.h.sub)==='O teto de hoje é R$ 85,33 e você já gastou R$ 50,00.');
r=pf(150);
ok('gastou R$ 150 (passou do teto): "Hoje você passou R$ 64,67 do teto", em tom negativo', r.h.tone==='neg' && r.h.pre==='Hoje você passou ' && nm(r.h.amount)==='R$ 64,67' && r.h.post===' do teto' && nm(r.h.sub)==='O teto de hoje era R$ 85,33 e você gastou R$ 150,00.');
base([T('Conta grande',{value:2500,date:'2026-11-15',status:'pendente',source:'recurring'})]); let mm5=ctx.dashMetrics(cycle); let h5=ctx.heroCopy(ctx.allowanceInfo(ctx.allowancePeriod(cycle),mm5),mm5,cycle);
ok('sem margem (o que vence passa do saldo): "Sem margem para gastar até 19/11" e diz quanto falta, sem inventar valor por dia', h5.tone==='neg' && h5.pre==='Sem margem para gastar até ' && h5.amount==='19/11' && /passa do seu saldo em R\$\s[\d.,]+/.test(nm(h5.sub)) && mm5.livre<0);
TODAY='2026-11-19'; r=pf(0); ok('no último dia, "1 dia" no singular: "livres divididos em 1 dia"', /divididos em 1 dia\./.test(nm(r.h.sub))); TODAY='2026-11-05';
// ===== régua do ciclo =====
base(); let m1b=ctx.dashMetrics(cycle), s1=ctx.periodSummary(cycle), alb=ctx.allowanceInfo(ctx.allowancePeriod(cycle),m1b), rg=ctx.reguaData(cycle,alb,s1);
ok('régua: uma coluna por dia do ciclo (31), hoje é a 17ª, os 14 seguintes ainda não chegaram; o teto de referência é R$ 85,33', rg.days.length===31 && rg.days[0].date==='2026-10-20' && rg.days[30].date==='2026-11-19' && rg.days.findIndex(d=>d.today)===16 && rg.days.filter(d=>d.future).length===14 && rg.teto===85.33);
const st=(date)=>rg.days.find(d=>d.date===date).state;
ok('estado de cada dia: 22/10 (R$ 620), 25/10 (R$ 600) e 02/11 (R$ 340) passaram do teto; os outros dias passados e hoje não tiveram gasto do dia a dia; o futuro fica "ainda não chegou"', st('2026-10-22')==='over' && st('2026-10-25')==='over' && st('2026-11-02')==='over' && st('2026-10-21')==='zero' && st('2026-11-05')==='zero' && st('2026-11-06')==='future' && rg.acima===3 && rg.dentro===14);
ok('o gasto de cartão e as contas NÃO entram como "gasto do dia": só o que saiu do bolso no dia a dia (a fatura de R$ 1.240 e o aluguel não pintam barra)', rg.days.find(d=>d.date==='2026-11-10').spent===0 && rg.days.find(d=>d.date==='2026-11-11').spent===0 && rg.days.find(d=>d.date==='2026-11-02').spent===340);
const bl=(date)=>rg.days.find(d=>d.date===date);
ok('contas que vencem: aluguel 10/11 (R$ 1.200), fatura 11/11 (R$ 1.240), internet 12/11, luz 14/11, academia 17/11; o marcador cresce com o valor (R$ 1.240 = 18 px, R$ 100 = 6 px) e os dias sem conta não têm marcador', bl('2026-11-10').billTotal===1200 && bl('2026-11-11').billTotal===1240 && bl('2026-11-12').billTotal===100 && bl('2026-11-14').billTotal===140 && bl('2026-11-17').billTotal===360 && bl('2026-11-11').bh>=bl('2026-11-10').bh && bl('2026-11-11').bh===18 && bl('2026-11-12').bh===6 && bl('2026-11-12').bh<bl('2026-11-10').bh && bl('2026-11-13').bh===0);
ok('altura das barras proporcional ao gasto: a maior (R$ 620) ocupa 92,6% e a de R$ 340 ocupa 50,8%; dia sem gasto não tem barra', bl('2026-10-22').h===92.6 && bl('2026-11-02').h===50.8 && bl('2026-10-21').h===0);
ok('texto de acessibilidade da régua resume o ciclo ("Dos 17 dias que já passaram, 14 ficaram dentro do teto e 3 passaram")', rg.aria==='Régua do ciclo: 31 dias. Dos 17 dias que já passaram, 14 ficaram dentro do teto e 3 passaram.' && /\(hoje\)/.test(bl('2026-11-05').aria) && /gastou R\$\s340,00, acima do teto/.test(nm(bl('2026-11-02').aria)) && /contas a vencer R\$\s1\.200,00/.test(nm(bl('2026-11-10').aria)));
base([T('Almoço',{value:50,date:'2026-11-05'})]); let mx=ctx.dashMetrics(cycle); rg=ctx.reguaData(cycle,ctx.allowanceInfo(ctx.allowancePeriod(cycle),mx),ctx.periodSummary(cycle));
ok('hoje com gasto dentro do teto (R$ 50 de R$ 85,33) fica "dentro" (verde); com R$ 150 fica "acima" (vermelho)', rg.days.find(d=>d.today).state==='in' && (base([T('Churrasco',{value:150,date:'2026-11-05'})]), mx=ctx.dashMetrics(cycle), ctx.reguaData(cycle,ctx.allowanceInfo(ctx.allowancePeriod(cycle),mx),ctx.periodSummary(cycle)).days.find(d=>d.today).state==='over'));
base([T('Conta grande',{value:2500,date:'2026-11-15',status:'pendente',source:'recurring'}),T('Pastel',{value:12,date:'2026-11-04'})]); mx=ctx.dashMetrics(cycle); rg=ctx.reguaData(cycle,ctx.allowanceInfo(ctx.allowancePeriod(cycle),mx),ctx.periodSummary(cycle));
ok('sem margem (teto 0): qualquer gasto do dia a dia é "acima", dias sem gasto continuam sem barra e a linha do teto não é desenhada', rg.teto===0 && rg.days.find(d=>d.date==='2026-11-04').state==='over' && rg.days.find(d=>d.date==='2026-11-03').state==='zero' && !/rg-ceiling/.test(ctx.reguaHtml(rg,false)));
base(); const r30=(()=>{ const m=ctx.dashMetrics(d30), s=ctx.periodSummary(d30); return ctx.reguaData(d30,ctx.allowanceInfo(ctx.allowancePeriod(d30),m),s); })();
ok('período "próximos 30 dias": 30 colunas; só o primeiro (hoje) já aconteceu e os outros 29 são futuros', r30.days.length===30 && r30.days.filter(d=>!d.future).length===1 && r30.days[0].today);
base(); mx=ctx.dashMetrics(cycle); rg=ctx.reguaData(cycle,ctx.allowanceInfo(ctx.allowancePeriod(cycle),mx),ctx.periodSummary(cycle)); let hd=html(ctx.reguaHtml(rg,true)); const cols=[...hd.querySelectorAll('.rg-day')];
ok('HTML da régua: 31 botões (acessíveis, cada um com descrição), hoje marcado com aria-current, barras só nos dias que já aconteceram (17), 5 marcadores de conta, linha do teto rotulada e animação ligada', cols.length===31 && cols.every(c=>c.getAttribute('aria-label')) && cols.filter(c=>c.getAttribute('aria-current')==='date').length===1 && cols[16].classList.contains('today') && hd.querySelectorAll('.rg-bar').length===17 && hd.querySelectorAll('.rg-bill').length===5 && /teto R\$ 85,33/.test(nm(hd.querySelector('.rg-ceiling').textContent)) && !!hd.querySelector('.rg.rg-animate') && !html(ctx.reguaHtml(rg,false)).querySelector('.rg-animate'));
ok('eixo da régua: datas das pontas e "hoje" no meio (20/10, hoje, 19/11)', (()=>{ const ax=nm(hd.querySelector('.rg-axis').textContent); return /20\/10/.test(ax) && /hoje/.test(ax) && /19\/11/.test(ax); })());
TODAY='2026-10-20'; base(); mx=ctx.dashMetrics(cycle); rg=ctx.reguaData(cycle,ctx.allowanceInfo(ctx.allowancePeriod(cycle),mx),ctx.periodSummary(cycle)); hd=html(ctx.reguaHtml(rg,false));
ok('hoje no PRIMEIRO dia: o rótulo vira "hoje, 20/10", alinhado à esquerda, e a data da ponta não aparece duas vezes', /hoje, 20\/10/.test(nm(hd.querySelector('.rg-axis').textContent)) && hd.querySelector('.rg-today-l').classList.contains('start') && (nm(hd.querySelector('.rg-axis').textContent).match(/20\/10/g)||[]).length===1);
TODAY='2026-11-19'; base(); mx=ctx.dashMetrics(cycle); rg=ctx.reguaData(cycle,ctx.allowanceInfo(ctx.allowancePeriod(cycle),mx),ctx.periodSummary(cycle)); hd=html(ctx.reguaHtml(rg,false));
ok('hoje no ÚLTIMO dia: "hoje, 19/11" alinhado à direita, sem repetir a data final', /hoje, 19\/11/.test(nm(hd.querySelector('.rg-axis').textContent)) && hd.querySelector('.rg-today-l').classList.contains('end') && (nm(hd.querySelector('.rg-axis').textContent).match(/19\/11/g)||[]).length===1);
TODAY='2026-11-05'; base(); mx=ctx.dashMetrics(cycle); rg=ctx.reguaData(cycle,ctx.allowanceInfo(ctx.allowancePeriod(cycle),mx),ctx.periodSummary(cycle));
let tip=html(ctx.rgTipHtml(rg.days.find(d=>d.date==='2026-11-02'),rg.teto)).body; let tipT=nm(tip.textContent);
ok('dica de um dia que passou do teto: "Gastou R$ 340,00, R$ 254,67 acima do teto" e "Clique para abrir o dia"', /Gastou R\$ 340,00, R\$ 254,67 acima do teto/.test(tipT) && /Clique para abrir o dia/.test(tipT) && !!tip.querySelector('.neg'));
tip=html(ctx.rgTipHtml(rg.days.find(d=>d.date==='2026-11-11'),rg.teto)).body; tipT=nm(tip.textContent);
ok('dica de um dia com conta (fatura de R$ 1.240): lista "Contas do dia" com nome e valor; dia futuro diz "Ainda não chegou"', /Contas do dia/.test(tipT) && /Fatura Nubank\s*R\$ 1\.240,00/.test(tipT) && /Ainda não chegou/.test(tipT));
// ===== três cifras =====
base(); mx=ctx.dashMetrics(cycle); const sx=ctx.periodSummary(cycle); hd=html(ctx.dashFiguresHtml(cycle,mx,ctx.rnd2(sx.plannedReceitas-sx.plannedDespesas),sx,['Conta Principal','Poupança'])); const figs=[...hd.querySelectorAll('.dash-fig')];
ok('três cifras clicáveis: saldo em contas (abre Contas), a pagar até 19/11 (abre o Dia a dia) e sobra prevista (abre o Fluxo), cada uma com a sua explicação', figs.length===3 && figs.map(f=>f.dataset.goto+':'+(f.dataset.sub||'')).join()==='contas:,planejamento:dia,planejamento:fluxo' && /Saldo em contas/.test(figs[0].textContent) && /Conta Principal e Poupança/.test(figs[0].textContent) && /A pagar até 19\/11/.test(figs[1].textContent) && /pendentes?/.test(figs[1].textContent) && /Sobra prevista/.test(figs[2].textContent) && /menos despesas de/.test(figs[2].textContent));
// ===== atenção =====
const A=(sev,msg)=>({sev,msg});
hd=html(ctx.dashAttentionHtml({atrasadoCount:11,atrasado:6419.9},[A('gold','Gold um.'),A('rust','Rust um.'),A('gold','Gold dois.'),A('rust','Rust dois.')])); let rows=[...hd.querySelectorAll('.attn-row')];
ok('Atenção: as 11 contas atrasadas viram UM aviso agrupado (R$ 6.419,90) com o botão "Revisar" para o Dia a dia; depois os alertas, graves primeiro; só 3 à vista e "Mais 2 avisos" recolhido', nm(rows[0].textContent).startsWith('11 contas atrasadas somam R$ 6.419,90 e não entram no cálculo do teto.') && rows[0].querySelector('button').dataset.goto==='planejamento' && rows[0].querySelector('button').dataset.sub==='dia' && /Rust um\./.test(rows[1].textContent) && /Rust dois\./.test(rows[2].textContent) && hd.querySelectorAll('.dash-attn > .attn-row').length===3 && /Mais 2 avisos/.test(nm(hd.querySelector('.attn-more summary').textContent)) && rows.length===5);
hd=html(ctx.dashAttentionHtml({atrasadoCount:1,atrasado:10},[]));
ok('uma só conta atrasada: texto no singular ("1 conta atrasada soma R$ 10,00 e não entra no cálculo do teto.")', nm(hd.querySelector('.attn-row').textContent).startsWith('1 conta atrasada soma R$ 10,00 e não entra no cálculo do teto.') && !hd.querySelector('.attn-more'));
hd=html(ctx.dashAttentionHtml({atrasadoCount:0,atrasado:0},[]));
ok('sem nenhum aviso: uma linha calma "Tudo em dia. Nenhum aviso agora." (sem cartão vazio)', /Tudo em dia\. Nenhum aviso agora\./.test(nm(hd.body.textContent)) && !hd.querySelector('.attn-row') && !hd.querySelector('.dash-attn'));
hd=html(ctx.dashAttentionHtml({atrasadoCount:0,atrasado:0},[A('gold','Só um.')]));
ok('alertas sem ação não mostram botão; o aviso de atraso é o único com "Revisar"', hd.querySelectorAll('.attn-row button').length===0 && /Só um\./.test(hd.body.textContent));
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
