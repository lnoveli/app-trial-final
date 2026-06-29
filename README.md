# Shape Rugby

PWA premium mobile-first para iPhone, criado apenas com HTML5, CSS moderno, JavaScript ES2023, LocalStorage, Service Worker e Canvas.

## Recursos

- Treinos A, B e C carregados de `data/workouts.json`.
- Execucao com um exercicio por vez, registro por serie, RPE, RIR, peso e repeticoes.
- Cronometro circular de descanso com vibracao e som opcional pelo navegador.
- Historico local com volume, tonelagem, duracao, PRs, descanso medio e series.
- Estatisticas em Canvas sem bibliotecas externas.
- Calendario mensal, peso corporal, fotos locais, checklist, parametros e backup JSON.
- Manifest, Apple meta tags, safe areas, dark mode e Service Worker para uso offline.

## Como rodar

Use qualquer servidor estatico. Exemplo:

```bash
python3 -m http.server 4173
```

Abra `http://localhost:4173` no Safari ou em um navegador de desktop. No iPhone, publique em GitHub Pages e use "Adicionar a Tela de Inicio".

## Estrutura

```text
index.html
manifest.json
sw.js
data/workouts.json
styles/base.css
styles/layout.css
styles/components.css
styles/animations.css
js/app.js
js/storage.js
js/timer.js
js/charts.js
js/workout.js
js/history.js
js/statistics.js
js/progression.js
js/calendar.js
js/ui.js
js/utils.js
icons/icon.svg
```

## Dados

Todos os dados do usuario ficam no `localStorage` do navegador. Use a tela "Mais" para exportar/importar backup JSON ou limpar dados locais.
