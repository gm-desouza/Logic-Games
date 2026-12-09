// ============================================================================
// MODO 1: CLÁSSICO (1 Pilha com Pontuação, IA Adaptativa e Personalidades)
// ============================================================================

const ModoClassico = (function () {

  function criarEstadoInicial(totalPecas, maxRetirada) {
    return {
      modo: 'classico',
      pecas: totalPecas,
      maxRetirada: maxRetirada,
      nivelAdaptativo: 0.50,
      personalidadeIA: 'calculista',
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
    var estilo = estado.personalidadeIA || 'calculista';

    // O Calculista tem bônus extra de precisão para cravar o número mágico
    var chanceExata = (estilo === 'calculista') ? Math.min(0.95, rigor + 0.25) : rigor;
    if (restoIdeal > 0 && restoIdeal <= limite && Math.random() < chanceExata) {
      return restoIdeal;
    }

    var candidatas = [];
    for (var k = 1; k <= limite; k++) {
      var pontos = (k * k) * 10;
      var nota = pontos;

      if (estilo === 'cacador') {
        // Caçador de Combos supervaloriza retiradas máximas
        nota += k * 45;
      } else if (estilo === 'sabotador') {
        // Sabotador tenta deixar sobras quebradas que atrapalham a conta do jogador
        if ((estado.pecas - k) % passo !== 0) nota += 40;
      }

      nota += Math.random() * (1 - rigor) * 110;
      candidatas.push({ k: k, nota: nota });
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