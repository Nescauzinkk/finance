/* Lista de lançamentos: grupos por dia, total do dia, texto de cada linha e as ações disponíveis em cada tipo. */
const {load}=require('./helpers/extract'); const {JSDOM}=require('jsdom');
const R=[]; const ok=(l,v)=>R.push([l,!!v]); const TODAY='2026-12-08';
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','monthKeyOf','monthLabelShort','monthLabel','fmtDate','fmtDM','fmtDayShort','fmtCurrency','escapeHtml','rnd2','signClass','cashDate','txClass','txMoney','paidNote','sourceLabel','groupTxByDay','txDayLabel','txDayNet','txMetaText','lancRowHtml','lancListHtml','emptyState'],
  {todayISO:()=>TODAY, icon:(n)=>`<svg class="ic" data-i="${n}"></svg>`, Math, Number, String, Object, Array, Set, JSON, Date, parseInt},['MONTH_NAMES','WD_SHORT']);
ctx.state={accounts:[{id:'a1',name:'Conta Principal'},{id:'a2',name:'Poupança'}],cards:[],goals:[]};
const T=(o)=>({id:'t'+Math.random().toString(36).slice(2,7),type:'despesa',source:'manual',description:'x',category:'Outros',paymentMethod:'PIX',value:10,status:'pago',accountId:'a1',date:'2026-12-05',month:'2026-12',...o});
const nm=x=>x.replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim(); const dom=(h)=>{ const d=new JSDOM('<div id="x"></div>').window.document; d.getElementById('x').innerHTML=h; return d; };
// ===== agrupamento =====
const L=[T({date:'2026-12-07'}),T({date:'2026-12-07'}),T({date:'2026-12-05'}),T({date:''}),T({date:'2026-12-05'})];
const g=ctx.groupTxByDay(L);
ok('agrupa por dia mantendo a ordem: 07/12 (2), 05/12 (1), sem data (1) e de novo 05/12 (1), porque a lista vem ordenada e só junta os vizinhos', g.length===4 && g.map(x=>x.items.length).join()==='2,1,1,1' && g[2].date==='');
ok('rótulo do dia: no ano atual só "dia, dd/mm"; em outro ano acrescenta o ano; sem data diz "Sem data"', /^\w{3}, 07\/12$/.test(ctx.txDayLabel('2026-12-07')) && /^\w{3}, 07\/12\/2025$/.test(ctx.txDayLabel('2025-12-07')) && ctx.txDayLabel('')==='Sem data');
ok('total do dia: receitas somam, despesas subtraem, transferência e ajuste não entram; centavos exatos (100,10 − 40,05 = 60,05)', ctx.txDayNet([T({type:'receita',value:100.10}),T({value:40.05}),T({type:'transferencia',value:999}),T({type:'ajuste',value:50})])===60.05 && ctx.txDayNet([T({value:30})])===-30 && ctx.txDayNet([T({type:'transferencia',value:5})])===0);
// ===== texto da linha =====
ok('texto de apoio: despesa mostra "Categoria, forma"; sem forma só a categoria; sem categoria "Sem categoria"', ctx.txMetaText(T({category:'Saúde'}))==='Saúde, PIX' && ctx.txMetaText(T({category:'Saúde',paymentMethod:'—'}))==='Saúde' && ctx.txMetaText(T({category:'',paymentMethod:''}))==='Sem categoria');
ok('transferência entre contas, aporte em meta, resgate de meta e ajuste têm textos próprios que dizem de onde e para onde o dinheiro foi', ctx.txMetaText(T({type:'transferencia',accountId:'a1',toAccountId:'a2'}))==='Transferência: de Conta Principal para Poupança' && ctx.txMetaText(T({type:'transferencia',goalId:'g1',accountId:'a1'}))==='Transferência: de Conta Principal para a meta' && ctx.txMetaText(T({type:'transferencia',fromGoalId:'g1',accountId:'',toAccountId:'a2'}))==='Transferência: da meta para Poupança' && ctx.txMetaText(T({type:'ajuste'}))==='Ajuste de saldo');
// ===== linha =====
const row=(o)=>dom(ctx.lancRowHtml(T(o))).querySelector('.tx-row'); const has=(r,sel)=>!!r.querySelector(sel);
let r=row({status:'pendente',date:'2026-12-01',description:'Aluguel'});
ok('despesa pendente com data que já passou: selo "Atrasada" (vermelho), botão "Marcar como pago", menu com editar, duplicar e excluir (sem desfazer)', has(r,'.badge.rust') && /Atrasada/.test(r.textContent) && /Marcar como pago/.test(r.querySelector('[data-mark-paid]').textContent) && has(r,'[data-edit]') && has(r,'[data-dup]') && has(r,'[data-del]') && !has(r,'[data-undo]'));
r=row({status:'pendente',date:'2026-12-20'});
ok('despesa pendente que ainda vai vencer: selo "Pendente" (amarelo), sem "Atrasada"', has(r,'.badge.gold') && /Pendente/.test(r.textContent) && !/Atrasada/.test(r.textContent));
r=row({type:'receita',status:'pendente',date:'2026-12-20',value:500});
ok('receita pendente: botão "Marcar como recebido" e valor positivo em verde com "+"', /Marcar como recebido/.test(r.querySelector('[data-mark-paid]').textContent) && has(r,'.tx-val.pos') && /^\+R\$ 500,00$/.test(nm(r.querySelector('.tx-val').textContent)));
r=row({status:'pago',value:80.5});
ok('despesa paga: selo "Pago" (verde), valor negativo em vermelho com "−", sem botão de pagar e com "Desfazer pagamento" no menu', has(r,'.badge.green') && has(r,'.tx-val.neg') && /^−R\$ 80,50$/.test(nm(r.querySelector('.tx-val').textContent)) && !has(r,'[data-mark-paid]') && has(r,'[data-undo]'));
r=row({type:'transferencia',status:'pendente',date:'2026-12-20',accountId:'a1',toAccountId:'a2'});
ok('transferência pendente: botão "Confirmar" e valor neutro (sem sinal nem cor de receita/despesa)', /Confirmar/.test(r.querySelector('[data-mark-paid]').textContent) && !has(r,'.tx-val.pos') && !has(r,'.tx-val.neg'));
r=row({type:'ajuste',status:'pago',description:'Ajuste de saldo'});
ok('ajuste de saldo: sem editar nem duplicar (só excluir), sem botão de pagar, e o "Desfazer pagamento" não aparece', !has(r,'[data-edit]') && !has(r,'[data-dup]') && !has(r,'[data-mark-paid]') && !has(r,'[data-undo]') && has(r,'[data-del]'));
r=row({source:'recurring',description:'Internet'}); ok('lançamento vindo de conta fixa mostra o selo da origem ao lado do nome', /Recorrente/.test(r.querySelector('.tx-desc .badge.grey').textContent));
r=row({cardId:'nb',date:'2026-12-11',month:'2026-12',purchaseDate:'2026-12-03',status:'pendente'});
ok('compra de cartão mostra "compra em 03/12/2026" (a data real da compra) abaixo da linha', /compra em 03\/12\/2026/.test(r.querySelector('.tx-note').textContent));
r=row({description:'<img src=x onerror=alert(1)> & "oi"',category:'<b>x</b>'});
ok('texto vindo do usuário é escapado (nada de HTML solto na linha)', !r.querySelector('img') && !r.querySelector('.tx-meta b') && /<img src=x/.test(r.querySelector('.tx-desc').textContent));
r=row({}); ok('cada linha leva o id do lançamento e todos os botões de ação apontam para ele', !!r.dataset.id && [...r.querySelectorAll('[data-edit],[data-dup],[data-del],[data-undo]')].every(b=>Object.values(b.dataset).includes(r.dataset.id)));
// ===== lista =====
const lst=dom(ctx.lancListHtml([T({date:'2026-12-07',type:'receita',value:200,description:'a'}),T({date:'2026-12-07',value:50,description:'b'}),T({date:'2026-12-05',value:30,description:'c'})],'dica'));
ok('lista: um cabeçalho por dia com o total do dia (07/12: +R$ 150,00; 05/12: −R$ 30,00) e as linhas dentro do respectivo grupo', lst.querySelectorAll('.tx-group').length===2 && /\+R\$ 150,00/.test(nm(lst.querySelectorAll('.tx-day')[0].textContent)) && /−R\$ 30,00/.test(nm(lst.querySelectorAll('.tx-day')[1].textContent)) && lst.querySelectorAll('.tx-group')[0].querySelectorAll('.tx-row').length===2 && !lst.querySelector('table'));
ok('dia em que receita e despesa se anulam não mostra total (nada de "R$ 0,00" solto)', !dom(ctx.lancListHtml([T({type:'receita',value:10}),T({value:10})],'')).querySelector('.tx-day-sum'));
const vz=dom(ctx.lancListHtml([],'Tente outro período.'));
ok('lista vazia: mostra o aviso "Nenhum lançamento encontrado" com a dica, sem linhas', /Nenhum lançamento encontrado/.test(vz.body.textContent) && /Tente outro período\./.test(vz.body.textContent) && !vz.querySelector('.tx-row'));
let bad=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) bad++; }
console.log('\n'+R.length+' verificações,', bad+' falha(s)'); process.exit(bad?1:0);
