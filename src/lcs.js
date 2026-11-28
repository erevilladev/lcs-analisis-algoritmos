function lcsRecursivo(X, Y, m = X.length, n = Y.length) {
  let llamadas = 0;

  function resolver(i, j, profundidad) {
    llamadas++;
    if (profundidad > resolver.maxProfundidad) {
      resolver.maxProfundidad = profundidad;
    }
    if (i === 0 || j === 0) {
      return "";
    }
    if (X[i - 1] === Y[j - 1]) {
      return resolver(i - 1, j - 1, profundidad + 1) + X[i - 1];
    }
    const izq = resolver(i - 1, j, profundidad + 1);
    const der = resolver(i, j - 1, profundidad + 1);
    return izq.length >= der.length ? izq : der;
  }

  resolver.maxProfundidad = 0;
  const subsecuencia = resolver(m, n, 1);
  const bytesPorMarco = 96;
  const memoriaEstructuraBytes = resolver.maxProfundidad * bytesPorMarco;

  return {
    subsecuencia,
    longitud: subsecuencia.length,
    llamadas,
    memoriaEstructuraBytes
  };
}

function calcularFilaLongitudes(X, Y) {
  const n = Y.length;
  let previa = new Int32Array(n + 1);
  let actual = new Int32Array(n + 1);

  for (let i = 1; i <= X.length; i++) {
    const xi = X[i - 1];
    for (let j = 1; j <= n; j++) {
      if (xi === Y[j - 1]) {
        actual[j] = previa[j - 1] + 1;
      } else {
        actual[j] = actual[j - 1] >= previa[j] ? actual[j - 1] : previa[j];
      }
    }
    for (let j = 0; j <= n; j++) {
      previa[j] = actual[j];
      actual[j] = 0;
    }
  }
  return previa;
}

function invertirCadena(s) {
  let res = "";
  for (let i = s.length - 1; i >= 0; i--) {
    res += s[i];
  }
  return res;
}

function lcsHirschberg(X, Y) {
  let maxBytesVectores = 0;

  function resolver(A, B, profundidad) {
    const m = A.length;
    const n = B.length;

    if (m === 0 || n === 0) {
      return "";
    }
    if (m === 1) {
      return B.indexOf(A[0]) !== -1 ? A[0] : "";
    }

    const bytesActuales = 4 * (n + 1) * 4 + profundidad * 96;
    if (bytesActuales > maxBytesVectores) {
      maxBytesVectores = bytesActuales;
    }

    const mitad = Math.floor(m / 2);
    const A_izq = A.slice(0, mitad);
    const A_der = A.slice(mitad);

    const L1 = calcularFilaLongitudes(A_izq, B);
    const L2 = calcularFilaLongitudes(invertirCadena(A_der), invertirCadena(B));

    let maxVal = -1;
    let k = 0;
    for (let j = 0; j <= n; j++) {
      const suma = L1[j] + L2[n - j];
      if (suma > maxVal) {
        maxVal = suma;
        k = j;
      }
    }

    const B_izq = B.slice(0, k);
    const B_der = B.slice(k);

    return resolver(A_izq, B_izq, profundidad + 1) + resolver(A_der, B_der, profundidad + 1);
  }

  const subsecuencia = resolver(X, Y, 1);
  return {
    subsecuencia,
    longitud: subsecuencia.length,
    memoriaEstructuraBytes: maxBytesVectores
  };
}

function lcsProgramacionDinamica(X, Y) {
  const m = X.length;
  const n = Y.length;
  const columnas = n + 1;
  const tabla = new Int32Array((m + 1) * columnas);

  for (let i = 1; i <= m; i++) {
    const xi = X[i - 1];
    const filaActual = i * columnas;
    const filaPrevia = (i - 1) * columnas;
    for (let j = 1; j <= n; j++) {
      if (xi === Y[j - 1]) {
        tabla[filaActual + j] = tabla[filaPrevia + j - 1] + 1;
      } else {
        const arriba = tabla[filaPrevia + j];
        const izquierda = tabla[filaActual + j - 1];
        tabla[filaActual + j] = arriba >= izquierda ? arriba : izquierda;
      }
    }
  }

  let i = m;
  let j = n;
  const caracteres = [];
  while (i > 0 && j > 0) {
    if (X[i - 1] === Y[j - 1]) {
      caracteres.push(X[i - 1]);
      i--;
      j--;
    } else if (tabla[(i - 1) * columnas + j] >= tabla[i * columnas + (j - 1)]) {
      i--;
    } else {
      j--;
    }
  }

  const subsecuencia = caracteres.reverse().join("");
  const memoriaEstructuraBytes = tabla.byteLength;

  return {
    subsecuencia,
    longitud: subsecuencia.length,
    memoriaEstructuraBytes
  };
}

module.exports = {
  lcsRecursivo,
  lcsHirschberg,
  lcsProgramacionDinamica
};
