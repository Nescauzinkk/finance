/* Indicadores gerenciais: contas, semáforos nas fronteiras, ciclo passado x previsto, casos sem dados e a tela. */
const {load}=require('./helpers/extract'); const {JSDOM}=require('jsdom');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-12';
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','fmtDM','fmtDate','fmtCurrency','escapeHtml','monthLabel','monthLabelShort','cashDate','summarize','periodSummary','cycleFor','hasCycles','cycleAt','cycleLabel','cycleShort','cycleOptions','rnd2','signClass','categoryEssential','localISODate','accountStartISO','txCountsForBalance','accountBalance','totalAvailable','earliestTrackedDate','installmentsPaidCount','parcelasFuturas','dashPatrimonio','cardUsed','indStatus','cycleFlow','indicatorsFor','indHistory','renderIndicadores'],
  {todayISO:()=>TODAY, todayMonthKey:()=>TODAY.slice(0,7), virtualEntriesBetween:()=>[], parseInt, Math, Number, String, Object, Array, Set, JSON, Date},['MONTH_NAMES','IND_RULES','indOffset']);
const created=Date.parse('2026-09-03T12:00:00Z');
const mk=(o)=>({type:'despesa',source:'manual',status:'pago',value:10,description:'x',category:'Lazer',accountId:'a1',paymentMethod:'PIX',...o,month:(o.date||'').slice(0,7)});
const cat=(name,essential,type)=>({id:name,name,type:type||'despesa',essential:!!essential,status:'ativa'});
function setup(opts){
  opts=opts||{};
  ctx.state={settings:{primeiroDiaMes:opts.sd===undefined?20:opts.sd},
    categories:opts.noEssential? [cat('Casa'),cat('Mercado'),cat('Lazer'),cat('Salário',false,'receita')] : [cat('Casa',1),cat('Mercado',1),cat('Transporte',1),cat('Lazer'),cat('Dívidas'),cat('Salário',false,'receita')],
    accounts:[{id:'a1',name:'Conta Principal',status:'ativa',initialBalance:3000,createdAt:created}],
    goals:[{id:'g1',name:'Reserva',targetValue:20000,currentValue:9000,contributions:[]},{id:'g2',name:'Viagem',targetValue:5000,currentValue:1000,contributions:[]}],
    cards: opts.noLimit? [{id:'nb',name:'Nubank',closingDay:4,dueDay:11}] : [{id:'nb',name:'Nubank',closingDay:4,dueDay:11,limit:2000}],
    debts:[{id:'d1',name:'Carro',count:10,installmentValue:800}], installments:[{id:'i1',name:'TV',count:5,installmentValue:300,cardId:'nb'}], incomes:[], recurring:[],
    transactions: opts.empty? [] : [
      // ciclo atual 20/10 a 19/11 (em andamento): previsto
      mk({type:'receita',category:'Salário',description:'Salário',value:5000,date:'2026-10-28'}), mk({type:'receita',category:'Salário',description:'Freela',value:1000,date:'2026-11-18',status:'pendente'}),
      mk({category:'Casa',source:'recurring',value:1200,date:'2026-11-10'}), mk({category:'Casa',source:'recurring',value:100,date:'2026-11-15',status:'pendente'}),
      mk({category:'Lazer',source:'installment',sourceId:'i1',cardId:'nb',value:300,date:'2026-11-11',status:'pendente'}),
      mk({category:'Dívidas',source:'debt',sourceId:'d1',value:800,date:'2026-11-14',status:'pendente'}),
      mk({category:'Mercado',value:600,date:'2026-11-05'}), mk({category:'Transporte',value:300,date:'2026-11-06'}), mk({category:'Lazer',value:400,date:'2026-11-07'}),
      mk({type:'transferencia',category:'Metas',goalId:'g1',value:500,date:'2026-11-08',forceCount:true}),
      // ciclo -1 (20/09 a 19/10): realizado
      mk({type:'receita',category:'Salário',value:5000,date:'2026-09-28'}), mk({category:'Casa',source:'recurring',value:1100,date:'2026-10-05'}), mk({category:'Mercado',value:700,date:'2026-10-10'}), mk({category:'Lazer',value:1200,date:'2026-10-12'}),
      mk({category:'Lazer',value:999,date:'2026-10-15',status:'pendente'}),     // atrasada: NÃO conta num ciclo que já acabou
      // ciclos -2 e -3
      mk({type:'receita',category:'Salário',value:5000,date:'2026-09-05'}), mk({category:'Casa',source:'recurring',value:1100,date:'2026-09-05'}), mk({category:'Mercado',value:900,date:'2026-09-12'}),
      mk({type:'receita',category:'Salário',value:5000,date:'2026-08-05'}), mk({category:'Casa',source:'recurring',value:1100,date:'2026-08-05'}), mk({category:'Mercado',value:1100,date:'2026-08-10'})]};
}
setup(); let I=ctx.indicatorsFor(0); const by=(k)=>I.list.find(i=>i.key===k);
// ===== o fluxo do ciclo =====
const f=I.f;
ok('ciclo atual (em andamento) é PREVISTO: receitas 6.000 (5.000 recebidos + 1.000 a receber) e despesas 3.700 (pagas e pendentes)', f.past===false && f.rec===6000 && f.des===3700);
ok('compromissos fixos 2.400 (conta fixa 1.200 + 100, parcela 300, dívida 800); dívidas e parcelas 1.100; essenciais 2.200; guardado em metas 500', f.compromissos===2400 && f.dividas===1100 && f.essenciais===2200 && f.guardado===500);
ok('o aporte em meta NÃO é despesa (despesas continuam 3.700)', f.des===3700);
// ===== os 8 indicadores =====
ok('são 8 indicadores, na ordem: poupança, metas, compromissos, essenciais, reserva, endividamento, cartão, variação', I.list.map(i=>i.key).join()==='poupanca,metas,compromissos,essenciais,reserva,endividamento,cartao,variacao');
ok('TAXA DE POUPANÇA: (6.000 − 3.700) ÷ 6.000 = 38,3% → no caminho; "sobram cerca de R$ 38 de cada R$ 100"', by('poupanca').value===38.33 && by('poupanca').display==='38,3%' && by('poupanca').status==='verde' && /R\$ 38 de cada R\$ 100/.test(by('poupanca').explain));
ok('GUARDADO EM METAS: 500 ÷ 6.000 = 8,3% → atenção (entre 5% e 10%)', by('metas').value===8.33 && by('metas').status==='amarelo');
ok('COMPROMISSOS: 2.400 ÷ 6.000 = 40,0% → no caminho; o texto traz o ponto de equilíbrio (R$ 2.400) e a folga (R$ 3.600)', by('compromissos').value===40 && by('compromissos').status==='verde' && /ponto de equilíbrio/.test(by('compromissos').explain) && /2\.400,00/.test(by('compromissos').explain.replace(/\u00a0/g,' ')) && /3\.600,00/.test(by('compromissos').explain.replace(/\u00a0/g,' ')));
ok('ESSENCIAIS: 2.200 ÷ 6.000 = 36,7% → no caminho', by('essenciais').value===36.67 && by('essenciais').status==='verde');
ok('RESERVA: gasto essencial médio dos 3 ciclos anteriores = (1.800 + 2.000 + 2.200) ÷ 3 = 2.000; cobertura = (contas + metas de 10.000) ÷ 2.000', I.essMed===2000 && by('reserva').value===ctx.rnd2((ctx.totalAvailable()+10000)/2000) && I.reserva===by('reserva').value);
const pat=ctx.dashPatrimonio(6000);
ok('ENDIVIDAMENTO: (dívidas + parcelas que faltam) ÷ renda do ciclo, em meses de renda', by('endividamento').value===ctx.rnd2(pat.passivos/6000) && pat.passivos>0 && by('endividamento').status===ctx.indStatus('endividamento',by('endividamento').value));
ok('CARTÃO: o que está comprometido ÷ limite de R$ 2.000', by('cartao').value===ctx.rnd2(ctx.cardUsed('nb')/2000*100) && by('cartao').value>0 && by('cartao').status===ctx.indStatus('cartao',by('cartao').value));
ok('VARIAÇÃO DOS GASTOS: (3.700 − 3.000 do ciclo anterior) ÷ 3.000 = +23,3% → crítico (a despesa pendente atrasada do ciclo anterior NÃO conta nele)', by('variacao').value===23.33 && by('variacao').display==='+23,3%' && by('variacao').status==='vermelho' && I.prev.des===3000 && I.prev.past===true);
ok('placar: contagem de verdes, atenção e críticos bate com a lista; "comece por aqui" é o primeiro crítico', I.verde+I.amarelo+I.vermelho+I.sem===8 && I.vermelho>=1 && I.worst.status==='vermelho' && I.worst.key===I.list.find(i=>i.status==='vermelho').key);
// ===== fronteiras do semáforo =====
const st=ctx.indStatus;
ok('semáforo "alto é bom" (poupança: 20 / 10): 20 verde, 19,99 atenção, 10 atenção, 9,99 crítico, negativo crítico', st('poupanca',20)==='verde' && st('poupanca',19.99)==='amarelo' && st('poupanca',10)==='amarelo' && st('poupanca',9.99)==='vermelho' && st('poupanca',-5)==='vermelho');
ok('semáforo "baixo é bom" (compromissos: 50 / 70): 50 verde, 50,01 atenção, 70 atenção, 70,01 crítico', st('compromissos',50)==='verde' && st('compromissos',50.01)==='amarelo' && st('compromissos',70)==='amarelo' && st('compromissos',70.01)==='vermelho');
ok('reserva (6 / 3 meses): 6 verde, 3 atenção, 2,99 crítico; cartão (30 / 60); essenciais (50 / 60); endividamento (6 / 12); variação (5 / 15); metas (10 / 5)', st('reserva',6)==='verde' && st('reserva',3)==='amarelo' && st('reserva',2.99)==='vermelho' && st('cartao',30)==='verde' && st('cartao',60.01)==='vermelho' && st('essenciais',60)==='amarelo' && st('endividamento',12)==='amarelo' && st('endividamento',12.1)==='vermelho' && st('variacao',-20)==='verde' && st('variacao',15.1)==='vermelho' && st('metas',10)==='verde' && st('metas',4.9)==='vermelho');
ok('sem valor (nulo, indefinido ou NaN) é "sem dados", nunca verde por engano', ['poupanca','reserva','cartao'].every(k=>st(k,null)==='sem' && st(k,undefined)==='sem' && st(k,NaN)==='sem'));
// ===== ciclo que já acabou: só o realizado =====
I=ctx.indicatorsFor(-1); const p=I.f;
ok('ciclo ANTERIOR (já acabou): usa só o REALIZADO — despesas 3.000 e receitas 5.000; a pendente atrasada de R$ 999 fica de fora', p.past===true && p.des===3000 && p.rec===5000);
ok('poupança do ciclo anterior = (5.000 − 3.000) ÷ 5.000 = 40,0%', I.list.find(i=>i.key==='poupanca').value===40);
// ===== sem dados =====
setup({empty:true}); I=ctx.indicatorsFor(0);
ok('sem nenhum lançamento: poupança, metas, compromissos, essenciais, endividamento e variação ficam "sem dados" (—) com explicação, sem NaN', ['poupanca','metas','compromissos','essenciais','endividamento','variacao'].every(k=>I.list.find(i=>i.key===k).status==='sem' && I.list.find(i=>i.key===k).display==='—') && !/NaN|undefined|Infinity/.test(JSON.stringify(I.list.map(i=>[i.display,i.explain,i.formula]))));
ok('sem gasto essencial para estimar, a reserva avisa o que fazer (e não quebra)', by('reserva').status==='sem' && /Marque as categorias essenciais/.test(by('reserva').explain));
setup({noEssential:true}); I=ctx.indicatorsFor(0);
ok('nenhuma categoria marcada como essencial: o indicador de essenciais não finge 0% verde, fica "sem dados" e orienta', by('essenciais').status==='sem' && /Marque as categorias essenciais/.test(by('essenciais').explain));
setup({noLimit:true}); I=ctx.indicatorsFor(0);
ok('cartão sem limite cadastrado: "sem dados" com a explicação certa', by('cartao').status==='sem' && /Nenhum cartão com limite/.test(by('cartao').explain));
setup(); I=ctx.indicatorsFor(3);
ok('ciclo futuro sem receitas: percentuais ficam "sem dados" (não divide por zero)', ctx.indicatorsFor(3).list.find(i=>i.key==='poupanca').status==='sem' && ctx.indicatorsFor(3).list.find(i=>i.key==='compromissos').value===null);
setup({sd:1}); I=ctx.indicatorsFor(0);
ok('mês começando no dia 1: usa "mês" e "meses" nos textos', /mês/.test(JSON.stringify(I.list.map(i=>i.explain+i.meta+i.display))) && !/ciclo/.test(JSON.stringify(I.list.map(i=>i.display+i.explain))));
// ===== histórico =====
setup(); const h=ctx.indHistory(0);
ok('histórico: 6 ciclos terminando no atual, com poupança, compromissos e essenciais; o último é o atual (38,3% / 40,0% / 36,7%)', h.labels.length===6 && h.poupanca.length===6 && h.poupanca[5]===38.33 && h.compromissos[5]===40 && h.essenciais[5]===36.67);
ok('histórico do ciclo -1 (5.000 de renda, 1.800 de essenciais = 36,0%); ciclos sem receita viram lacuna (null), nunca zero', h.essenciais[4]===36 && h.poupanca[4]===40 && ctx.indHistory(6).poupanca.every(v=>v===null));
// ===== tela =====
setup(); const dom=new JSDOM('<div id="x"></div>'); const d=dom.window.document; d.getElementById('x').innerHTML=ctx.renderIndicadores(); const nm=(e)=>e.textContent.replace(/\u00a0/g,' ').replace(/\s+/g,' ');
const cards=[...d.querySelectorAll('.ind-card')];
ok('a tela tem 8 cartões, cada um com valor, selo, explicação, meta e "como é calculado"', cards.length===8 && cards.every(c=>c.querySelector('.ind-val') && c.querySelector('.badge') && c.querySelector('.ind-meta') && c.querySelector('details.ind-formula summary')));
ok('selos e cores acompanham o status (poupança "No caminho"/verde, variação "Crítico"/vermelho)', cards[0].classList.contains('ind-verde') && /No caminho/.test(nm(cards[0])) && cards[7].classList.contains('ind-vermelho') && /Crítico/.test(nm(cards[7])) && cards[1].classList.contains('ind-amarelo') && /Atenção/.test(nm(cards[1])));
ok('aviso de que o ciclo em andamento é PREVISTO; seletor de ciclo; gráfico de evolução; "comece por aqui"', /ainda não acabou: os valores são previstos/.test(nm(d.body)) && !!d.querySelector('#ind-cycle') && !!d.querySelector('#chart-ind-hist') && /Comece por aqui/.test(nm(d.body)));
ok('nada de NaN, undefined ou Infinity na tela', !/NaN|undefined|Infinity/.test(d.body.innerHTML));
dom.window.document.getElementById('x').innerHTML=''; ctx.state.transactions=[]; d.getElementById('x').innerHTML=ctx.renderIndicadores();
ok('tela sem dados: continua com 8 cartões "Sem dados" e sem erro', d.querySelectorAll('.ind-card').length===8 && /Sem dados/.test(nm(d.body)) && !/NaN|undefined|Infinity/.test(d.body.innerHTML));
let bad=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) bad++; }
console.log('\n'+R.length+' verificações,', bad+' falha(s)'); process.exit(bad?1:0);
