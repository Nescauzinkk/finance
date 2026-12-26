"""Teste de layout em navegador real (Chromium via Playwright). Não faz parte do `npm test`.
Uso: node tests/browser/build.js && python3 tests/browser/layout_check.py
Confere, em celular, tablet e computador: nada estoura a largura da tela, menus e botões ficam visíveis e clicáveis,
formulários cabem na tela e não há erro no console."""
import os, sys, subprocess, time, json
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); APP=os.path.join(HERE,'.app'); FAKE=os.environ.get('FAKE','2026-12-08T15:00:00')
state=open(os.path.join(APP,'state.json')).read()
VIEWS=[('dashboard',None),('lancamentos',None),('contas',None),('cartao','contas'),('faturas','contas'),('planejamento',None),('recorrentes',None),('parcelamentos','recorrentes'),('dividas','recorrentes'),('metas',None),('relatorios',None),('configuracoes',None)]
SIZES=[('celular',390,844),('tablet',820,1180),('computador',1440,900)]
OVERFLOW_JS="""()=>{const vw=document.documentElement.clientWidth, out=[]; const root=document.querySelector('.view.active')||document.body;
  const scrolls=(el)=>{ for(let e=el.parentElement;e&&e!==root.parentElement;e=e.parentElement){ const o=getComputedStyle(e).overflowX; if(o==='auto'||o==='scroll'||o==='hidden') return true; } return false; };
  root.querySelectorAll('*').forEach(el=>{ const r=el.getBoundingClientRect(); if(r.width===0||r.height===0) return; const cs=getComputedStyle(el); if(cs.visibility==='hidden'||cs.display==='none'||cs.position==='fixed') return; const dc=el.closest('details:not([open])'); if(dc && !el.closest('summary')) return;   /* conteúdo de um <details> fechado não aparece */
    if(r.right>vw+1 && !scrolls(el)) out.push((el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\\s+/).slice(0,2).join('.'):'')+' → direita em '+Math.round(r.right)+'px (tela '+vw+'px) "'+(el.textContent||'').trim().slice(0,28)+'"')); });
  return {scroll: document.documentElement.scrollWidth>vw+1, sw: document.documentElement.scrollWidth, vw, out: out.slice(0,6)}}"""
def go(pg,view,group,mobile):
    sel=f'.bb-item[data-view="{view}"]' if mobile else f'.nav-item[data-view="{view}"]'
    if view=='configuracoes':
        if mobile: pg.click('#btn-more'); pg.wait_for_timeout(250); pg.click('#more-sheet .menu-item[data-view="configuracoes"]')
        else: pg.click('#btn-account'); pg.wait_for_timeout(200); pg.click('#account-menu .menu-item[data-view="configuracoes"]')
    elif pg.query_selector(sel) and pg.is_visible(sel): pg.click(sel)
    elif group:
        gsel=f'.bb-item[data-view="{group}"]' if mobile else f'.nav-item[data-view="{group}"]'
        if mobile and not (pg.query_selector(gsel) and pg.is_visible(gsel)): pg.click('#btn-more'); pg.wait_for_timeout(250); pg.click(f'#more-sheet .menu-item[data-view="{group}"]')
        else: pg.click(gsel)
        pg.wait_for_timeout(300); pg.click(f'.view.active .hub-tab[data-view="{view}"]')
    elif mobile: pg.click('#btn-more'); pg.wait_for_timeout(250); pg.click(f'#more-sheet .menu-item[data-view="{view}"]')
    else: pg.click(f'.nav-item[data-view="{view}"]')
    pg.wait_for_timeout(500); pg.evaluate("document.getElementById('modal-root').innerHTML=''")
def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8799','--directory',APP],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2); problems=[]
    try:
        with sync_playwright() as p:
            b=p.chromium.launch()
            for nome,w,h in SIZES:
                mobile=w<=900; ctx=b.new_context(viewport={'width':w,'height':h}); pg=ctx.new_page(); errs=[]
                pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and '404' not in m.text else None)
                pg.clock.install(time=FAKE); pg.add_init_script(f"window.__STATE={state}; try{{localStorage.setItem('kivo-theme','dark')}}catch(e){{}}")
                pg.goto('http://localhost:8799/index.html'); pg.wait_for_selector('.bottom-bar' if mobile else '.sidebar'); pg.wait_for_timeout(800); pg.evaluate("document.getElementById('modal-root').innerHTML=''")
                for view,group in VIEWS:
                    try: go(pg,view,group,mobile)
                    except Exception as e: problems.append(f'[{nome}] {view}: não consegui abrir a tela ({str(e).splitlines()[0][:90]})'); continue
                    r=pg.evaluate(OVERFLOW_JS)
                    if r['scroll'] or r['out']: problems.append(f"[{nome}] {view}: estoura a largura (página {r['sw']}px em tela de {r['vw']}px) {r['out'][:3]}")
                # menu "Novo": cada item precisa estar visível, dentro da tela, e abrir um formulário que cabe
                pg.evaluate("document.getElementById('modal-root').innerHTML=''")
                for i in range(4):
                    try:
                        pg.click('#btn-quick-add-m' if mobile else '#btn-quick-add'); pg.wait_for_timeout(250)
                        it=pg.query_selector_all('.quick-add-menu button')[i]; box=it.bounding_box()
                        if not box or box['y']<0 or box['y']+box['height']>h or box['x']<0 or box['x']+box['width']>w: problems.append(f"[{nome}] menu Novo: o item {i+1} está fora da tela ({box})")
                        it.click(timeout=4000); pg.wait_for_timeout(400)
                        m=pg.query_selector('#modal-root .modal, #modal-root .drawer')
                        if m:
                            mb=m.bounding_box()
                            if mb and (mb['x']<-1 or mb['x']+mb['width']>w+1 or mb['y']<-1 or mb['y']+mb['height']>h+1): problems.append(f"[{nome}] formulário {i+1} não cabe na tela ({[round(v) for v in mb.values()]})")
                        pg.evaluate("document.getElementById('modal-root').innerHTML=''"); pg.keyboard.press('Escape')
                    except Exception as e: problems.append(f'[{nome}] menu Novo, item {i+1}: {str(e).splitlines()[0][:100]}')
                if errs: problems.append(f'[{nome}] erros no console: {errs[:2]}')
                ctx.close()
            b.close()
    finally: srv.terminate()
    print('\n'.join(problems) if problems else 'LAYOUT OK: nada estoura a largura, menus visíveis e formulários cabem, sem erros no console.'); print(f'\n{len(problems)} problema(s)'); sys.exit(1 if problems else 0)
main()
