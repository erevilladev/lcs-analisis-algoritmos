# Análisis de Algoritmos: LCS

Comparativa de rendimiento entre distintas implementaciones de la Subsecuencia Común Más Larga.

## Estructura

* `datasets/`: pares de cadenas `X` e `Y` en serie `micro` (longitudes 10–20) y `macro` (longitudes 100–2000).
* `src/`:
  * `lcs.js`: algoritmos (fuerza bruta, programación dinámica tabular y optimizada en espacio).
  * `index.js`: ejecución de benchmarks y generación de métricas.
  * `test.js`: verificación de resultados entre enfoques.
* `results/`: datos exportados (`.csv`, `.json`) y gráficas comparativas (`.png`, `.svg`).

## Uso

```bash
npm install
npm start        # Ejecuta benchmarks y genera resultados
node src/test.js # Verifica que todos los algoritmos devuelvan el mismo resultado
