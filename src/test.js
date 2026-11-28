const assert = require("assert");
const { lcsRecursivo, lcsHirschberg, lcsProgramacionDinamica } = require("./lcs");

function esSubsecuencia(sub, cadena) {
  let i = 0;
  let j = 0;
  while (i < sub.length && j < cadena.length) {
    if (sub[i] === cadena[j]) {
      i++;
    }
    j++;
  }
  return i === sub.length;
}

const casosPrueba = [
  { X: "", Y: "", esperada: 0 },
  { X: "A", Y: "B", esperada: 0 },
  { X: "A", Y: "A", esperada: 1 },
  { X: "ABCBDAB", Y: "BDCABA", esperada: 4 },
  { X: "AGGTAB", Y: "GXTXAYB", esperada: 4 },
  { X: "XMJYAUZ", Y: "MZJAWXU", esperada: 4 },
  { X: "ACGTACGT", Y: "ACGTACGT", esperada: 8 },
  { X: "AAAA", Y: "AA", esperada: 2 }
];

let pasados = 0;

for (const caso of casosPrueba) {
  const resA = lcsRecursivo(caso.X, caso.Y);
  const resB = lcsHirschberg(caso.X, caso.Y);
  const resC = lcsProgramacionDinamica(caso.X, caso.Y);

  assert.strictEqual(resA.longitud, caso.esperada);
  assert.strictEqual(resB.longitud, caso.esperada);
  assert.strictEqual(resC.longitud, caso.esperada);

  assert.strictEqual(esSubsecuencia(resA.subsecuencia, caso.X), true);
  assert.strictEqual(esSubsecuencia(resA.subsecuencia, caso.Y), true);
  assert.strictEqual(esSubsecuencia(resB.subsecuencia, caso.X), true);
  assert.strictEqual(esSubsecuencia(resB.subsecuencia, caso.Y), true);
  assert.strictEqual(esSubsecuencia(resC.subsecuencia, caso.X), true);
  assert.strictEqual(esSubsecuencia(resC.subsecuencia, caso.Y), true);

  pasados++;
}

console.log(`Pruebas de verificacion completadas: ${pasados}/${casosPrueba.length} casos validados.`);
