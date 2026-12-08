// ============================================================================
// MODO 2: TRÊS MONTES (Maratona Tática com Draft da Pilha C e Golpe Carregado)
// ============================================================================

const ModoTresMontes = (function () {

  // 1. O Computador analisa as 2 pilhas do usuário e escolhe a Pilha C
  //    para quebrar simetrias e definir o rumo lógico da partida.
  function escolherPilhaC(p1, p2) {
    var soma = p1 + p2;
    var diferenca = Math.abs(p1 - p2);
    var p3 = 18;
    var bussola = '';

    if (diferenca <= 3) {
      // Usuário escolheu pilhas muito parecidas -> PC cria uma pilha distante
      p3 = Math.max(p1, p2) + 9;
      bussola = 'Rumo Assimétrico: criei uma torre alta para quebrar o equilíbrio.';
    } else if (soma % 2 === 0) {
      // Soma par -> PC escolhe um número ímpar intermediário
      p3 = Math.floor(soma / 2) + 3;
      if (p3 === p1 || p3 === p2) p3 += 2;
      bussola = 'Rumo em Escada: preparei degraus para disputarmos sequências.';
    } else {
      // Soma ímpar -> PC busca anular o XOR inicial ou forçar disputa longa
      var xorInicial = p1 ^ p2;
      p3 = (xorInicial >= 14 && xorInicial <= 38 && xorInicial !== p1 && xorInicial !== p2)
        ? xorInicial
        : Math.min(36, Math.max(15, diferenca + 12));
      if (p3 === p1 || p3 === p2) p3 += 3;
      bussola = 'Rumo de Paridade: a soma binária da mesa vai testar sua paciência.';
    }

    return { valor: p3, bussola: bussola };
  }

  // 2. Verifica se a nova configuração das 3 pilhas libera o Golpe Carregado
  //    Condição A: duas pilhas não vazias ficaram com o mesmo tamanho.
  //    Condição B: as três pilhas formam uma sequência perfeita (ex: 10, 11, 12).
  function verificarGatilhoImpulso(pilhas) {
    var vivas = pilhas.filter(function (v) { return v > 0; });
    if (vivas.length < 2) return false;

    // Verifica pares iguais
    if (vivas[0] === vivas[1]) return true;
    if (vivas.length === 3 && (vivas[1] === vivas[2] || vivas[0] === vivas[2])) return true;

    // Verifica sequência perfeita de 3 pilhas
    if (vivas.length === 3) {
      var ordenadas = vivas.slice().sort(function (a, b) { return a - b; });
      if (ordenadas[1] - ordenadas[0] === 1 && ordenadas[2] - ordenadas[1] === 1) {
        return true;
      }
    }
    return false;
  }

  // 3. Retorna o teto de peças que o jogador da vez pode tirar
  //    Normal: até 4 peças | Com Ficha de Impulso: até 8 peças
  function obterLimiteDeRetirada(estado, ehComputador) {
    var temImpulso = ehComputador ? estado.impulsoPC : estado.impulsoUsuario;
    return temImpulso ? 8 : 4;
  }

  // 4. Verifica se uma pilha está bloqueada pela regra de Fadiga de Coluna
  function pilhaEstaBloqueada(estado, indicePilha, ehComputador) {
    var ultimaPilha = ehComputador ? estado.ultimaPilhaPC : estado.ultimaPilhaUsuario;
    if (ultimaPilha !== indicePilha) return false;

    // Só libera a pilha repetida se todas as outras pilhas já estiverem vazias
    var outrasDisponiveis = estado.pilhas.some(function (qtd, idx) {
      return idx !== indicePilha && qtd > 0;
    });
    return outrasDisponiveis;
  }

  function criarEstadoInicial(p1, p2, dificuldade) {
    var escolhaPC = escolherPilhaC(p1, p2);
    var pilhasIniciais = [p1, p2, escolhaPC.valor];

    return {
      modo: 'tres-montes',
      pilhas: pilhasIniciais,
      pilhaSelecionada: 0,
      dificuldade: dificuldade,
      scoreUsuario: 0,
      scorePC: 0,
      impulsoUsuario: false,
      impulsoPC: false,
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

  function calcularPontosJogada(estado, indicePilha, retirada) {
    var sobraNaPilha = estado.pilhas[indicePilha] - retirada;
    var outrasPecas = obterTotalPecas(estado) - estado.pilhas[indicePilha];

    var pontos = (retirada * retirada) * 10;
    var penalidade = false;
    var bonusFinal = false;

    // Penalidade por zerar uma pilha cedo demais
    if (sobraNaPilha === 0 && outrasPecas > 10) {
      pontos -= 120;
      penalidade = true;
    }

    // Bônus por encerrar a partida inteira
    if (sobraNaPilha === 0 && outrasPecas === 0) {
      pontos += 250;
      bonusFinal = true;
    }

    return {
      pontos: pontos,
      penalidade: penalidade,
      bonusFinal: bonusFinal
    };
  }

  function aplicarJogada(estado, indicePilha, retirada, ehComputador) {
    var calculo = calcularPontosJogada(estado, indicePilha, retirada);
    estado.pilhas[indicePilha] -= retirada;

    // Consome o impulso se estava ativo e verifica se a nova mesa gerou um novo impulso
    var gerouNovoImpulso = verificarGatilhoImpulso(estado.pilhas);

    if (ehComputador) {
      estado.scorePC += calculo.pontos;
      estado.ultimaPilhaPC = indicePilha;
      estado.impulsoPC = gerouNovoImpulso;
    } else {
      estado.scoreUsuario += calculo.pontos;
      estado.ultimaPilhaUsuario = indicePilha;
      estado.impulsoUsuario = gerouNovoImpulso;
    }

    // Garante que a pilha selecionada na interface aponte para uma pilha válida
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
      gerouNovoImpulso: gerouNovoImpulso
    };
  }

  function escolherJogadaComputador(estado) {
    var teto = obterLimiteDeRetirada(estado, true);
    var candidatas = [];

    for (var i = 0; i < 3; i++) {
      if (estado.pilhas[i] === 0) continue;
      if (pilhaEstaBloqueada(estado, i, true)) continue;

      var maxRetirada = Math.min(teto, estado.pilhas[i]);
      for (var k = 1; k <= maxRetirada; k++) {
        var simulacao = estado.pilhas.slice();
        simulacao[i] -= k;

        var calc = calcularPontosJogada(estado, i, k);
        var nota = calc.pontos;

        // No modo Raciocínio IA, valoriza muito destravar o impulso e manter o XOR equilibrado
        if (estado.dificuldade === 'ia') {
          if (verificarGatilhoImpulso(simulacao)) nota += 140;
          var xorResultante = simulacao[0] ^ simulacao[1] ^ simulacao[2];
          if (xorResultante === 0) nota += 90;
        } else {
          nota += Math.random() * 80;
        }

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
    aplicarJogada: aplicarJogada,
    escolherJogadaComputador: escolherJogadaComputador
  };
})();