const fs = require("fs");
const path = require("path");
const { performance } = require("perf_hooks");
const { lcsRecursivo, lcsHirschberg, lcsProgramacionDinamica } = require("./lcs");

function crearGeneradorPRNG(semilla) {
  let estado = semilla % 2147483647;
  if (estado <= 0) estado += 2147483646;
  return function () {
    estado = (estado * 16807) % 2147483647;
    return (estado - 1) / 2147483646;
  };
}

function generarCadena(longitud, alfabeto, aleatorio) {
  let resultado = "";
  for (let i = 0; i < longitud; i++) {
    const indice = Math.floor(aleatorio() * alfabeto.length);
    resultado += alfabeto[indice];
  }
  return resultado;
}

function medirEjecucion(funcion, X, Y, repeticiones = 3) {
  let mejorTiempoMs = Infinity;
  let picoHeapDeltaBytes = 0;
  let resultadoFinal = null;

  for (let r = 0; r < repeticiones; r++) {
    if (global.gc) {
      global.gc();
    }
    const memAntes = process.memoryUsage().heapUsed;
    const t0 = performance.now();
    const res = funcion(X, Y);
    const t1 = performance.now();
    const memDespues = process.memoryUsage().heapUsed;

    const tiempoMs = t1 - t0;
    if (tiempoMs < mejorTiempoMs) {
      mejorTiempoMs = tiempoMs;
    }
    const deltaHeap = Math.max(0, memDespues - memAntes);
    if (deltaHeap > picoHeapDeltaBytes) {
      picoHeapDeltaBytes = deltaHeap;
    }
    resultadoFinal = res;
  }

  const memoriaPicoKB = Math.max(
    resultadoFinal.memoriaEstructuraBytes / 1024,
    picoHeapDeltaBytes / 1024
  );

  return {
    tiempoMs: Number(mejorTiempoMs.toFixed(4)),
    memoriaEstructuraKB: Number((resultadoFinal.memoriaEstructuraBytes / 1024).toFixed(3)),
    memoriaPicoKB: Number(memoriaPicoKB.toFixed(3)),
    longitudLCS: resultadoFinal.longitud,
    llamadas: resultadoFinal.llamadas || null
  };
}

