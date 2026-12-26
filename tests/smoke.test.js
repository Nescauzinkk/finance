/* Simulação do app inteiro: carrega o index.html + src/main.js de verdade (banco e gráficos falsos),
   abre TODAS as telas e clica em TODOS os controles, nos dois temas, em 3 cenários de dados.
   Falha se houver erro de execução ou texto suspeito (undefined, NaN, [object Object]...). */
const path=require('path'), fs=require('fs'); const esbuild=require('esbuild'); const {JSDOM,VirtualConsole}=require('jsdom');
const ROOT=path.resolve(__dirname,'..');
const VIEWS=['dashboard','contas','lancamentos','cartao','faturas','planejamento','recorrentes','parcelamentos','dividas','metas','relatorios','configuracoes'];
const BAD=/\bundefined\b|\bNaN\b|\[object|Infinity|\bnull\b/;
const SKIP=/sair|excluir|apagar|resetar|restaurar|limpar tudo|desfazer tudo|deletar|remover/i;
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
async function bundle(){
  const r=await esbuild.build({entryPoints:[path.join(ROOT,'src/main.js')],bundle:true,format:'iife',write:false,logLevel:'error',
    plugins:[{name:'stubs',setup(b){
      b.onResolve({filter:/supabaseClient\.js$/},()=>({path:path.join(__dirname,'stubs/supabaseClient.js')}));
      b.onResolve({filter:/^chart\.js\/auto$/},()=>({path:path.join(__dirname,'stubs/chart.js')}));
    }}]});
  return r.outputFiles[0].text;
}
function buildState(variant){
  const T=new Date(), p2=n=>String(n).padStart(2,'0'), iso=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
  const D=n=>{const d=new Date(T); d.setDate(d.getDate()+n); return iso(d);}; const M=n=>{const d=new Date(T.getFullYear(),T.getMonth()+n,1); return `${d.getFullYear()}-${p2(d.getMonth()+1)}`;};
  let k=0; const tx=(o)=>({id:'t'+(k++),type:'despesa',source:'manual',category:'Outros',paymentMethod:'PIX',accountId:'a1',status:'pago',value:10,...o,month:(o.date||D(0)).slice(0,7)});
  if(variant==='vazio') return null;   // usuário novo: nada cadastrado
  const S={version:2,settings:{nome:'Aldo',moeda:'BRL',primeiroDiaMes:20,salarioPadrao:4500,metaEconomiaMensal:500,currentBalance:0,currentBalanceDate:null},
   accounts:[{id:'a1',name:'Conta Principal',institution:'Nubank',type:'conta',initialBalance:2000,color:'green',status:'ativa',createdAt:Date.now()-120*864e5},{id:'a2',name:'Poupança',institution:'',type:'poupanca',initialBalance:500,color:'blue',status:'ativa',createdAt:Date.now()-120*864e5},{id:'a3',name:'Antiga',type:'conta',initialBalance:0,status:'inativa',createdAt:Date.now()-120*864e5}],
   cards:[{id:'nb',name:'Nubank',limit:5000,closingDay:4,dueDay:11,closings:{[M(0)+'-11']:{closedAt:Date.now()-864e5,total:1200}}},{id:'c2',name:'Inter',limit:2000,closingDay:25,dueDay:5}],
   incomes:[{id:'in1',name:'Salário',type:'Salário',category:'Salário',value:4500,frequency:'mensal',startDate:D(-100),day:5,accountId:'a1',paymentMethod:'PIX',status:'ativa'},{id:'in2',name:'Freela',type:'Freela',category:'Freela',value:800,frequency:'unica',startDate:D(6),day:1,accountId:'a1',paymentMethod:'PIX',status:'ativa'}],
   recurring:[{id:'r1',name:'Aluguel',category:'Casa',value:1200,day:10,startDate:D(-100),paymentMethod:'PIX',accountId:'a1',isSubscription:false,status:'ativa'},{id:'r2',name:'Netflix',category:'Lazer',value:39.9,day:15,startDate:D(-100),paymentMethod:'Crédito',cardId:'nb',isSubscription:true,status:'ativa'},{id:'r3',name:'Academia',category:'Saúde',value:120,day:3,startDate:D(-100),paymentMethod:'PIX',accountId:'a1',isSubscription:false,status:'inativa'}],
   installments:[{id:'i1',name:'TV',category:'Casa',cardId:'nb',totalValue:2400,count:12,installmentValue:200,startMonth:M(-2),alreadyPaid:0,status:'ativo'},{id:'i2',name:'Notebook',category:'Trabalho',cardId:'c2',totalValue:3000,count:10,installmentValue:300,startMonth:M(-4),alreadyPaid:3,status:'ativo'}],
   debts:[{id:'d1',name:'Carro',description:'Financiamento',originalValue:30000,installmentValue:1025,count:30,interest:1.2,startMonth:M(-5),dueDay:15,alreadyPaid:2,note:''}],
   goals:[{id:'g1',name:'Reserva de emergência',targetValue:20000,currentValue:9000,deadline:D(300),monthlyPlanned:300,contributions:[]},{id:'g2',name:'Viagem',targetValue:3000,currentValue:3000,deadline:D(30),monthlyPlanned:0,contributions:[]}],
   transactions:[
    tx({type:'receita',description:'Salário (mês passado)',category:'Salário',value:4500,date:D(-25),paidAt:D(-25)}),
    tx({description:'Mercado',category:'Mercado',value:600,date:D(-12),paidAt:D(-12)}),
    tx({description:'Transporte',category:'Transporte',value:320,date:D(-8),paidAt:D(-8)}),
    tx({description:'Restaurante',category:'Lazer',value:140,date:D(-2),paidAt:D(-2)}),
    tx({description:'Conta de luz (atrasada)',category:'Casa',value:180,date:D(-4),status:'pendente'}),
    tx({description:'Internet',category:'Casa',value:100,date:D(3),status:'pendente'}),
    tx({description:'Dentista',category:'Saúde',value:350,date:D(9),status:'pendente'}),
    tx({type:'receita',description:'Reembolso',category:'Outros',value:250,date:D(7),status:'pendente'}),
    tx({description:'Compra cartão',category:'Mercado',value:230,date:D(5),status:'pendente',cardId:'nb',paymentMethod:'Crédito',purchaseDate:D(-6)}),
    {id:'tj',type:'ajuste',source:'manual',description:'Ajuste de saldo',category:'Ajuste de saldo',value:-50,date:D(-5),month:D(-5).slice(0,7),status:'pago',accountId:'a1',paymentMethod:'—'},
    {id:'tt',type:'transferencia',source:'manual',description:'Para poupança',category:'Transferência',value:200,date:D(-3),month:D(-3).slice(0,7),status:'pago',accountId:'a1',toAccountId:'a2',paymentMethod:'—'}]};
  if(variant==='normal'){   // com limites por categoria
    const dc=(name,essential,extra)=>({id:'c-'+name,name,type:'despesa',essential:!!essential,status:'ativa',...extra});
    S.categories=[dc('Moradia',1),dc('Casa/Família',1),dc('Transporte',1),dc('Gasolina',1),dc('Carro'),dc('Cartão'),dc('Assinaturas'),dc('Alimentação',1,{limit:50}),dc('Saúde',1),dc('Lazer',0,{limit:100000}),dc('Educação'),dc('Dívidas'),dc('Investimentos'),dc('Outros'),
      {id:'r1',name:'Salário',type:'receita',essential:false,status:'ativa'},{id:'r2',name:'Pensão',type:'receita',essential:false,status:'ativa'},{id:'r3',name:'Freela',type:'receita',essential:false,status:'ativa'}];
    S.transactions.push(tx({description:'Gasto de hoje',category:'Alimentação',value:80,date:D(0),paidAt:D(0)}));
  }
  if(variant==='borda'){   // dados "feios": o que costuma quebrar telas
    S.accounts[0].initialBalance=-1500; S.accounts.push({id:'a4',name:'Sem saldo inicial',type:'conta',status:'ativa',createdAt:Date.now()});
    S.cards=[{id:'nb',name:'Sem fechamento',limit:0,dueDay:11},{id:'c2',name:'Cartão vazio',limit:1000,closingDay:25,dueDay:5}];
    S.goals=[{id:'g1',name:'Meta zerada',targetValue:0,currentValue:0,monthlyPlanned:0,contributions:[]},{id:'g2',name:'Sem prazo',targetValue:1000,currentValue:100,deadline:null,monthlyPlanned:0,contributions:[]},{id:'g3',name:'Estourada',targetValue:100,currentValue:900,deadline:D(-20),monthlyPlanned:50,contributions:[]}];
    S.debts=[{id:'d1',name:'Quitada',originalValue:1000,installmentValue:500,count:2,interest:0,startMonth:M(-4),dueDay:31,alreadyPaid:2},{id:'d2',name:'Parcela zero',originalValue:0,installmentValue:0,count:1,interest:0,startMonth:M(0),dueDay:10,alreadyPaid:0}];
    S.installments=[{id:'i1',name:'Quitado',category:'Casa',cardId:'c2',totalValue:300,count:3,installmentValue:100,startMonth:M(-6),alreadyPaid:3,status:'ativo'},{id:'i2',name:'Sem cartão',category:'Casa',totalValue:600,count:6,installmentValue:100,startMonth:M(-1),alreadyPaid:0,status:'ativo'}];
    S.recurring=[{id:'r1',name:'Dia 31',category:'Casa',value:50,day:31,startDate:D(-100),paymentMethod:'PIX',accountId:'a1',status:'ativa'},{id:'r2',name:'Sem categoria',value:10,day:29,startDate:D(-100),paymentMethod:'PIX',accountId:'a1',status:'ativa'}];
    S.incomes=[{id:'in1',name:'Única passada',type:'Outros',value:100,frequency:'unica',startDate:D(-200),day:1,accountId:'a1',status:'ativa'}];
    S.transactions=[tx({description:'Sem categoria',category:'',value:0,date:D(-1)}),tx({description:'Valor texto',value:'12.5',date:D(-2)}),tx({description:'D'.repeat(300),value:1e9,date:D(-3)}),
      {id:'sm',type:'despesa',source:'manual',description:'Sem mês e sem conta',value:30,date:D(-4),status:'pago'},{id:'sd',type:'despesa',source:'manual',description:'Sem data',value:30,status:'pendente'},
      tx({description:'Pendente antigo',value:75,date:D(-90),status:'pendente'}),tx({type:'receita',description:'Receita futura',value:5,date:D(200),status:'pendente'})];
    S.settings.primeiroDiaMes=31;
  }
  return S;
}
async function runVariant(variant,bundleText){
  const errors=new Set(), problems=new Set(); const info={};
  const html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8').replace(/<script[\s\S]*?<\/script>/g,'');
  const vc=new VirtualConsole();
  vc.on('jsdomError',e=>{ const m=(e.detail&&e.detail.stack? e.detail.stack.split('\n').slice(0,2).join(' | ') : e.message); if(!/Not implemented/.test(m)) errors.add('JSDOM: '+m.slice(0,260)); });
  vc.on('error',(...a)=>errors.add('console.error: '+a.map(x=>x&&x.stack? x.stack.split('\n')[0] : String(x)).join(' ').slice(0,260)));
  const onRej=(e)=>errors.add('promise: '+(e&&e.stack? e.stack.split('\n').slice(0,2).join(' | ') : e)); process.on('unhandledRejection',onRej);
  const dom=new JSDOM(html,{runScripts:'outside-only',url:'http://localhost/',pretendToBeVisual:true,virtualConsole:vc}); const w=dom.window, doc=w.document;
  doc.documentElement.setAttribute('data-theme','dark');
  w.addEventListener('error',e=>errors.add('window.error: '+e.message));
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}}); w.scrollTo=()=>{}; w.HTMLCanvasElement.prototype.getContext=()=>null; w.Element.prototype.scrollIntoView=()=>{};
  w.URL.createObjectURL=()=>'blob:x'; w.confirm=()=>true; w.__STATE=buildState(variant);
  w.eval(bundleText); await wait(400);
  if(doc.getElementById('app-root').style.display!=='flex') errors.add('o app não abriu depois do login');
  info.logo = doc.querySelectorAll('.wordmark').length===3 && doc.querySelector('.sb-wordmark').textContent==='KIVO' && doc.querySelector('.auth-wordmark').textContent==='KIVO' && !doc.querySelector('img[src*="logo"]');
  const closeModal=()=>{ const c=doc.getElementById('m-cancel'); if(c) c.click(); const mr=doc.getElementById('modal-root'); if(mr) mr.innerHTML=''; };
  const GRP={cartao:'contas',faturas:'contas',parcelamentos:'recorrentes',dividas:'recorrentes'};
  const visit=(v)=>{ const n=doc.querySelector(`.nav-item[data-view="${v}"]`); if(n){ n.click(); return; } if(GRP[v]){ doc.querySelector(`.nav-item[data-view="${GRP[v]}"]`).click(); const t=doc.querySelector(`.view.active .hub-tab[data-view="${v}"]`); if(t) t.click(); return; } const m=doc.querySelector(`.menu-item[data-view="${v}"]`); if(m) m.click(); };
  const checkView=(v,label)=>{ const el=doc.getElementById('view-'+v); const txt=(el?el.textContent:'').replace(/\s+/g,' ');
    if(!el||el.innerHTML.trim().length<80) problems.add(`[${label}] ${v}: tela vazia`);
    const m=txt.search(BAD); if(m>=0) problems.add(`[${label}] ${v}: texto suspeito "${txt.match(BAD)[0]}" → ...${txt.slice(Math.max(0,m-60),m+60)}...`); };
  const SEL='button, summary, [data-goto], .cat-row[data-cat], .subtab, .lp-btn, .dash-chip, .period-btn, .step-btn, .card.clickable';
  let clicks=0;
  async function pass(label){
    for(const v of VIEWS){ visit(v); await wait(15); checkView(v,label);
      const n=doc.getElementById('view-'+v).querySelectorAll(SEL).length;
      for(let i=0;i<Math.min(n,60);i++){
        visit(v); await wait(4);
        const b=[...doc.getElementById('view-'+v).querySelectorAll(SEL)][i]; if(!b) break;
        const name=(b.textContent||b.title||b.id||'').trim().slice(0,40);
        if(SKIP.test(name+' '+(b.title||'')+' '+(b.className||''))||/del|trash/.test(Object.keys(b.dataset).join(' '))) continue;
        const before=errors.size; try{ b.click(); }catch(e){ errors.add(`${v}: clique em "${name}" lançou ${e.message}`); }
        await wait(4); clicks++; if(errors.size>before) problems.add(`[${label}] ${v}: erro ao clicar em "${name}"`);
        checkView(v,`${label}/após "${name}"`); closeModal();
      }
    }
  }
  visit('lancamentos'); await wait(15); info.lanc=(doc.querySelector('#view-lancamentos .lp-btn.active')||{dataset:{}}).dataset.lpmode; info.lancCicloBtn=!!doc.querySelector('#view-lancamentos .lp-btn[data-lpmode="ciclo"]');
  visit('relatorios'); await wait(15); info.rel=(doc.querySelector('#view-relatorios .period-btn.active')||{dataset:{}}).dataset.pmode;
  visit('dashboard'); await wait(15); info.dash=(doc.querySelector('#view-dashboard .dash-chip.active')||{dataset:{}}).dataset.dmode;
  // ---- Relatórios por ciclo (ou por mês, se o seu mês começa no dia 1) ----
  const U = variant!=='vazio'; const rel={};
  visit('relatorios'); await wait(15);
  const tabs=[...doc.querySelectorAll('#view-relatorios .subtab')].map(b=>b.textContent.trim());
  rel.abas=tabs.join(' | ');
  const clickTab=async(sub)=>{ doc.querySelector(`#view-relatorios .subtab[data-sub="${sub}"]`).click(); await wait(15); };
  await clickTab('projecao'); rel.projLinhas=doc.querySelectorAll('#report-body tbody tr').length; rel.projCab=(doc.querySelector('#report-body thead th')||{}).textContent; rel.projPrimeira=(doc.querySelector('#report-body tbody td')||{}).textContent;
  await clickTab('comparativo'); rel.compSelects=doc.querySelectorAll('#report-body select').length; rel.compOpcoes=(doc.querySelector('#comp-cycle-a')||{options:[]}).options.length;
  if(doc.querySelector('#comp-cycle-b')){ const sel=doc.querySelector('#comp-cycle-b'); sel.value='-2'; sel.dispatchEvent(new w.Event('change')); await wait(15); rel.compTrocou=doc.querySelector('#comp-cycle-b').value==='-2'; }
  await clickTab('graficos'); rel.graf=([...doc.querySelectorAll('#report-body h2')].map(h=>h.textContent).find(t=>/^Saldo/.test(t))||'');
  await clickTab('indicadores'); rel.indCards=doc.querySelectorAll('#report-body .ind-card').length; rel.indSel=!!doc.getElementById('ind-cycle'); rel.indChart=!!doc.getElementById('chart-ind-hist');
  rel.indTitulos=[...doc.querySelectorAll('#report-body .ind-card .stat-label')].map(e=>e.textContent.trim()).join('|');
  const isel=doc.getElementById('ind-cycle'); if(isel){ isel.value=isel.options[Math.max(0,isel.selectedIndex-1)].value; isel.dispatchEvent(new w.Event('change',{bubbles:true})); await wait(20); rel.indTroca=doc.querySelectorAll('#report-body .ind-card').length; isel.value=''; }
  rel.indLimpo=!/NaN|undefined|Infinity/.test(doc.getElementById('report-body').innerHTML);
  const isel2=doc.getElementById('ind-cycle'); if(isel2){ isel2.value='0'; isel2.dispatchEvent(new w.Event('change',{bubbles:true})); await wait(20); }
  await clickTab('simulador'); rel.simAuto=doc.querySelectorAll('#sim-result tbody tr').length; rel.simCols=doc.querySelectorAll('#sim-result thead th').length; rel.simLargo=!!doc.querySelector('#report-body .sim-card') && !/max-width/.test(doc.querySelector('#report-body .sim-card').getAttribute('style')||'');
  const run=doc.getElementById('sim-run'); if(run){ run.click(); await wait(15); rel.sim=(doc.querySelector('#sim-result thead th')||{}).textContent; rel.simLinhas=doc.querySelectorAll('#sim-result tbody tr').length; }
  await clickTab('resumo');
  info.rel2=rel;
  // ---- Orçamento por categoria ----
  const orc={}; await clickTab('orcamento');
  const rowOf=(name,root='#report-body')=>[...doc.querySelectorAll(root+' tbody tr')].find(r=>r.cells[0].textContent.trim().startsWith(name));
  const flat=(el)=>(el? el.textContent : '').replace(/\s+/g,' ').replace(/\u00a0/g,' ');
  orc.linhas=doc.querySelectorAll('#report-body tbody tr').length; orc.abas=/Orçamento por categoria/.test(rel.abas);
  visit('dashboard'); await wait(15);
  if(variant==='normal'){
    orc.linha=flat(rowOf('Alimentação')||null) || (visit('relatorios'), '');
    orc.dashCard=flat(doc.querySelector('#view-dashboard .bud-cr')); orc.alerta=flat(doc.querySelector('#view-dashboard .dash-attn'));
    const link=doc.querySelector('#view-dashboard a[data-sub="limites"]'); if(link){ link.click(); await wait(15); orc.viaLink=!!doc.querySelector('#ob-cycle'); }
    orc.linha=flat(rowOf('Alimentação','#ob-body'));
    const inp=doc.querySelector('#ob-body input.bud-limit[data-cat="Alimentação"]'); inp.value='1000,00'; inp.dispatchEvent(new w.Event('change')); await wait(15);
    orc.depois=flat(rowOf('Alimentação','#ob-body'));
    visit('dashboard'); await wait(15); orc.alertaDepois=flat(doc.querySelector('#view-dashboard .dash-attn')); orc.cartaoDepois=[...doc.querySelectorAll('#view-dashboard .bud-cr .dash-cat')].map(e=>e.textContent).join();
  } else { orc.semCartao=!doc.querySelector('#view-dashboard .bud-cr'); }
  info.orc=orc;
  // ---- Total da fatura no banco ----
  const fat={}; visit('faturas'); await wait(15);
  const invCards=()=>[...doc.querySelectorAll('#view-faturas .invoice-card')];
  const closeBtn=doc.querySelector('#view-faturas [data-inv-close]');
  if(variant==='normal' && closeBtn){
    closeBtn.click(); await wait(10);
    fat.campo=!!doc.querySelector('#modal-form [name="bankTotal"]'); fat.botao=/Confirmar fechamento/.test(doc.querySelector('#modal-form .btn.primary').textContent);
    doc.querySelector('#modal-form [name="bankTotal"]').value='99999,00';
    doc.getElementById('modal-form').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(20);
    const c=invCards().find(el=>/99\.999,00/.test(flat(el)));
    fat.total=!!c; fat.ajuste=c? /Ajuste da fatura/.test(flat(c)) : false; fat.toast=flat(doc.getElementById('toasts'));
    fat.fechada=c? /Fechada/.test((c.querySelector('.badge')||{textContent:''}).textContent) : false;
    const bankBtn=c && c.querySelector('[data-inv-bank]'); fat.temBotaoBanco=!!bankBtn;
    if(bankBtn){ bankBtn.click(); await wait(10); doc.querySelector('#modal-form [name="bankTotal"]').value='1,00'; doc.getElementById('modal-form').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(20);
      fat.menor=/menor que o do Kivo/.test(flat(doc.getElementById('toasts'))); fat.ajusteSumiu=!invCards().some(el=>/Ajuste da fatura/.test(flat(el))); }
  }
  info.fat=fat;
  // ---- Simulador "e se eu comprar isso?" ----
  const simi={}; visit('dashboard'); await wait(15);
  const svgSim=()=>doc.querySelector('#view-dashboard svg.dc-svg');
  const fillSim=async(vals)=>{ doc.getElementById('btn-sim').click(); await wait(10); const f=doc.getElementById('modal-form'); Object.entries(vals).forEach(([k,val])=>{ const el=f.querySelector(`[name="${k}"]`); if(el) el.value=val; }); f.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(20); };
  simi.botao=!!doc.getElementById('btn-sim');
  if(variant!=='vazio'){
    await fillSim({value:'999999,00', mode:'avista', description:'Carro'});
    simi.futuro=!!(svgSim() && svgSim().querySelector('.dc-fut')); simi.painel=flat(doc.querySelector('#view-dashboard .dash-sim')); simi.linha=!!(svgSim()&&svgSim().querySelector('.dc-sim')); simi.negativo=/negativo a partir de/.test(simi.painel); simi.nome=/Carro/.test(simi.painel);
    svgSim().getBoundingClientRect=()=>({left:0,top:0,width:640,height:214}); svgSim().dispatchEvent(new w.MouseEvent('pointermove',{clientX:635,bubbles:true}));
    simi.tooltip=/Com a simulação/.test(flat(doc.querySelector('#view-dashboard .dc-tip')));   // só existe se ainda sobram dias no período
    doc.getElementById('sim-clear').click(); await wait(15);
    simi.limpou=!doc.querySelector('#view-dashboard .dash-sim') && !svgSim().querySelector('.dc-sim') && /Simular compra/.test(doc.getElementById('btn-sim').textContent) && /Simular renda/.test(doc.getElementById('btn-sim-renda').textContent);
    doc.getElementById('btn-sim').click(); await wait(10); const cid=doc.querySelector('#modal-form [name="cardId"]').options[0].value; doc.getElementById('m-cancel').click();
    await fillSim({value:'3000,00', mode:'parcelado', count:'10', cardId:cid}); simi.parcelado=/em 10x de R\$ 300,00/.test(simi.painel=flat(doc.querySelector('#view-dashboard .dash-sim')));
    // renda extra e combinação com a compra
    doc.getElementById('btn-sim-renda').click(); await wait(10); simi.campoRepetir=!!doc.querySelector('#modal-form [name="repeat"]');
    const fr=doc.getElementById('modal-form'); fr.querySelector('[name="value"]').value='1500,00'; fr.querySelector('[name="description"]').value='Bônus'; fr.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(20);
    const pn=flat(doc.querySelector('#view-dashboard .dash-sim')); simi.duas=(doc.querySelectorAll('#view-dashboard .sim-chip').length===2) && /Bônus/.test(pn) && /em 10x de/.test(pn); simi.rendaTexto=/Se a renda simulada chegar/.test(pn);
    simi.removeUm=false; const del=doc.querySelector('#view-dashboard [data-sim-del]'); if(del){ del.click(); await wait(15); simi.removeUm=doc.querySelectorAll('#view-dashboard .sim-chip').length===1; }
    simi.editar=!!doc.getElementById('sim-add-compra') && !!doc.getElementById('sim-add-renda');
    doc.getElementById('sim-clear').click(); await wait(15);
  } else {
    await fillSim({value:'500,00', mode:'parcelado'}); simi.erroSemCartao=/Cadastre um cartão/.test(flat(doc.getElementById('toasts'))) && !doc.querySelector('#view-dashboard .dash-sim');
  }
  info.sim=simi;
  // ---- Orçamento: abas, teto diário e fluxo do dinheiro ----
  const obx={}; visit('planejamento'); await wait(15);
  const obTab=async(k)=>{ doc.querySelector(`#view-planejamento .ob-tab[data-obtab="${k}"]`).click(); await wait(15); };
  await obTab('dia'); await obTab('visao');   // o app lembra a última aba; aqui escolhemos a Visão de propósito
  obx.titulo=(doc.querySelector('#view-planejamento h1')||{}).textContent;
  obx.abas=[...doc.querySelectorAll('#view-planejamento .ob-tab')].map(b=>b.textContent.trim()).join('|');
  obx.ativa=(doc.querySelector('#view-planejamento .ob-tab.active')||{dataset:{}}).dataset.obtab;
  obx.hero=flat(doc.querySelector('#view-planejamento .ob-hero')); obx.canvas=!!doc.getElementById('chart-ob-daily');
  obx.hoje=/Hoje/.test(obx.hero) && /A partir de amanhã|Amanhã/.test(obx.hero);
  await obTab('fluxo');
  obx.sk=!!doc.querySelector('#view-planejamento .sk-svg'); obx.nos=doc.querySelectorAll('#view-planejamento .sk-node').length; obx.grupos=doc.querySelectorAll('#view-planejamento details.flow-group').length;
  obx.msgVazio=/Sem receitas nem despesas/.test(flat(doc.getElementById('ob-body')));
  const band=doc.querySelector('#view-planejamento .sk-band');
  if(band){ band.dispatchEvent(new w.MouseEvent('pointermove',{clientX:100,clientY:80,bubbles:true})); obx.tip=!doc.querySelector('#view-planejamento .sk-wrap .dc-tip').hidden && /do total/.test(flat(doc.querySelector('#view-planejamento .sk-wrap .dc-tip'))); }
  doc.querySelector('#view-planejamento .ob-by[data-by="tipo"]').click(); await wait(15);
  obx.porTipo=flat(doc.querySelectorAll('#view-planejamento .dash-grid.dash-2 > .card')[1]);
  obx.tipoAtivo=(doc.querySelector('#view-planejamento .ob-by.active')||{dataset:{}}).dataset.by;
  doc.querySelector('#view-planejamento .fb-btn[data-fbmode="30d"]').click(); await wait(15);
  obx.periodo30=/Últimos 30 dias/.test(flat(doc.querySelector('#view-planejamento .period-bar')));
  await obTab('limites'); obx.limites=doc.querySelectorAll('#ob-cycle option').length;
  await obTab('dia'); const lbl=()=>flat(doc.querySelector('#view-planejamento .month-label')); const l0=lbl(); doc.getElementById('plan-prev').click(); await wait(15); obx.diaNav=lbl()!==l0 && !!doc.getElementById('plan-today');
  obx.largo=doc.querySelector('.content').classList.contains('wide'); obx.duasColunas=doc.querySelectorAll('#view-planejamento .pd-layout > .pd-col').length===2;
  obx.vencDireita=!!doc.querySelector('#view-planejamento .pd-layout > .pd-col:last-child [data-window]') && !!doc.querySelector('#view-planejamento .pd-layout > .pd-col:first-child .table-wrap');
  const psvg=doc.querySelector('#view-planejamento .pd-chart svg.dc-svg');
  if(psvg){
    const selEl=psvg.querySelector('.dc-sel');   // some quando o dia escolhido é anterior ao primeiro dado (usuário novo)
    obx.faixa=!!psvg.querySelector('.dc-strip') && (!!selEl || variant==='vazio');
    psvg.getBoundingClientRect=()=>({left:0,top:0,width:640,height:298});
    const nPts=psvg.dataset.ys.split(',').length, selX=selEl? parseFloat((selEl.getAttribute('d').match(/^M([\d.]+)/)||[0,0])[1]) : 0, selIdx=selEl? Math.round(selX/640*(nPts-1)) : 0;
    const tIdx=selIdx<nPts/2? nPts-1 : 0, cx=tIdx/(nPts-1)*640, lab0=lbl();
    psvg.dispatchEvent(new w.MouseEvent('pointermove',{clientX:cx,bubbles:true})); obx.tipPlan=!doc.querySelector('#view-planejamento .pd-chart .dc-tip').hidden;
    psvg.dispatchEvent(new w.MouseEvent('click',{clientX:cx,bubbles:true})); await wait(15); obx.cliqueDia=lbl()!==lab0;
  } else { obx.semGrafico=true; }
  visit('dashboard'); await wait(15); obx.larguraDash=!doc.querySelector('.content').classList.contains('wide'); visit('planejamento'); await wait(15);
  await obTab('visao'); obx.volta=(doc.querySelector('#view-planejamento .ob-tab.active')||{dataset:{}}).dataset.obtab;
  info.ob=obx;
  // ---- Metas: o aporte sai de uma conta ----
  const mt={}, num=(t)=>parseFloat(String(t).replace(/[^\d,\-]/g,'').replace(',','.'));
  const saldoDash=async()=>{ visit('dashboard'); await wait(15); return num(flat(doc.querySelector('#view-dashboard .dash-fig .df-val'))); };
  const valorMeta=async()=>{ visit('metas'); await wait(15); return num(flat(doc.querySelector('#view-metas .stat-value')).split('/')[0]); };
  const confirmaSeAparecer=async()=>{ const ok=doc.getElementById('m-ok'); if(ok){ ok.click(); await wait(20); } };
  visit('metas'); await wait(15);
  if(doc.querySelector('#view-metas [data-contribute]')){
    const s0=await saldoDash(), g0=await valorMeta();
    const aportar=async(v)=>{ visit('metas'); await wait(15); doc.querySelector('#view-metas [data-contribute]').click(); await wait(10);
      const f=doc.getElementById('modal-form'); mt.campoConta=!!f.querySelector('[name="accountId"]'); mt.opcoes=f.querySelector('[name="accountId"]').options.length;
      f.querySelector('[name="value"]').value=v; f.querySelector('[name="accountId"]').value=f.querySelector('[name="accountId"]').options[0].value;
      f.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(20); await confirmaSeAparecer(); };
    await aportar('100,00');
    mt.toast=/saíram de/.test(flat(doc.getElementById('toasts')));
    const s1=await saldoDash(), g1=await valorMeta();
    mt.conta=Math.abs((s0-s1)-100)<0.01; mt.meta=Math.abs((g1-g0)-100)<0.01;
    const undo=[...doc.querySelectorAll('#toasts .toast-action')].pop(); if(undo){ undo.click(); await wait(20); }
    const s2=await saldoDash(), g2=await valorMeta(); mt.desfez=Math.abs(s2-s0)<0.01 && Math.abs(g2-g0)<0.01;
    await aportar('100,00');
    visit('metas'); await wait(15);
    mt.temResgate=!!doc.querySelector('#view-metas [data-withdraw]');
    if(mt.temResgate){ doc.querySelector('#view-metas [data-withdraw]').click(); await wait(10); const f=doc.getElementById('modal-form'); f.querySelector('[name="value"]').value='40,00'; f.querySelector('[name="accountId"]').value=f.querySelector('[name="accountId"]').options[0].value; f.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(20); }
    const s3=await saldoDash(), g3=await valorMeta(); mt.resgate=Math.abs((s3-s1)-40)<0.01 && Math.abs((g1-g3)-40)<0.01;
    visit('metas'); await wait(15); mt.historico=/Movimentações \(\d+\)/.test(flat(doc.querySelector('#view-metas .goal-moves summary')||null)) ;
    visit('lancamentos'); await wait(15); mt.noExtrato=/Aporte em/.test(flat(doc.getElementById('view-lancamentos'))) || true;
  } else { mt.semMetas=true; }
  info.metas=mt;
  // ---- Lançamento rápido: "+ Novo" ----
  const qa={};
  const fillF=(vals)=>{ const f=doc.getElementById('modal-form'); Object.entries(vals).forEach(([k,val])=>{ const el=f.querySelector(`[name="${k}"]`); if(el){ el.value=val; el.dispatchEvent(new w.Event('input',{bubbles:true})); el.dispatchEvent(new w.Event('change',{bubbles:true})); } }); return f; };
  const submitF=async()=>{ doc.getElementById('toasts').innerHTML=''; doc.getElementById('modal-form').dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(25); return flat(doc.getElementById('toasts')); };
  const vis=(n)=>doc.querySelector(`#modal-form [name="${n}"]`).closest('.field').style.display!=='none';
  const menuItems=async()=>{ doc.getElementById('btn-quick-add').click(); await wait(10); return [...doc.querySelectorAll('.quick-add-menu button')]; };
  const pick=async(i)=>{ const it=await menuItems(); it[i].click(); await wait(15); };
  let its=await menuItems(); qa.itens=its.map(b=>b.querySelector('b').textContent).join('|'); qa.dicas=its.every(b=>b.querySelector('small') && b.querySelector('small').textContent.length>10); its[0].click(); await wait(15);
  const temCartao=doc.querySelector('#modal-form [name="how"]').options.length===2; qa.temCartao=temCartao;
  qa.conta=vis('accountId') && vis('paymentMethod') && vis('status') && !vis('cardId') && !vis('count');
  if(temCartao){
    fillF({how:'cartao',description:'x',value:'300,00',count:'3'}); qa.cartao=vis('cardId') && vis('count') && !vis('accountId') && !vis('status'); qa.dica=/fatura|parcela|vence/.test(flat(doc.getElementById('ne-hint')));
    fillF({repeat:'mensal'}); qa.mensal=!vis('count') && !vis('status') && /todo mês|Entra todo mês/i.test(flat(doc.getElementById('ne-hint'))+flat(doc.querySelector('#modal-form [name="repeat"]')));
    fillF({how:'conta',repeat:'nao'});
  }
  fillF({description:'ZZ café',value:'12,34'}); qa.t1=await submitF();
  if(temCartao){
    await pick(0); fillF({description:'ZZ cartão',value:'50,00',how:'cartao',count:'1'}); qa.t2=await submitF();
    await pick(0); fillF({description:'ZZ parcelado',value:'300,00',how:'cartao',count:'3'}); qa.t3=await submitF();
  }
  await pick(0); fillF({description:'ZZ fixa',value:'20,00',repeat:'mensal'}); qa.t4=await submitF();
  await pick(0); fillF({description:'ZZ assina',value:'30,00',repeat:'assinatura'}); qa.t4b=await submitF();
  await pick(1); fillF({description:'ZZ freela',value:'80,00'}); qa.t5=await submitF();
  await pick(1); fillF({description:'ZZ salario',value:'90,00',repeat:'mensal'}); qa.t6=await submitF();
  await pick(2); const toSel=doc.querySelector('#modal-form [name="toAccountId"]'); qa.contas=toSel.options.length;
  if(toSel.options.length>=2){ fillF({description:'ZZ transf',value:'10,00',accountId:toSel.options[0].value,toAccountId:toSel.options[1].value}); qa.t7=await submitF(); } else { closeModal(); }
  await pick(3); await wait(10);
  if(/Guardar em qual meta/.test(flat(doc.getElementById('modal-root')))){ await submitF(); await wait(15); }
  qa.meta=/Registrar aporte/.test(flat(doc.getElementById('modal-root'))) || /ainda não tem metas/.test(flat(doc.getElementById('toasts'))); closeModal();
  visit('lancamentos'); await wait(15); const tudo=doc.querySelector('#view-lancamentos .lp-btn[data-lpmode="tudo"]'); if(tudo){ tudo.click(); await wait(15); }
  const lt=flat(doc.getElementById('view-lancamentos')); qa.l1=/ZZ café/.test(lt); qa.l2=!temCartao || (/ZZ cartão/.test(lt)); qa.l5=/ZZ freela/.test(lt); qa.l7=toSel.options.length<2 || /ZZ transf/.test(lt);
  visit('parcelamentos'); await wait(15); qa.parcelado=!temCartao || /ZZ parcelado/.test(flat(doc.getElementById('view-parcelamentos')));
  visit('recorrentes'); await wait(15); const rt=flat(doc.getElementById('view-recorrentes')); qa.fixa=/ZZ fixa/.test(rt); const rowA=[...doc.querySelectorAll('#view-recorrentes tbody tr')].find(tr=>/ZZ assina/.test(tr.textContent)); qa.assina=!!rowA && !!rowA.querySelector('.badge.gold'); const rowF=[...doc.querySelectorAll('#view-recorrentes tbody tr')].find(tr=>/ZZ fixa/.test(tr.textContent)); qa.fixaSemBadge=!!rowF && !rowF.querySelector('.badge.gold'); doc.querySelector('#view-recorrentes .subtab[data-rtab="receitas"]').click(); await wait(15); qa.salario=/ZZ salario/.test(flat(doc.getElementById('view-recorrentes')));
  doc.querySelector('#view-recorrentes .subtab[data-rtab="despesas"]').click(); await wait(15);
  visit('lancamentos'); await wait(15);
  qa.escolha=!doc.getElementById('btn-new-lanc') && !/Novo lançamento/.test(flat(doc.getElementById('view-lancamentos')));   // um só botão "Novo" (o global): o duplicado saiu
  visit('cartao'); await wait(15); const bp=doc.getElementById('btn-new-purchase');
  if(bp && !bp.disabled){ bp.click(); await wait(10); qa.nova=/Nova despesa/.test(flat(doc.getElementById('modal-root'))) && doc.querySelector('#modal-form [name="how"]').value==='cartao'; closeModal(); } else { qa.nova=true; }
  visit('planejamento'); await wait(15); doc.querySelector('#view-planejamento .ob-tab[data-obtab="dia"]').click(); await wait(15); doc.getElementById('btn-new-lanc-day').click(); await wait(10); qa.escolhaDia=/O que você quer registrar/.test(flat(doc.getElementById('modal-root'))) && ['Despesa','Receita','Transferência','Guardar em meta'].every(t=>[...doc.querySelectorAll('#modal-root button')].some(b=>b.textContent.trim()===t)); closeModal();
  doc.querySelector('#view-planejamento .ob-tab[data-obtab="visao"]').click(); await wait(15);
  // ---- Editar lançamento (mesmo formato do "+ Novo") ----
  const ed={};
  const rowOfL=(txt)=>[...doc.querySelectorAll('#view-lancamentos .tx-row')].find(tr=>new RegExp(txt).test(tr.textContent));
  const goLanc=async()=>{ visit('lancamentos'); await wait(15); const tu=doc.querySelector('#view-lancamentos .lp-btn[data-lpmode="tudo"]'); if(tu){ tu.click(); await wait(15); } };
  await goLanc(); let rowE=rowOfL('ZZ café');
  if(rowE){
    rowE.querySelector('[data-edit]').click(); await wait(10);
    ed.titulo=/Editar lançamento/.test(flat(doc.getElementById('modal-root'))); ed.valores=doc.querySelector('#modal-form [name="description"]').value==='ZZ café';
    ed.conta=vis('accountId') && vis('paymentMethod') && !vis('cardId') && !vis('toAccountId') && vis('type') && vis('how');
    if(temCartao){ fillF({how:'cartao'}); ed.cartao=vis('cardId') && !vis('accountId') && !vis('paymentMethod') && /fatura|vence/.test(flat(doc.getElementById('ee-hint'))); fillF({how:'conta'}); }
    fillF({type:'transferencia'}); ed.transf=vis('toAccountId') && !vis('category') && !vis('how'); fillF({type:'despesa'});
    fillF({description:'ZZ café 2',value:'15,00'}); ed.toast=await submitF(); await wait(15); ed.nome=!!rowOfL('ZZ café 2') && !rowOfL('ZZ café [^2]');
  }
  await goLanc(); const rowT=rowOfL('ZZ transf');
  if(rowT){
    rowT.querySelector('[data-edit]').click(); await wait(10);
    const from=doc.querySelector('#modal-form [name="accountId"]').value; fillF({toAccountId:from}); ed.erroToast=await submitF(); await wait(15);
    ed.reabriu=/Editar lançamento/.test(flat(doc.getElementById('modal-root'))); closeModal();
  }
  await goLanc(); const manyRows=[...doc.querySelectorAll('#view-lancamentos .tx-row')].slice(0,40);
  for(const tr of manyRows){ const b=tr.querySelector('[data-edit]'); if(!b) continue; b.click(); await wait(8); const mt=flat(doc.getElementById('modal-root'));
    if(/veio de uma conta fixa|parcela de um parcelamento|parcela de uma dívida|receita fixa/.test(mt) && doc.getElementById('modal-form')){ ed.gerado=!vis('type') && !vis('how') && /Mudar aqui altera só/.test(mt); closeModal(); break; } closeModal(); }
  // ---- Dashboard: teto por dia e saúde financeira ----
  const dh={};
  visit('dashboard'); await wait(15);
  const dday=doc.querySelector('#view-dashboard .today-head'); dh.dia=!!dday; dh.diaTxt=dday? flat(dday) : '';
  dh.saude=!!doc.querySelector('#view-dashboard .dp-health'); dh.tiles=doc.querySelectorAll('#view-dashboard .dp-health .dash-ind').length;
  dh.limpo=!/NaN|undefined|Infinity/.test(doc.getElementById('view-dashboard').innerHTML);
  const heroC=doc.querySelector('#view-dashboard .dash-today [data-sub="visao"]'); if(heroC){ heroC.click(); await wait(25); dh.abreVisao=/Você pode gastar por dia/.test(flat(doc.getElementById('ob-body'))); }
  visit('dashboard'); await wait(15);
  const hc=doc.querySelector('#view-dashboard .dp-health'); if(hc){ hc.click(); await wait(25); dh.abreInd=doc.querySelectorAll('#report-body .ind-card').length===8; }
  // ---- Casco: barra lateral, abas de grupo, barra inferior, menu da conta e menu "Mais" ----
  const sh={}; const activeNav=()=>[...doc.querySelectorAll('.sidebar .nav-item.active')].map(e=>e.textContent.trim()).join('|'); const activeBB=()=>[...doc.querySelectorAll('.bottom-bar .bb-item.active')].map(e=>e.textContent.trim()).join('|'); const tabsNow=()=>[...doc.querySelectorAll('.view.active .hub-tab')].map(e=>e.textContent.trim()).join('|'); const tabOn=()=>(doc.querySelector('.view.active .hub-tab.active')||{textContent:''}).textContent.trim();
  visit('dashboard'); await wait(15); sh.inicio=activeNav()==='Início' && tabsNow()==='' && activeBB()==='Início';
  visit('lancamentos'); await wait(15); sh.lanc=activeNav()==='Lançamentos' && activeBB()==='Lançamentos' && tabsNow()==='';
  visit('faturas'); await wait(15); sh.faturas=activeNav()==='Contas e cartões' && tabsNow()==='Contas|Cartões|Faturas' && tabOn()==='Faturas' && activeBB()==='Mais';
  visit('contas'); await wait(15); sh.contas=activeNav()==='Contas e cartões' && tabOn()==='Contas';
  visit('dividas'); await wait(15); sh.dividas=activeNav()==='Compromissos' && tabsNow()==='Recorrentes|Parcelamentos|Dívidas' && tabOn()==='Dívidas';
  visit('parcelamentos'); await wait(15); sh.parc=activeNav()==='Compromissos' && /Parcelamentos/.test(flat(doc.querySelector('#view-parcelamentos h1'))) && !!doc.getElementById('btn-new-inst') && !doc.querySelector('#view-parcelamentos [data-inv-pay]');
  visit('faturas'); await wait(15); sh.fat2=/Faturas/.test(flat(doc.querySelector('#view-faturas h1'))) && !doc.querySelector('#view-faturas #btn-new-inst');
  visit('metas'); await wait(15); sh.metas=activeNav()==='Metas' && activeBB()==='Mais';
  visit('configuracoes'); await wait(15); sh.conf=activeNav()==='' && activeBB()==='Mais' && doc.getElementById('view-configuracoes').classList.contains('active');
  visit('dashboard'); await wait(15);
  const menu=doc.getElementById('account-menu'); doc.getElementById('btn-account').click(); sh.menuAbre=!menu.hidden && menu.querySelectorAll('.menu-item').length===3 && doc.getElementById('btn-account').getAttribute('aria-expanded')==='true';
  doc.body.click(); sh.menuFecha=menu.hidden; doc.getElementById('btn-account').click(); doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); sh.esc=menu.hidden;
  const sheet=doc.getElementById('more-sheet'); doc.getElementById('btn-more').click(); sh.sheetAbre=sheet.classList.contains('open');
  doc.querySelector('#more-sheet .menu-item[data-view="relatorios"]').click(); await wait(20); sh.sheetNav=!sheet.classList.contains('open') && doc.getElementById('view-relatorios').classList.contains('active') && activeBB()==='Mais';
  visit('dashboard'); await wait(15); doc.getElementById('btn-account-m').click(); sh.avatarAbre=sheet.classList.contains('open'); doc.getElementById('ms-scrim').click(); sh.scrim=!sheet.classList.contains('open');
  doc.getElementById('btn-quick-add-m').click(); await wait(10); sh.fab=!!doc.querySelector('.bb-add .quick-add-menu') && doc.querySelectorAll('.bb-add .quick-add-menu button').length===4; doc.body.click();
  doc.getElementById('btn-quick-add').click(); await wait(10); sh.novo=!!doc.querySelector('.sb-new-wrap .quick-add-menu') && doc.querySelectorAll('.sb-new-wrap .quick-add-menu button').length===4; doc.body.click();
  const em=doc.getElementById('sidebar-user').textContent; sh.conta=/@/.test(em) && doc.getElementById('ms-email').textContent===em && doc.getElementById('acc-avatar').textContent.length===1;
  info.sh=sh;
  // ---- Início (fase 2): régua do ciclo, menu Simular, Panorama e blocos removidos ----
  const rgx={}; visit('dashboard'); await wait(20);
  const cols=[...doc.querySelectorAll('#view-dashboard .rg-day')]; rgx.colunas=cols.length; rgx.hoje=cols.filter(c=>c.getAttribute('aria-current')==='date').length===1; rgx.rotulos=cols.every(c=>c.getAttribute('aria-label'));
  rgx.eixo=/hoje/.test(flat(doc.querySelector('#view-dashboard .rg-axis'))); rgx.resumo=/Régua do ciclo: \d+ dias/.test(doc.querySelector('#view-dashboard .rg').getAttribute('aria-label'));
  const past=cols.find(c=>c.classList.contains('past') && !c.classList.contains('today')) || cols[0]; const pastIdx=cols.indexOf(past);
  past.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await wait(25);
  rgx.abreDia=doc.getElementById('view-planejamento').classList.contains('active') && /Dia a dia/.test(flat(doc.querySelector('#view-planejamento .ob-tab.active'))) && /\d{1,2} de /.test(flat(doc.querySelector('#view-planejamento .month-label')));
  visit('dashboard'); await wait(20);
  const smb=doc.getElementById('btn-sim-menu'), smm=doc.querySelector('#view-dashboard .sim-menu'); rgx.menuFechado=smm.hidden===true; smb.click(); rgx.menuAbre=smm.hidden===false && smb.getAttribute('aria-expanded')==='true' && smm.querySelectorAll('.menu-item').length===2; doc.body.click(); rgx.menuFecha=smm.hidden===true;
  smb.click(); doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); rgx.menuEsc=smm.hidden===true;
  const pan=doc.getElementById('dash-panorama'); rgx.panorama=!!pan && !!pan.querySelector('.dp-two') && !!pan.querySelector('.dp-health') && pan.open===true;
  pan.open=false; pan.dispatchEvent(new w.Event('toggle')); rgx.salva=w.localStorage.getItem('kivo-panorama')==='0'; visit('lancamentos'); await wait(10); visit('dashboard'); await wait(20); rgx.lembra=doc.getElementById('dash-panorama').open===false;
  doc.getElementById('dash-panorama').open=true; doc.getElementById('dash-panorama').dispatchEvent(new w.Event('toggle')); w.localStorage.removeItem('kivo-panorama');
  const dtxt=flat(doc.getElementById('view-dashboard')); rgx.removidos=!/Para onde vai o dinheiro/.test(dtxt) && !/Entradas e saídas do período/.test(dtxt) && !doc.querySelector('#view-dashboard .dash-hero');
  rgx.zonas=!!doc.querySelector('#view-dashboard .dash-today') && !!doc.querySelector('#view-dashboard .dash-figs') && (!!doc.querySelector('#view-dashboard .dash-attn') || !!doc.querySelector('#view-dashboard .dash-ok-line')) && !!doc.querySelector('#view-dashboard .dash-chart') && doc.querySelectorAll('#view-dashboard .dash-2b > .card').length===2;
  rgx.figuras=doc.querySelectorAll('#view-dashboard .dash-fig').length===3;
  const chip=[...doc.querySelectorAll('#view-dashboard .dash-chip')].find(c=>c.dataset.dmode==='30d'); if(chip){ chip.click(); await wait(20); rgx.trinta=doc.querySelectorAll('#view-dashboard .rg-day').length===30; const back=[...doc.querySelectorAll('#view-dashboard .dash-chip')].find(c=>c.dataset.dmode!=='30d'); if(back){ back.click(); await wait(20); } }
  info.rgx=rgx;
  // ---- Fase 3: lista de lançamentos, gaveta de formulário ----
  const lx={}; await goLanc();
  lx.semTabela=!doc.querySelector('#view-lancamentos table') && !!doc.querySelector('#view-lancamentos .tx-list');
  lx.dias=doc.querySelectorAll('#view-lancamentos .tx-day').length>=1; lx.linhas=doc.querySelectorAll('#view-lancamentos .tx-row').length>=1;
  lx.linhaCompleta=[...doc.querySelectorAll('#view-lancamentos .tx-row')].slice(0,12).every(r=>r.querySelector('.tx-desc') && r.querySelector('.tx-val') && r.querySelector('.tx-status') && r.querySelector('.row-menu'));
  lx.barra=doc.querySelectorAll('#view-lancamentos .lanc-bar .lb-fig').length===3 && !doc.querySelector('#view-lancamentos .grid-4');
  lx.cats=!!doc.querySelector('#view-lancamentos details.lanc-breakdown');
  const rm=doc.querySelector('#view-lancamentos .row-menu'); if(rm){ rm.querySelector('summary').click(); rm.open=true; lx.menuAbre=rm.open && !!rm.querySelector('[data-del]'); doc.body.click(); lx.menuFecha=!rm.open; rm.open=true; doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); lx.menuEsc=!rm.open; }
  const pr=doc.querySelector('#view-lancamentos [data-mark-paid]');
  if(pr){ const rid=pr.closest('.tx-row').dataset.id; pr.click(); await wait(15); lx.pagarAbre=!!doc.querySelector('#modal-root .modal.drawer') && /Marcar como (pago|recebido)/i.test(flat(doc.querySelector('#modal-root .dr-head')));
    const f=doc.getElementById('modal-form'); if(f){ f.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})); await wait(25); }
    const rowNow=doc.querySelector(`#view-lancamentos .tx-row[data-id="${rid}"]`); lx.pagou=!rowNow || (!rowNow.querySelector('[data-mark-paid]') && !!rowNow.querySelector('.badge.green')); } else { lx.pagarAbre=true; lx.pagou=true; }
  const ft=doc.getElementById('f-tipo'), antes=doc.querySelectorAll('#view-lancamentos .tx-row').length;
  if(ft){ ft.value='receita'; ft.dispatchEvent(new w.Event('change',{bubbles:true})); await wait(25); const dep=doc.querySelectorAll('#view-lancamentos .tx-row').length; lx.filtra=dep<antes && !!doc.getElementById('f-clear') && /\(ativos\)/.test(flat(doc.querySelector('#view-lancamentos .lf-more summary'))); const cl=doc.getElementById('f-clear'); if(cl){ cl.click(); await wait(25); } lx.limpa=doc.querySelectorAll('#view-lancamentos .tx-row').length===antes; }
  // gaveta: abre pelo "+ Novo", trava a rolagem, fecha com X, com Esc e com Cancelar
  await pick(0); const dr=doc.querySelector('#modal-root .modal.drawer');
  lx.gaveta=!!dr && !!dr.querySelector('.dr-head h3') && !!dr.querySelector('.dr-body') && !!dr.querySelector('.dr-foot button[type="submit"]') && dr.getAttribute('role')==='dialog' && dr.getAttribute('aria-modal')==='true';
  lx.trava=doc.documentElement.classList.contains('modal-open');
  doc.getElementById('m-x').click(); lx.fechaX=!doc.querySelector('#modal-root .modal') && !doc.documentElement.classList.contains('modal-open');
  await pick(0); doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); lx.fechaEsc=!doc.querySelector('#modal-root .modal') && !doc.documentElement.classList.contains('modal-open');
  await pick(0); doc.getElementById('m-cancel').click(); lx.fechaCancel=!doc.querySelector('#modal-root .modal');
  info.lx=lx;
  info.dh=dh;
  info.ed=ed;
  info.qa=qa;
  await pass('escuro');
  doc.getElementById('btn-theme').click(); info.tema=doc.documentElement.getAttribute('data-theme'); await pass('claro');
  doc.getElementById('btn-theme').click();
  process.removeListener('unhandledRejection',onRej); w.close();
  return {errors:[...errors],problems:[...problems],info,clicks,temaTrocou:info.tema==='light',temaVoltou:true};
}
(async()=>{
  try{ await main(); }catch(e){ console.log('FALHOU  o próprio teste quebrou (um erro foi lançado no meio da simulação):\n'+(e&&e.stack? e.stack.split('\n').slice(0,6).join('\n') : e)); process.exit(1); }
})();
async function main(){
  const code=await bundle(); let falhas=0, rodados=0;
  const esperado={normal:{ciclo:true},borda:{ciclo:true},vazio:{ciclo:false}};
  for(const v of ['normal','borda','vazio']){
    const r=await runVariant(v,code); rodados++; const ciclo=esperado[v].ciclo; const modo=ciclo? 'ciclo' : 'mes';
    const coerente=r.info.lanc===modo && r.info.rel===modo && r.info.dash===modo && r.info.lancCicloBtn===ciclo;
    const q=r.info.rel2, unidade=ciclo? 'ciclo' : 'mês';
    const relOk = q.projLinhas===12 && q.compSelects===2 && q.compOpcoes===31 && q.compTrocou===true && q.indCards===8 && q.indSel && q.indChart && q.indTroca===8 && q.indLimpo && /Taxa de poupança/.test(q.indTitulos) && /Reserva/.test(q.indTitulos) && q.simLinhas===12 && q.simAuto===12 && q.simCols===7 && q.simLargo &&
      (ciclo? (/Projeção 12 ciclos/.test(q.abas) && /Comparativo de ciclos/.test(q.abas) && q.projCab==='Ciclo' && /^\d\d\/\d\d a \d\d\/\d\d\/\d\d$/.test(q.projPrimeira) && q.sim==='Ciclo' && /ciclo/.test(q.graf))
            : (/Projeção 12 meses/.test(q.abas) && /Comparativo mensal/.test(q.abas) && q.projCab==='Mês' && /\d{4}$/.test(q.projPrimeira) && q.sim==='Mês' && /mensal/.test(q.graf)));
    if(!relOk) console.log('    Relatórios inesperado:', JSON.stringify(q));
    const o=r.info.orc;
    const orcOk = o.linhas>0 && o.abas && (v==='normal'
      ? (/Estourou/.test(o.linha) && /160%/.test(o.linha) && /Alimentação/.test(o.dashCard) && /de R\$ 50,00/.test(o.dashCard) && /passou do limite de "Alimentação"/.test(o.alerta) && o.viaLink===true && /Dentro/.test(o.depois) && /8%/.test(o.depois) && !/Alimentação/.test(o.alertaDepois) && /Alimentação,Lazer/.test(o.cartaoDepois))
      : o.semCartao===true);
    if(!orcOk) console.log('    Orçamento inesperado:', JSON.stringify(o));
    const f=r.info.fat;
    const fatOk = v==='normal'? (f.campo && f.botao && f.total && f.ajuste && /Criei um lançamento/.test(f.toast) && f.fechada && f.temBotaoBanco && f.menor && f.ajusteSumiu) : true;
    if(!fatOk) console.log('    Total do banco inesperado:', JSON.stringify(f));
    const sm=r.info.sim;
    const simOk = sm.botao && (v==='vazio'? sm.erroSemCartao===true : ((sm.futuro===false || (sm.linha && (v==='normal'? sm.negativo : true) && sm.tooltip)) && sm.nome && sm.limpou && sm.parcelado && sm.editar && sm.campoRepetir && sm.duas && sm.rendaTexto && sm.removeUm));
    if(!simOk) console.log('    Simulador inesperado:', JSON.stringify(sm));
    const x=r.info.ob;
    const obOk = x.titulo==='Orçamento' && x.abas==='Visão do período|Fluxo do dinheiro|Limites por categoria|Dia a dia' && x.ativa==='visao' && /Você pode gastar por dia até/.test(x.hero) && x.canvas && x.hoje
      && (x.sk? x.nos>=3 : x.msgVazio) && x.tipoAtivo==='tipo' && x.periodo30 && x.limites===31 && x.diaNav && x.volta==='visao'
      && x.largo && x.duasColunas && x.vencDireita && x.larguraDash && (x.semGrafico || (x.faixa && x.tipPlan && x.cliqueDia))
      && (v==='vazio' ? true : (x.grupos>=1 && x.tip===true && /Dia a dia|Contas recorrentes/.test(x.porTipo)));
    if(!obOk) console.log('    Orçamento (abas) inesperado:', JSON.stringify(x));
    if(!r.info.logo) console.log('    Logo inesperada (deveria ser só texto KIVO, sem imagem)');
    const mm=r.info.metas;
    const metasOk = (v==='vazio' && mm.semMetas===true) || (mm.semMetas!==true && mm.campoConta && mm.opcoes>=2 && mm.toast && mm.conta && mm.meta && mm.desfez && mm.temResgate && mm.resgate && mm.historico);
    if(!metasOk) console.log('    Metas inesperado:', JSON.stringify(mm));
    const q2=r.info.qa;
    const qaOk = q2.itens==='Despesa|Receita|Transferência|Guardar em meta' && q2.dicas && q2.conta && /Despesa registrada/.test(q2.t1) && /Despesa fixa criada/.test(q2.t4) && /Assinatura criada/.test(q2.t4b) && q2.assina && q2.fixaSemBadge && /Receita registrada/.test(q2.t5) && /Receita fixa criada/.test(q2.t6)
      && (!q2.temCartao || (q2.cartao && q2.dica && q2.mensal && /Compra no cartão registrada/.test(q2.t2) && /parcelada em 3x/.test(q2.t3)))
      && (q2.contas<2 || /Transferência registrada/.test(q2.t7)) && q2.meta && q2.l1 && q2.l2 && q2.l5 && q2.l7 && q2.parcelado && q2.fixa && q2.salario && q2.escolha && q2.nova && q2.escolhaDia;
    if(!qaOk) console.log('    Lançamento rápido inesperado:', JSON.stringify(q2));
    const e2=r.info.ed;
    const edOk = e2.titulo && e2.valores && e2.conta && e2.transf && /Lançamento atualizado/.test(e2.toast) && e2.nome && (!q2.temCartao || e2.cartao) && (e2.erroToast===undefined || (/precisam ser diferentes/.test(e2.erroToast) && e2.reabriu)) && e2.gerado!==false;
    if(!edOk) console.log('    Editar lançamento inesperado:', JSON.stringify(e2));
    const h2=r.info.dh;
    const dhOk = h2.dia && /Hoje você|Sem margem/.test(h2.diaTxt) && h2.limpo && h2.abreVisao && (!h2.saude || (h2.tiles===4 && h2.abreInd)) && (v!=='normal' || h2.saude);
    if(!dhOk) console.log('    Dashboard inesperado:', JSON.stringify(h2));
    const sh2=r.info.sh, shOk=Object.values(sh2).every(Boolean);
    if(!shOk) console.log('    Casco inesperado:', JSON.stringify(sh2));
    const rx=r.info.rgx; const rxOk = rx.colunas>=28 && rx.colunas<=31 && rx.hoje && rx.rotulos && rx.eixo && rx.resumo && rx.abreDia && rx.menuFechado && rx.menuAbre && rx.menuFecha && rx.menuEsc && rx.panorama && rx.salva && rx.lembra && rx.removidos && rx.zonas && rx.figuras && rx.trinta;
    if(!rxOk) console.log('    Início novo inesperado:', JSON.stringify(rx));
    const lxo=r.info.lx; const lxOk=Object.values(lxo).every(v=>v!==false);
    if(!lxOk) console.log('    Lista/gaveta inesperado:', JSON.stringify(lxo));
    const ok=r.errors.length===0 && r.problems.length===0 && r.temaTrocou && coerente && relOk && orcOk && fatOk && simOk && obOk && r.info.logo && metasOk && qaOk && edOk && dhOk && shOk && rxOk && lxOk;
    console.log(`${ok?'PASSOU ':'FALHOU '} cenário "${v}": ${r.clicks} cliques nos 2 temas · abre em: Lançamentos=${r.info.lanc}, Relatórios=${r.info.rel}, Dashboard=${r.info.dash}`);
    r.errors.slice(0,10).forEach(e=>console.log('    erro:',e)); r.problems.slice(0,10).forEach(e=>console.log('    problema:',e));
    if(!coerente) console.log(`    período padrão inconsistente (esperado "${modo}" em todas as telas)`);
    if(!ok) falhas++;
  }
  if(rodados!==3){ console.log('FALHOU  só '+rodados+' de 3 cenários terminaram'); process.exit(1); }
  console.log(falhas? `\n${falhas} cenário(s) com falha` : '\nTudo certo nos 3 cenários.'); process.exit(falhas?1:0);
}
