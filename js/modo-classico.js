// ============================================================================
// MODO 1: CLÁSSICO (1 Pilha com Pontuação e Dificuldade Adaptativa)
// ============================================================================

const ModoClassico = (function () {

  function criarEstadoInicial(totalPecas, maxRetirada) {
    return {
      modo: 'classico',
      pecas: totalPecas,
      maxRetirada: maxRetirada,
      nivelAdaptativo: 0.50,
      scoreUsuario: 0,
      scorePC: 0,
      computadorComeca: Math.random() < 0.5,
      encerrado: false
    };
  }

  function calcularPontosJogada(pecasAntes, retirada) {
    var pontos = (retirada * retirada) * 10;
    var bonusFinal = (pecasAntes - retirada === 0);
    if (bonusFinal) pontos += 100;
    return { pontos: pontos, bonusFinal: bonusFinal };
  }

  function aplicarJogada(estado, retirada, ehComputador) {
    var calculo = calcularPontosJogada(estado.pecas, retirada);
    estado.pecas -= retirada;

    if (ehComputador) {
      estado.scorePC += calculo.pontos;
    } else {
      estado.scoreUsuario += calculo.pontos;
    }

    if (estado.pecas <= 0) {
      estado.pecas = 0;
      estado.encerrado = true;
    }

    return calculo;
  }

  function escolherJogadaComputador(estado) {
    var limite = Math.min(estado.maxRetirada, estado.pecas);
    var passo = estado.maxRetirada + 1;
    var restoIdeal = estado.pecas % passo;
    var rigor = estado.nivelAdaptativo || 0.50;

    // Quanto maior o rigor adaptativo, maior a chance de o PC cravar a jogada matemática exata
    if (restoIdeal > 0 && restoIdeal <= limite && Math.random() < rigor) {
      return restoIdeal;
    }

    // Caso contrário, mistura lances moderados (evitando entregar o jogo de graça se possível)
    var candidatas = [];
    for (var k = 1; k <= limite; k++) {
      var pontos = (k * k) * 10;
      var ruído = Math.random() * (1 - rigor) * 120;
      candidatas.push({ k: k, nota: pontos + ruído });
    }
    candidatas.sort(function (a, b) { return b.nota - a.nota; });
    return candidatas[0].k;
  }

  return {
    criarEstadoInicial: criarEstadoInicial,
    aplicarJogada: aplicarJogada,
    escolherJogadaComputador: escolherJogadaComputador
  };
})();