function generarSVG(datos, titulo, ejeY, campoA, campoB, campoC, usarLog = false) {
  const ancho = 760;
  const alto = 420;
  const margen = { top: 50, right: 190, bottom: 60, left: 85 };
  const w = ancho - margen.left - margen.right;
  const h = alto - margen.top - margen.bottom;

  const valores = [];
  for (const d of datos) {
    if (d[campoA] !== null && d[campoA] > 0) valores.push(d[campoA]);
    if (d[campoB] !== null && d[campoB] > 0) valores.push(d[campoB]);
    if (d[campoC] !== null && d[campoC] > 0) valores.push(d[campoC]);
  }

  const minVal = usarLog ? Math.min(...valores) * 0.8 : 0;
  const maxVal = Math.max(...valores) * 1.15;

  function escalarY(val) {
    if (usarLog) {
      const logMin = Math.log10(Math.max(1e-4, minVal));
      const logMax = Math.log10(maxVal);
      const logV = Math.log10(Math.max(1e-4, val));
      return margen.top + h - ((logV - logMin) / (logMax - logMin)) * h;
    }
    return margen.top + h - (val / maxVal) * h;
  }

  function escalarX(idx) {
    if (datos.length === 1) return margen.left + w / 2;
    return margen.left + (idx / (datos.length - 1)) * w;
  }

  let lineasGrid = "";
  const numLineas = 5;
  for (let i = 0; i <= numLineas; i++) {
    const y = margen.top + (i / numLineas) * h;
    let etiquetaVal;
    if (usarLog) {
      const logMin = Math.log10(Math.max(1e-4, minVal));
      const logMax = Math.log10(maxVal);
      const val = Math.pow(10, logMax - (i / numLineas) * (logMax - logMin));
      etiquetaVal = val >= 100 ? val.toFixed(0) : val >= 1 ? val.toFixed(2) : val.toFixed(4);
    } else {
      const val = maxVal * (1 - i / numLineas);
      etiquetaVal = val >= 100 ? val.toFixed(0) : val.toFixed(2);
    }
    lineasGrid += `<line x1="${margen.left}" y1="${y}" x2="${margen.left + w}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
    lineasGrid += `<text x="${margen.left - 10}" y="${y + 4}" text-anchor="end" font-family="Arial, sans-serif" font-size="11" fill="#475569">${etiquetaVal}</text>`;
  }

  let etiquetasX = "";
  datos.forEach((d, idx) => {
    const x = escalarX(idx);
    etiquetasX += `<line x1="${x}" y1="${margen.top + h}" x2="${x}" y2="${margen.top + h + 5}" stroke="#64748b" stroke-width="1"/>`;
    etiquetasX += `<text x="${x}" y="${margen.top + h + 22}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#334155">${d.longitud}</text>`;
  });

  function construirSerie(campo, color) {
    const puntos = [];
    let circulos = "";
    datos.forEach((d, idx) => {
      if (d[campo] !== null && d[campo] !== undefined) {
        const x = escalarX(idx);
        const y = escalarY(d[campo]);
        puntos.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        circulos += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${color}"/>`;
      }
    });
    if (puntos.length === 0) return "";
    return `<polyline fill="none" stroke="${color}" stroke-width="2.5" points="${puntos.join(" ")}"/>${circulos}`;
  }

  const serieA = campoA ? construirSerie(campoA, "#dc2626") : "";
  const serieB = construirSerie(campoB, "#2563eb");
  const serieC = construirSerie(campoC, "#16a34a");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ancho} ${alto}" width="100%" height="auto">
  <rect width="${ancho}" height="${alto}" fill="#ffffff"/>
  <text x="${ancho / 2}" y="26" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#000000">${titulo}</text>
  ${lineasGrid}
  <line x1="${margen.left}" y1="${margen.top}" x2="${margen.left}" y2="${margen.top + h}" stroke="#475569" stroke-width="1.5"/>
  <line x1="${margen.left}" y1="${margen.top + h}" x2="${margen.left + w}" y2="${margen.top + h}" stroke="#475569" stroke-width="1.5"/>
  ${etiquetasX}
  <text x="${margen.left + w / 2}" y="${alto - 14}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#000000">Longitud de las cadenas (m = n)</text>
  <text x="20" y="${margen.top + h / 2}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#000000" transform="rotate(-90 20 ${margen.top + h / 2})">${ejeY}</text>
  ${serieA}
  ${serieB}
  ${serieC}
  <g transform="translate(${margen.left + w + 18}, ${margen.top + 20})">
    ${campoA ? `<line x1="0" y1="0" x2="18" y2="0" stroke="#dc2626" stroke-width="2.5"/><circle cx="9" cy="0" r="3.5" fill="#dc2626"/><text x="25" y="4" font-family="Arial, sans-serif" font-size="11" fill="#000000">Version A (Recursiva)</text>` : ""}
    <line x1="0" y1="${campoA ? 26 : 0}" x2="18" y2="${campoA ? 26 : 0}" stroke="#2563eb" stroke-width="2.5"/><circle cx="9" cy="${campoA ? 26 : 0}" r="3.5" fill="#2563eb"/><text x="25" y="${campoA ? 30 : 4}" font-family="Arial, sans-serif" font-size="11" fill="#000000">Version B (Hirschberg)</text>
    <line x1="0" y1="${campoA ? 52 : 26}" x2="18" y2="${campoA ? 52 : 26}" stroke="#16a34a" stroke-width="2.5"/><circle cx="9" cy="${campoA ? 52 : 26}" r="3.5" fill="#16a34a"/><text x="25" y="${campoA ? 56 : 30}" font-family="Arial, sans-serif" font-size="11" fill="#000000">Version C (PD Tabular)</text>
  </g>
