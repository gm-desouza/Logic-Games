// ============================================================================
// MODO 2: TRÊS MONTES (Risco/Recompensa + Exaustão + Personalidades da IA)
// ============================================================================

const ModoTresMontes = (function () {

  function escolherPilhaC(p1, p2) {
    var soma = p1 + p2;
    var diferenca = Math.abs(p1 - p2);
    var p3 = 20;
    var bussola = '';

    if (diferenca <= 3) {
      p3 = Math.max(p1, p2) + 9;
      bussola = 'Rumo Assimétrico: criei uma torre alta para quebrar o equilíbrio.';
    } else if (soma % 2 === 0) {
      p3 = Math.max(17, Math.floor(soma / 2) + 4);
      if (p3 === p1 || p3 === p2) p3 += 2;
      bussola = 'Rumo em Escada: preparei degraus para disputarmos sequências.';
    } else {
      var xorInicial = p1 ^ p2;
      p3 = (xorInicial >= 16 && xorInicial <= 42 && xorInicial !== p1 && xorInicial !== p2)
        ? xorInicial
        : Math.min(40, Math.max(17, diferenca + 14));
      if (p3 === p1 || p3 === p2) p3 += 3;
      bussola = 'Rumo de Paridade: a soma binária da mesa vai testar sua paciência.';
    }

    return { valor: p3, bussola: bussola };
  }

  function verificarGatilhoImpulso(pilhas) {
    var vivas = pilhas.filter(function (v) { return v > 0; });
    if (vivas.length < 3) return false;

    if (vivas[0] === vivas[1] && vivas[1] === vivas[2]) {
      return true;
    }

    var ordenadas = vivas.slice().sort(function (a, b) { return a - b; });
    if (ordenadas[1] - ordenadas[0] === 1 && ordenadas[2] - ordenadas[1] === 1) {
      return true;
    }

    return false;
  }

  function obterLimiteDeRetirada(estado, ehComputador) {
    var temImpulso = ehComputador ? estado.impulsoPC : estado.impulsoUsuario;
    if (temImpulso) return 8;

    var estaExausto = ehComputador ? estado.exaustoPC : estado.exaustoUsuario;
    if (estaExausto) return 2;

    return 4;
  }

  function pilhaEstaBloqueada(estado, indicePilha, ehComputador) {
    var ultimaPilha = ehComputador ? estado.ultimaPilhaPC : estado.ultimaPilhaUsuario;
    if (ultimaPilha !== indicePilha) return false;

    var outrasDisponiveis = estado.pilhas.some(function (qtd, idx) {
      return idx !== indicePilha && qtd > 0;
    });
    return outrasDisponiveis;
  }

  function criarEstadoInicial(p1, p2) {
    var escolhaPC = escolherPilhaC(p1, p2);
    var pilhasIniciais = [p1, p2, escolhaPC.valor];

    return {
      modo: 'tres-montes',
      pilhas: pilhasIniciais,
      pilhaSelecionada: 0,
      nivelAdaptativo: 0.50,
      personalidadeIA: 'calculista',
      scoreUsuario: 0,
      scorePC: 0,
      impulsoUsuario: false,
      impulsoPC: false,
      exaustoUsuario: false,
      exaustoPC: false,
      ultimaPilhaUsuario: -1,
      ultimaPilhaPC: -1,
      bussola: escolhaPC.bussola,
      pilhaCEscolhida: escolhaPC.valor,
      computadorComeca: Math.random() < 0.5,
      encerrado: false
    };
  }

  function obterTotalPecas(estado) {
    return estado.pilhas[0] + estado.pilhas[1] + estado.pilhas[2];
  }

  function calcularPontosJogada(estado, indicePilha, retirada, ehComputador) {
    var sobraNaPilha = estado.pilhas[indicePilha] - retirada;
    var outrasPecas = obterTotalPecas(estado) - estado.pilhas[indicePilha];

    var pontos = (retirada * retirada) * 10;
    var penalidade = false;
    var bonusFinal = false;
    var bonusVirada = false;

    if (retirada >= 5) {
      var estaAtras = ehComputador
        ? (estado.scorePC < estado.scoreUsuario)
        : (estado.scoreUsuario < estado.scorePC);
      if (estaAtras) {
        pontos += 60;
        bonusVirada = true;
      }
    }

    if (sobraNaPilha === 0 && outrasPecas > 10) {
      pontos -= 120;
      penalidade = true;
    }

    if (sobraNaPilha === 0 && outrasPecas === 0) {
      pontos += 250;
      bonusFinal = true;
    }

    return {
      pontos: pontos,
      penalidade: penalidade,
      bonusFinal: bonusFinal,
      bonusVirada: bonusVirada
    };
  }

  function aplicarJogada(estado, indicePilha, retirada, ehComputador) {
    var estavaComImpulso = ehComputador ? estado.impulsoPC : estado.impulsoUsuario;
    var calculo = calcularPontosJogada(estado, indicePilha, retirada, ehComputador);
    estado.pilhas[indicePilha] -= retirada;

    var usouGolpePesado = retirada >= 5;
    var gerouNovoImpulso = !estavaComImpulso && !usouGolpePesado && verificarGatilhoImpulso(estado.pilhas);

    if (ehComputador) {
      estado.scorePC += calculo.pontos;
      estado.ultimaPilhaPC = indicePilha;
      estado.impulsoPC = gerouNovoImpulso;
      estado.exaustoPC = usouGolpePesado;
      if (usouGolpePesado) estado.ultimaPilhaUsuario = -1;
    } else {
      estado.scoreUsuario += calculo.pontos;
      estado.ultimaPilhaUsuario = indicePilha;
      estado.impulsoUsuario = gerouNovoImpulso;
      estado.exaustoUsuario = usouGolpePesado;
      if (usouGolpePesado) estado.ultimaPilhaPC = -1;
    }

    if (estado.pilhas[estado.pilhaSelecionada] === 0 || pilhaEstaBloqueada(estado, estado.pilhaSelecionada, false)) {
      for (var i = 0; i < 3; i++) {
        if (estado.pilhas[i] > 0 && !pilhaEstaBloqueada(estado, i, false)) {
          estado.pilhaSelecionada = i;
          break;
        }
      }
    }

    if (obterTotalPecas(estado) === 0) {
      estado.encerrado = true;
    }

    return {
      pontos: calculo.pontos,
      penalidade: calculo.penalidade,
      bonusFinal: calculo.bonusFinal,
      bonusVirada: calculo.bonusVirada,
      gerouNovoImpulso: gerouNovoImpulso,
      gerouExaustao: usouGolpePesado
    };
  }

  function escolherJogadaComputador(estado) {
    var teto = obterLimiteDeRetirada(estado, true);
    var rigor = estado.nivelAdaptativo || 0.50;
    var estilo = estado.personalidadeIA || 'calculista';
    var candidatas = [];

    for (var i = 0; i < 3; i++) {
      if (estado.pilhas[i] === 0) continue;
      if (pilhaEstaBloqueada(estado, i, true)) continue;

      var maxRetirada = Math.min(teto, estado.pilhas[i]);
      for (var k = 1; k <= maxRetirada; k++) {
        var simulacao = estado.pilhas.slice();
        simulacao[i] -= k;

        var calc = calcularPontosJogada(estado, i, k, true);
        var nota = calc.pontos;

        // O Caçador de Combos prioriza alinhar as 3 pilhas para o Golpe Carregado
        if (!estado.impulsoPC && k < 5 && verificarGatilhoImpulso(simulacao)) {
          nota += (estilo === 'cacador' ? 240 : 160) * rigor;
        }

        // O Calculista prioriza a paridade binária exata (soma XOR igual a zero)
        var xorResultante = simulacao[0] ^ simulacao[1] ^ simulacao[2];
        if (xorResultante === 0) {
          nota += (estilo === 'calculista' ? 160 : 85) * rigor;
        }

        // O Sabotador deixa pilhas pequenas como isca para induzir penalidade de -120 pts
        if (estilo === 'sabotador' && simulacao[i] > 0 && simulacao[i] <= 3) {
          nota += 90 * rigor;
        }

        // Ruído humano proporcional ao nível adaptativo
        nota += Math.random() * (1 - rigor) * 130;

        candidatas.push({ pilha: i, retirada: k, nota: nota });
      }
    }

    candidatas.sort(function (a, b) { return b.nota - a.nota; });
    return candidatas[0];
  }

  return {
    criarEstadoInicial: criarEstadoInicial,
    obterLimiteDeRetirada: obterLimiteDeRetirada,
    pilhaEstaBloqueada: pilhaEstaBloqueada,
    verificarGatilhoImpulso: verificarGatilhoImpulso,
    aplicarJogada: aplicarJogada,
    escolherJogadaComputador: escolherJogadaComputador
  };
})();