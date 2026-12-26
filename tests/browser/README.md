# Teste de layout em navegador real (opcional)

Os testes de `npm test` rodam num navegador simulado (jsdom), que **não calcula posição nem tamanho** na tela.
Este teste abre o app de verdade no Chromium e confere o que o jsdom não vê: nada estoura a largura, os menus ficam dentro da tela e clicáveis, os formulários cabem.

Requer Python com Playwright (`pip install playwright && playwright install chromium`).

    cd tests && npm install        # uma vez (inclui as fontes usadas na captura)
    node browser/build.js          # monta o app com dados de exemplo
    python3 browser/layout_check.py
