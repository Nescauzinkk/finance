/* Lançamento rápido: despesa (conta, cartão à vista, cartão parcelado, todo mês), receita, transferência. */
const {load}=require('./helpers/extract');
const R=[]; const ok=(l,v)=>R.push([l,!!v]);
let TODAY='2026-11-05', n=0; const toasts=[]; let materialized=0; const calls=[];
const ctx=load(['pad','addMonthsToKey','daysInMonth','addDaysToISO','monthKeyOf','firstInvoiceMonth','invoiceDueDate','cardInvoiceFor','closingDateOf','invoiceMonthFromDue','isInvoiceClosed','openInvoiceMonthFrom','monthLabel','fmtDate','fmtDM','fmtCurrency','rnd2','cashDate','localISODate','accountStartISO','txCountsForBalance','accountBalance','totalAvailable','earliestTrackedDate','instDate','autoPaidCountInst','installmentsPaidCount','commitLanc','createCardPurchase','saveNewExpense','saveNewIncome','saveNewTransfer','cardHintText','openLancNew'],
  {todayISO:()=>TODAY, todayMonthKey:()=>TODAY.slice(0,7), uid:()=>'u'+(n++), defaultAccountId:()=>'a1', showToast:(m,k)=>toasts.push(m), saveState:()=>{}, renderAll:()=>{}, materializeAll:()=>{materialized++;},
   openNewExpense:(o)=>calls.push(['despesa',o]), openNewIncome:(o)=>calls.push(['receita',o]), openNewTransfer:(o)=>calls.push(['transferencia',o]), openNewEntryChooser:(o)=>calls.push(['escolha',o]),
   Math, Number, String, Object, Array, Set, JSON, Date, parseInt, console},['MONTH_NAMES']);
