/* Editar lançamento no formato novo: conversão do formulário, validações e o efeito real de cada mudança. */
const {load}=require('./helpers/extract');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-05', n=0; const toasts=[];
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','monthKeyOf','firstInvoiceMonth','invoiceDueDate','cardInvoiceFor','closingDateOf','invoiceMonthFromDue','isInvoiceClosed','openInvoiceMonthFrom','monthLabel','fmtDate','fmtDM','fmtCurrency','rnd2','cashDate','localISODate','accountStartISO','txCountsForBalance','accountBalance','totalAvailable','earliestTrackedDate','instDate','autoPaidCountInst','installmentsPaidCount','commitLanc','createCardPurchase','saveNewExpense','editValuesFrom'],
  {todayISO:()=>TODAY, todayMonthKey:()=>TODAY.slice(0,7), uid:()=>'u'+(n++), defaultAccountId:()=>'a1', showToast:(m)=>toasts.push(m), saveState:()=>{}, renderAll:()=>{}, materializeAll:()=>{}, Math, Number, String, Object, Array, Set, JSON, Date, parseInt, console},['MONTH_NAMES']);
const created=Date.parse('2026-09-03T12:00:00Z');
function setup(cardExtra){
  n=0; toasts.length=0;
  ctx.state={settings:{primeiroDiaMes:20},categories:[{name:'Cartão',type:'despesa'}],goals:[],debts:[],incomes:[],recurring:[],installments:[],transactions:[],
   accounts:[{id:'a1',name:'Conta Principal',status:'ativa',initialBalance:1000,createdAt:created},{id:'a2',name:'Poupança',status:'ativa',initialBalance:500,createdAt:created}],
   cards:[{id:'nb',name:'Nubank',closingDay:4,dueDay:11,limit:5000,...(cardExtra||{})}]};
}
const bal=(id)=>ctx.accountBalance(id), tx=()=>ctx.state.transactions;
const RAW=(o)=>({type:'despesa',status:'pago',description:'Café',value:12.34,category:'Alimentação',how:'conta',accountId:'a1',toAccountId:'',paymentMethod:'PIX',cardId:'nb',date:'2026-11-05',paidAt:'',note:'',...o});
const T0=(o)=>({id:'x',type:'despesa',source:'manual',description:'Café',value:10,date:'2026-11-05',status:'pago',accountId:'a1',paymentMethod:'PIX',category:'Outros',...o});
setup();
// ===== conversão do formulário =====
let r=ctx.editValuesFrom(RAW({status:'pago',paidAt:'2026-11-04',paymentMethod:'Débito',note:'obs'}),T0());
ok('despesa da CONTA: sem cartão, sem data de compra, forma escolhida, "pago em" mantido, observação mantida', r.ok && r.v.type==='despesa' && r.v.cardId==='' && r.v.purchaseDate==='' && r.v.paymentMethod==='Débito' && r.v.paidAt==='2026-11-04' && r.v.note==='obs' && r.v.toAccountId==='' && r.v.value===12.34);
ok('situação "pendente" apaga o "pago em" (não fica data de pagamento de algo que não foi pago)', ctx.editValuesFrom(RAW({status:'pendente',paidAt:'2026-11-04'}),T0()).v.paidAt==='');
r=ctx.editValuesFrom(RAW({how:'cartao',cardId:'nb'}),T0());
ok('despesa no CARTÃO: cartão escolhido, forma "Crédito", e a data da compra fica por conta do commitLanc (não é sobrescrita)', r.ok && r.v.cardId==='nb' && r.v.paymentMethod==='Crédito' && !('purchaseDate' in r.v));
ok('receita ignora o cartão (mesmo que o campo escondido ainda tenha valor) e guarda a forma', (r=ctx.editValuesFrom(RAW({type:'receita',how:'cartao'}),T0({type:'receita'})), r.ok && r.v.type==='receita' && r.v.cardId==='' && r.v.paymentMethod==='PIX' && r.v.purchaseDate===''));
r=ctx.editValuesFrom(RAW({type:'transferencia',accountId:'a1',toAccountId:'a2',category:'qualquer'}),T0({type:'transferencia',paymentMethod:'—'}));
ok('transferência: categoria fixa "Transferência", destino, sem cartão, mantém a forma que já tinha', r.ok && r.v.category==='Transferência' && r.v.toAccountId==='a2' && r.v.cardId==='' && r.v.paymentMethod==='—');
ok('validações: sem descrição, valor zero, cartão inexistente, transferência sem destino ou para a mesma conta → erro e nada é gravado', [ctx.editValuesFrom(RAW({description:'  '}),T0()),ctx.editValuesFrom(RAW({value:0}),T0()),ctx.editValuesFrom(RAW({how:'cartao',cardId:'zz'}),T0()),ctx.editValuesFrom(RAW({type:'transferencia',toAccountId:''}),T0()),ctx.editValuesFrom(RAW({type:'transferencia',accountId:'a1',toAccountId:'a1'}),T0())].every(x=>x.ok===false && x.error));
ok('lançamento GERADO (conta fixa) não troca de tipo, mesmo que o formulário peça', ctx.editValuesFrom(RAW({type:'receita'}),T0({source:'recurring'})).v.type==='despesa' && ctx.editValuesFrom(RAW({type:'receita'}),T0()).v.type==='receita');
ok('data vazia mantém a data que o lançamento já tinha', ctx.editValuesFrom(RAW({date:''}),T0({date:'2026-10-20'})).v.date==='2026-10-20');
// ===== efeito real =====
const edit=(t,raw)=>{ const e=ctx.editValuesFrom(raw,t); if(!e.ok) throw new Error(e.error); return ctx.commitLanc(e.v,t); };
setup(); let t=ctx.saveNewExpense({description:'Mercado',value:80,category:'Alimentação',how:'cartao',cardId:'nb',count:1,date:'2026-11-03',repeat:'nao'}).tx;
ok('ponto de partida: compra no cartão de 03/11 na fatura que vence em 11/11 (a data da compra fica guardada)', t.cardId==='nb' && t.date==='2026-11-11' && t.purchaseDate==='2026-11-03' && t.status==='pendente' && bal('a1')===1000);
edit(t,RAW({description:'Mercado',value:80,how:'conta',accountId:'a1',paymentMethod:'PIX',date:'2026-11-03',status:'pago',paidAt:'2026-11-03'}));
ok('trocar CARTÃO → CONTA: sai do cartão, a data volta a ser a da compra (03/11), a forma vira PIX e, como está paga, o saldo cai R$ 80', t.cardId==='' && t.purchaseDate==='' && t.date==='2026-11-03' && t.month==='2026-11' && t.paymentMethod==='PIX' && t.status==='pago' && bal('a1')===920 && tx().length===1);
edit(t,RAW({description:'Mercado',value:80,how:'cartao',cardId:'nb',date:'2026-11-03',status:'pendente'}));
ok('trocar CONTA → CARTÃO: vai para a fatura certa (vence 11/11), guarda a data da compra, fica pendente e o saldo volta a R$ 1.000', t.cardId==='nb' && t.date==='2026-11-11' && t.purchaseDate==='2026-11-03' && t.paymentMethod==='Crédito' && t.status==='pendente' && bal('a1')===1000);
ctx.state.cards[0].closings={'2026-11-11':{closedAt:1,total:0}};
edit(t,RAW({description:'Mercado (corrigido)',value:85,how:'cartao',cardId:'nb',date:'2026-11-03',status:'pendente'}));
ok('mudar só o nome e o valor de uma compra que JÁ está numa fatura fechada: ela continua nessa fatura (não é empurrada para a próxima)', t.description==='Mercado (corrigido)' && t.value===85 && t.date==='2026-11-11' && t.month==='2026-11');
// tipo e situação
setup(); t=ctx.saveNewExpense({description:'Bico',value:100,category:'Outros',how:'conta',accountId:'a1',paymentMethod:'PIX',date:'2026-11-05',repeat:'nao',status:'pago'}).tx; const id0=t.id;
ok('despesa paga de R$ 100: saldo R$ 900', bal('a1')===900);
edit(t,RAW({type:'receita',description:'Bico',value:100,status:'pago'}));
ok('mudar o TIPO de despesa para receita: é o mesmo registro (mesmo id) e o saldo vira R$ 1.100 (o efeito inverte)', t.id===id0 && t.type==='receita' && bal('a1')===1100 && tx().length===1);
edit(t,RAW({type:'receita',description:'Bico',value:100,status:'pendente'}));
ok('marcar como PENDENTE: sai do saldo (R$ 1.000) e some o "pago em"; marcar de novo como pago: volta (R$ 1.100) e passa a contar sempre', bal('a1')===1000 && t.paidAt==='' && (edit(t,RAW({type:'receita',description:'Bico',value:100,status:'pago'})), bal('a1')===1100 && t.forceCount===true));
// transferência
setup(); const tr=ctx.commitLanc({type:'transferencia',description:'Mover',category:'Transferência',value:200,date:'2026-11-05',status:'pago',paidAt:'',accountId:'a1',toAccountId:'a2',paymentMethod:'—',cardId:'',note:''},null).tx;
ok('transferência de R$ 200: origem 800, destino 700', bal('a1')===800 && bal('a2')===700);
edit(tr,RAW({type:'transferencia',description:'Mover',value:300,accountId:'a1',toAccountId:'a2',status:'pago'}));
ok('editar o valor da transferência para R$ 300: origem 700, destino 800, total disponível igual (1.500)', bal('a1')===700 && bal('a2')===800 && ctx.totalAvailable()===1500);
const lenBefore=tx().length; edit(tr,RAW({type:'transferencia',description:'Mover (nome novo)',value:300,accountId:'a1',toAccountId:'a2',status:'pago'}));
ok('editar nunca cria lançamento novo e devolve o mesmo registro', tx().length===lenBefore && tr.description==='Mover (nome novo)');
let bad=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) bad++; }
console.log('\n'+R.length+' verificações,', bad+' falha(s)'); process.exit(bad?1:0);