</svg>`;
}

function ejecutarExperimentos() {
  const dirResultados = path.join(__dirname, "..", "results");
  const dirDatasets = path.join(__dirname, "..", "datasets");
  if (!fs.existsSync(dirResultados)) fs.mkdirSync(dirResultados, { recursive: true });
  if (!fs.existsSync(dirDatasets)) fs.mkdirSync(dirDatasets, { recursive: true });

  const alfabeto = "ACGT";
  const aleatorio = crearGeneradorPRNG(202611);

  const longitudesMicro = [10, 12, 14, 16, 18, 20];
  const longitudesMacro = [100, 250, 500, 1000, 1500, 2000];

  const resultadosMicro = [];
  const resultadosMacro = [];
  const datasetsGuardados = [];

  console.log("=== SERIE 1: ESCALA MICRO (COMPARACION DE LAS TRES VERSIONES A, B Y C) ===");
  for (const L of longitudesMicro) {
    const X = generarCadena(L, alfabeto, aleatorio);
    const Y = generarCadena(L, alfabeto, aleatorio);
    datasetsGuardados.push({ serie: "micro", longitud: L, X, Y });

    const medA = medirEjecucion(lcsRecursivo, X, Y, 3);
    const medB = medirEjecucion(lcsHirschberg, X, Y, 5);
    const medC = medirEjecucion(lcsProgramacionDinamica, X, Y, 5);

    if (medA.longitudLCS !== medB.longitudLCS || medB.longitudLCS !== medC.longitudLCS) {
      throw new Error(`Discrepancia en longitud LCS para L=${L}`);
    }

    const registro = {
      longitud: L,
      lcs: medC.longitudLCS,
      tiempoA_ms: medA.tiempoMs,
      tiempoB_ms: medB.tiempoMs,
      tiempoC_ms: medC.tiempoMs,
      memA_kb: medA.memoriaEstructuraKB,
      memB_kb: medB.memoriaEstructuraKB,
      memC_kb: medC.memoriaEstructuraKB,
      llamadasA: medA.llamadas
    };
    resultadosMicro.push(registro);
    console.log(
      `L=${String(L).padStart(4)} | LCS=${String(registro.lcs).padStart(3)} | ` +
      `T_A=${String(registro.tiempoA_ms).padStart(9)} ms | ` +
      `T_B=${String(registro.tiempoB_ms).padStart(7)} ms | ` +
      `T_C=${String(registro.tiempoC_ms).padStart(7)} ms | ` +
      `Llamadas_A=${registro.llamadasA}`
    );
  }

  console.log("\n=== SERIE 2: ESCALA MACRO (PARES CRECIENTES HASTA 2000 SIMBOLOS) ===");
  for (const L of longitudesMacro) {
    const X = generarCadena(L, alfabeto, aleatorio);
    const Y = generarCadena(L, alfabeto, aleatorio);
    datasetsGuardados.push({ serie: "macro", longitud: L, X, Y });

    const reps = L <= 1000 ? 3 : 2;
    const medB = medirEjecucion(lcsHirschberg, X, Y, reps);
    const medC = medirEjecucion(lcsProgramacionDinamica, X, Y, reps);

    if (medB.longitudLCS !== medC.longitudLCS) {
      throw new Error(`Discrepancia en longitud LCS para L=${L}`);
    }

    const registro = {
      longitud: L,
      lcs: medC.longitudLCS,
      tiempoA_ms: null,
      tiempoB_ms: medB.tiempoMs,
      tiempoC_ms: medC.tiempoMs,
      memA_kb: null,
      memB_kb: medB.memoriaEstructuraKB,
      memC_kb: medC.memoriaEstructuraKB,
      heapPicoB_kb: medB.memoriaPicoKB,
      heapPicoC_kb: medC.memoriaPicoKB
    };
    resultadosMacro.push(registro);
    console.log(
      `L=${String(L).padStart(4)} | LCS=${String(registro.lcs).padStart(4)} | ` +
      `T_B=${String(registro.tiempoB_ms).padStart(8)} ms | ` +
      `T_C=${String(registro.tiempoC_ms).padStart(8)} ms | ` +
      `Mem_B=${String(registro.memB_kb).padStart(8)} KB | ` +
      `Mem_C=${String(registro.memC_kb).padStart(9)} KB`
    );
  }

  fs.writeFileSync(
    path.join(dirDatasets, "pares_cadenas.json"),
    JSON.stringify(datasetsGuardados, null, 2),
    "utf8"
  );

  const resumen = {
    fechaEjecucion: new Date().toISOString(),
    entorno: {
      nodeVersion: process.version,
      plataforma: process.platform,
      arquitectura: process.arch
    },
    resultadosMicro,
    resultadosMacro
  };

  fs.writeFileSync(
    path.join(dirResultados, "resultados.json"),
    JSON.stringify(resumen, null, 2),
    "utf8"
  );

  const csvLineas = [
    "serie,longitud,lcs,tiempoA_ms,tiempoB_ms,tiempoC_ms,memA_kb,memB_kb,memC_kb,llamadasA"
  ];
  for (const r of resultadosMicro) {
    csvLineas.push(
      `micro,${r.longitud},${r.lcs},${r.tiempoA_ms},${r.tiempoB_ms},${r.tiempoC_ms},${r.memA_kb},${r.memB_kb},${r.memC_kb},${r.llamadasA}`
    );
  }
  for (const r of resultadosMacro) {
    csvLineas.push(
      `macro,${r.longitud},${r.lcs},,${r.tiempoB_ms},${r.tiempoC_ms},,${r.memB_kb},${r.memC_kb},`
    );
  }
  fs.writeFileSync(path.join(dirResultados, "resultados.csv"), csvLineas.join("\n"), "utf8");

  const svgMicroTiempo = generarSVG(
    resultadosMicro,
    "Tiempo de CPU en Escala Micro (Escala Logaritmica)",
    "Tiempo de CPU (ms, log10)",
    "tiempoA_ms",
    "tiempoB_ms",
    "tiempoC_ms",
    true
  );
  const svgMacroTiempo = generarSVG(
    resultadosMacro,
    "Tiempo de CPU en Escala Macro (100 a 2000 simbolos)",
    "Tiempo de CPU (ms)",
    null,
    "tiempoB_ms",
    "tiempoC_ms",
    false
  );
  const svgMacroMemoria = generarSVG(
    resultadosMacro,
    "Uso Maximo de Memoria Estructural (Escala Logaritmica)",
    "Memoria Maxima (KB, log10)",
    null,
    "memB_kb",
    "memC_kb",
    true
  );

  fs.writeFileSync(path.join(dirResultados, "grafica_tiempo_micro.svg"), svgMicroTiempo, "utf8");
  fs.writeFileSync(path.join(dirResultados, "grafica_tiempo_macro.svg"), svgMacroTiempo, "utf8");
  fs.writeFileSync(path.join(dirResultados, "grafica_memoria_macro.svg"), svgMacroMemoria, "utf8");

  console.log("\nArchivos generados en results/ y datasets/.");
}

ejecutarExperimentos();