const created=Date.parse('2026-09-03T12:00:00Z');
function setup(cardExtra){
  n=0; toasts.length=0; materialized=0; calls.length=0;
  ctx.state={settings:{primeiroDiaMes:20},categories:[{name:'Cartão',type:'despesa'}],goals:[],debts:[],incomes:[],recurring:[],installments:[],transactions:[],
   accounts:[{id:'a1',name:'Conta Principal',status:'ativa',initialBalance:1000,createdAt:created},{id:'a2',name:'Poupança',status:'ativa',initialBalance:500,createdAt:created}],
   cards:[{id:'nb',name:'Nubank',closingDay:4,dueDay:11,limit:5000,...(cardExtra||{})}]};
}
const E=(o)=>({description:'Café',value:12.34,category:'Alimentação',how:'conta',accountId:'a1',paymentMethod:'PIX',cardId:'nb',count:1,date:'2026-11-05',repeat:'nao',status:'pago',...o});
const bal=(id)=>ctx.accountBalance(id), nm=x=>x.replace(/\u00a0/g,' ');
// ===== despesa da conta =====
setup(); let r=ctx.saveNewExpense(E());
ok('despesa PAGA da conta: um lançamento avulso, pago hoje, na conta escolhida; o saldo cai R$ 12,34', r.ok && r.kind==='avulsa' && r.tx.type==='despesa' && r.tx.status==='pago' && r.tx.accountId==='a1' && r.tx.paymentMethod==='PIX' && !r.tx.cardId && r.tx.month==='2026-11' && bal('a1')===987.66 && ctx.state.transactions.length===1);
ok('e nada mais é criado (nem parcelamento nem regra mensal)', ctx.state.installments.length===0 && ctx.state.recurring.length===0 && materialized===0);
setup(); r=ctx.saveNewExpense(E({status:'pendente',date:'2026-11-20'}));
ok('despesa AINDA A PAGAR (data futura): fica pendente e o saldo não muda', r.tx.status==='pendente' && bal('a1')===1000 && r.tx.date==='2026-11-20');
// ===== cartão: à vista =====
setup(); r=ctx.saveNewExpense(E({how:'cartao',description:'Mercado',value:200,count:1,status:'pago'}));
ok('COMPRA NO CARTÃO é uma despesa avulsa: lançamento com cartão, "Crédito", pendente (o dinheiro só sai quando a fatura é paga) — SEM criar parcelamento', r.ok && r.kind==='avulsa' && r.tx.cardId==='nb' && r.tx.paymentMethod==='Crédito' && r.tx.status==='pendente' && ctx.state.installments.length===0 && bal('a1')===1000);
ok('a compra de hoje (05/11, depois do fechamento dia 4) vai para a fatura que vence em 11/12/2026, no mês 2026-12, e guarda a data real da compra (05/11)', r.tx.date==='2026-12-11' && r.tx.month==='2026-12' && r.tx.purchaseDate==='2026-11-05');
setup(); r=ctx.saveNewExpense(E({how:'cartao',value:50,date:'2026-11-03'}));
ok('compra ANTES do fechamento (03/11): cai na fatura que vence em 11/11', r.tx.date==='2026-11-11' && r.tx.month==='2026-11');
setup({closings:{'2026-12-11':{closedAt:1,total:0}}}); r=ctx.saveNewExpense(E({how:'cartao',value:50,date:'2026-11-05'}));
ok('fatura de dezembro já fechada: a compra vai para a de janeiro e o app avisa', r.tx.date==='2027-01-11' && toasts.some(t=>/já está fechada/.test(t)));
// ===== cartão: parcelado =====
setup(); r=ctx.saveNewExpense(E({how:'cartao',description:'Notebook',value:3000,count:10}));
ok('cartão PARCELADO (10x): cria UM parcelamento (R$ 300 por parcela, 1ª fatura em dezembro) e pede para gerar as parcelas', r.ok && r.kind==='parcelado' && ctx.state.installments.length===1 && ctx.state.installments[0].count===10 && ctx.state.installments[0].installmentValue===300 && ctx.state.installments[0].cardId==='nb' && ctx.state.installments[0].startMonth==='2026-12' && /10x de R\$ 300,00/.test(nm(r.message)) && ctx.state.transactions.length===0);
setup(); ok('parcelas: 0 vira à vista (1x avulsa); mais de 60 vira 60', ctx.saveNewExpense(E({how:'cartao',count:0})).kind==='avulsa' && (setup(), ctx.saveNewExpense(E({how:'cartao',value:600,count:999})).ok && ctx.state.installments[0].count===60));
// ===== todo mês =====
setup(); r=ctx.saveNewExpense(E({description:'Internet',value:100,repeat:'mensal',date:'2026-11-12'}));
ok('"todo mês" na conta: cria UMA regra mensal (dia 12, forma PIX, conta) e manda gerar os lançamentos; nenhum lançamento avulso', r.ok && r.kind==='recorrente' && ctx.state.recurring.length===1 && ctx.state.recurring[0].day===12 && ctx.state.recurring[0].startDate==='2026-11-12' && ctx.state.recurring[0].paymentMethod==='PIX' && ctx.state.recurring[0].cardId==='' && ctx.state.recurring[0].status==='ativa' && ctx.state.recurring[0].isSubscription===false && materialized===1 && ctx.state.transactions.length===0 && /todo dia 12/.test(r.message));
setup(); r=ctx.saveNewExpense(E({description:'Netflix',value:40,how:'cartao',repeat:'mensal',count:6}));
ok('"todo mês" no CARTÃO (assinatura): regra com cartão e "Crédito"; as parcelas são ignoradas (não vira parcelamento)', ctx.state.recurring[0].cardId==='nb' && ctx.state.recurring[0].paymentMethod==='Crédito' && ctx.state.installments.length===0);
setup(); r=ctx.saveNewExpense(E({description:'Spotify',value:22,repeat:'assinatura',date:'2026-11-12'}));
ok('"todo mês (assinatura)": mesma regra mensal, mas MARCADA como assinatura (entra no total de assinaturas dos alertas e da tela Recorrentes) e a mensagem diz "Assinatura criada"', r.ok && ctx.state.recurring.length===1 && ctx.state.recurring[0].isSubscription===true && ctx.state.recurring[0].day===12 && ctx.state.recurring[0].status==='ativa' && /Assinatura criada/.test(r.message) && materialized===1 && ctx.state.transactions.length===0);
setup(); r=ctx.saveNewExpense(E({description:'Netflix',value:40,how:'cartao',repeat:'assinatura'}));
ok('assinatura no CARTÃO: regra com cartão, "Crédito" e marcada como assinatura; não vira parcelamento', ctx.state.recurring[0].cardId==='nb' && ctx.state.recurring[0].paymentMethod==='Crédito' && ctx.state.recurring[0].isSubscription===true && ctx.state.installments.length===0);
// ===== validações =====
setup(); const bad=[ctx.saveNewExpense(E({description:'   '})), ctx.saveNewExpense(E({value:0})), ctx.saveNewExpense(E({value:'abc'})), ctx.saveNewExpense(E({how:'cartao',cardId:'nao-existe'}))];
ok('validações: sem nome, valor zero ou inválido, cartão inexistente → erro claro e NADA é criado', bad.every(x=>x.ok===false && x.error) && ctx.state.transactions.length===0 && ctx.state.installments.length===0 && ctx.state.recurring.length===0);
// ===== desfazer =====
setup(); r=ctx.saveNewExpense(E()); r.undo(); ok('desfazer uma despesa avulsa remove o lançamento e devolve o saldo', ctx.state.transactions.length===0 && bal('a1')===1000);
// ===== receita =====
setup(); r=ctx.saveNewIncome({description:'Freela',value:800,category:'Freela',accountId:'a2',date:'2026-11-05',repeat:'nao',status:'pago'});
ok('receita JÁ RECEBIDA: lançamento pago na conta escolhida, o saldo sobe R$ 800', r.ok && r.tx.type==='receita' && r.tx.status==='pago' && r.tx.accountId==='a2' && bal('a2')===1300);
setup(); r=ctx.saveNewIncome({description:'Freela',value:800,accountId:'a2',date:'2026-11-20',repeat:'nao',status:'pendente'}); ok('receita A RECEBER: pendente, saldo não muda', r.tx.status==='pendente' && bal('a2')===500);
setup(); r=ctx.saveNewIncome({description:'Salário',value:4500,category:'Salário',accountId:'a1',date:'2026-11-05',repeat:'mensal'});
ok('receita "todo mês": cria a receita fixa (mensal, dia 5, conta) e gera os lançamentos; nenhum lançamento avulso', r.kind==='recorrente' && ctx.state.incomes.length===1 && ctx.state.incomes[0].frequency==='mensal' && ctx.state.incomes[0].day===5 && ctx.state.incomes[0].accountId==='a1' && ctx.state.incomes[0].status==='ativa' && ctx.state.incomes[0].type==='fixa' && ['fixa','variavel','temporaria'].includes(ctx.state.incomes[0].type) && materialized===1 && ctx.state.transactions.length===0);
setup(); ok('receita sem nome ou sem valor: erro', ctx.saveNewIncome({description:'',value:5}).ok===false && ctx.saveNewIncome({description:'x',value:0}).ok===false);
// ===== transferência =====
setup(); r=ctx.saveNewTransfer({accountId:'a1',toAccountId:'a2',value:300,date:'2026-11-05',description:''});
ok('transferência: sai da origem (700), entra no destino (800), o total disponível não muda; descrição padrão "Transferência"; paga', r.ok && bal('a1')===700 && bal('a2')===800 && ctx.totalAvailable()===1500 && r.tx.description==='Transferência' && r.tx.status==='pago' && r.tx.category==='Transferência');
setup(); ok('transferência agendada para o futuro fica pendente', ctx.saveNewTransfer({accountId:'a1',toAccountId:'a2',value:300,date:'2026-12-01'}).tx.status==='pendente');
setup(); ok('transferência: mesma conta nos dois lados, sem conta ou valor zero → erro, nada criado', [ctx.saveNewTransfer({accountId:'a1',toAccountId:'a1',value:5}),ctx.saveNewTransfer({accountId:'',toAccountId:'a2',value:5}),ctx.saveNewTransfer({accountId:'a1',toAccountId:'a2',value:0})].every(x=>x.ok===false) && ctx.state.transactions.length===0);
// ===== dica do cartão =====
setup(); const h=(o)=>nm(ctx.cardHintText(o.cardId||'nb',o.date||'2026-11-05',o.count||1,o.value||0,o.repeat||'nao'));
ok('dica do cartão: "Entra na fatura que vence em 11/12/2026 (o Nubank fecha dia 4)." para compra depois do fechamento; 11/11 antes dele', /Entra na fatura que vence em 11\/12\/2026 \(o Nubank fecha dia 4\)\./.test(h({})) && /vence em 11\/11\/2026/.test(h({date:'2026-11-03'})));
ok('dica parcelada: "10x de R$ 300,00: a 1ª parcela vence em 11/12/2026 e a última em 11/09/2027."', /10x de R\$ 300,00: a 1ª parcela vence em 11\/12\/2026 e a última em 11\/09\/2027\./.test(h({count:10,value:3000})));
ok('dica "todo mês" e sem cartão', /Entra todo mês na fatura do Nubank\./.test(h({repeat:'mensal'})) && ctx.cardHintText('x','2026-11-05',1,0,'nao')==='');
setup({closings:{'2026-12-11':{closedAt:1,total:0}}}); ok('dica avisa quando a fatura anterior já está fechada', /vence em 11\/01\/2027.*a fatura anterior já está fechada/.test(h({})));
// ===== a janela antiga só para editar: edição continua igual =====
setup(); const t0=ctx.saveNewExpense(E({how:'cartao',value:80,date:'2026-11-03'})).tx; const date0=t0.date, month0=t0.month;
const ed=ctx.commitLanc({type:'despesa',description:'Mercado (editado)',category:'Alimentação',value:90,date:'2026-11-03',status:'pendente',paidAt:'',accountId:'a1',toAccountId:'',paymentMethod:'Crédito',cardId:'nb',note:''}, t0);
ok('editar um lançamento (só nome e valor) mantém o mesmo registro e a mesma fatura', ed.tx===t0 && t0.description==='Mercado (editado)' && t0.value===90 && t0.date===date0 && t0.month===month0 && ctx.state.transactions.length===1);
// ===== pontos de entrada =====
setup(); ctx.openLancNew(); ctx.openLancNew('2026-11-08'); ctx.openLancNew('2026-11-08','despesa'); ctx.openLancNew(undefined,'receita'); ctx.openLancNew('2026-11-09','transferencia');
ok('entradas antigas viram o caminho novo: sem tipo abre a ESCOLHA; com tipo abre o formulário certo, já com a data', calls.map(c=>c[0]).join()==='escolha,escolha,despesa,receita,transferencia' && calls[2][1].date==='2026-11-08' && calls[1][1].date==='2026-11-08' && calls[3][1].date==='2026-11-05' && calls[4][1].date==='2026-11-09');
let badc=0; for(const [l,v] of R){ console.log((v?'PASSOU  ':'FALHOU  ')+l); if(!v) badc++; }
console.log('\n'+R.length+' verificações,', badc+' falha(s)'); process.exit(badc?1:0);
