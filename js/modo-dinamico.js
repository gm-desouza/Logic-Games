// ============================================================================
// MODO 3: TABULEIRO DINÂMICO (50+ Peças, Casas Douradas, Mutações e IA Adaptativa)
// ============================================================================

const ModoDinamico = (function () {

  var LISTA_MUTACOES = [
    'sem-repetir',
    'sobra-par',
    'teto-reduzido',
    'apenas-impares'
  ];

  // Gera posições espalhadas para Casas Douradas (+120 pts) e Mutações Vermelhas
  function sortearCasasEspeciais(totalPecas) {
    var douradas = [];
    var mutacoes = [];
    var ocupadas = {};

    // Deixa as primeiras posições do topo livres e evita a casa 1 (final)
    var minPos = 2;
    var maxPos = totalPecas - 2;

    var qtdDouradas = Math.max(4, Math.floor(totalPecas / 10));
    var qtdMutacoes = Math.max(4, Math.floor(totalPecas / 11));

    var tentativas = 0;
    while (douradas.length < qtdDouradas && tentativas < 500) {
      tentativas++;
      var posD = Math.floor(Math.random() * (maxPos - minPos + 1)) + minPos;
      if (!ocupadas[posD]) {
        ocupadas[posD] = true;
        douradas.push(posD);
      }
    }

    tentativas = 0;
    while (mutacoes.length < qtdMutacoes && tentativas < 500) {
      tentativas++;
      var posM = Math.floor(Math.random() * (maxPos - minPos + 1)) + minPos;
      if (!ocupadas[posM]) {
        ocupadas[posM] = true;
        mutacoes.push(posM);
      }
    }

    return {
      casasDouradas: douradas,
      casasMutacao: mutacoes
    };
  }

  function criarEstadoInicial(totalPecas, maxRetirada) {
    var casas = sortearCasasEspeciais(totalPecas);

    return {
      modo: 'dinamico',
      pecas: totalPecas,
      maxRetirada: maxRetirada,
      nivelAdaptativo: 0.50,
      casasDouradas: casas.casasDouradas,
      casasMutacao: casas.casasMutacao,
      subRegraAtiva: null,
      ultimaJogada: null,
      scoreUsuario: 0,
      scorePC: 0,
      computadorComeca: Math.random() < 0.5,
      encerrado: false
    };
  }

  function descreverSubRegra(codigo) {
    if (codigo === 'sem-repetir') {
      return 'Proibido repetir a quantidade retirada na jogada anterior.';
    }
    if (codigo === 'sobra-par') {
      return 'A jogada precisa deixar um número PAR de peças na mesa.';
    }
    if (codigo === 'teto-reduzido') {
      return 'Teto reduzido temporariamente neste turno!';
    }
    if (codigo === 'apenas-impares') {
      return 'Apenas retiradas ÍMPARES (1, 3, 5...) são permitidas neste turno.';
    }
    return '';
  }

  // Retorna sempre um array não vazio de jogadas válidas para o turno atual
  function obterJogadasValidas(estado) {
    var tetoBase = Math.min(estado.maxRetirada, estado.pecas);
    if (estado.subRegraAtiva === 'teto-reduzido') {
      tetoBase = Math.min(Math.max(2, estado.maxRetirada - 1), estado.pecas);
    }

    var todas = [];
    for (var k = 1; k <= tetoBase; k++) {
      todas.push(k);
    }

    if (!estado.subRegraAtiva) {
      return todas;
    }

    var filtradas = todas.filter(function (k) {
      if (estado.subRegraAtiva === 'sem-repetir') {
        return k !== estado.ultimaJogada;
      }
      if (estado.subRegraAtiva === 'sobra-par') {
        return (estado.pecas - k) % 2 === 0;
      }
      if (estado.subRegraAtiva === 'apenas-impares') {
        return k % 2 === 1;
      }
      return true;
    });

    // Trava de segurança: nunca deixa o jogador sem botões na reta final
    return filtradas.length > 0 ? filtradas : todas;
  }

  function sortearNovaMutacao(atual) {
    var opcoes = LISTA_MUTACOES.filter(function (m) { return m !== atual; });
    return opcoes[Math.floor(Math.random() * opcoes.length)];
  }

  function aplicarJogada(estado, retirada, ehComputador) {
    var pecasAntes = estado.pecas;
    var novaQtd = pecasAntes - retirada;
    if (novaQtd < 0) novaQtd = 0;

    var pontos = (retirada * retirada) * 10;
    var caiuNaDourada = false;
    var ativouMutacao = false;
    var bonusFinal = false;

    // Verifica se parou exatamente em cima de uma Casa Dourada (+120 pts)
    var idxDourada = estado.casasDouradas.indexOf(novaQtd);
    if (novaQtd > 0 && idxDourada !== -1) {
      pontos += 120;
      caiuNaDourada = true;
      // Consome a casa dourada para não pontuar duas vezes no mesmo lugar
      estado.casasDouradas.splice(idxDourada, 1);
    }

    // A mutação anterior dura 1 turno e expira após ser cumprida
    var mutacaoAnterior = estado.subRegraAtiva;
    estado.subRegraAtiva = null;

    // Verifica se parou em uma Casa de Mutação Vermelha
    var idxMutacao = estado.casasMutacao.indexOf(novaQtd);
    if (novaQtd > 0 && idxMutacao !== -1) {
      estado.subRegraAtiva = sortearNovaMutacao(mutacaoAnterior);
      ativouMutacao = true;
      estado.casasMutacao.splice(idxMutacao, 1);
    }

    // Bônus final de +250 pts por limpar a mesa
    if (novaQtd === 0) {
      pontos += 250;
      bonusFinal = true;
      estado.encerrado = true;
    }

    estado.pecas = novaQtd;
    estado.ultimaJogada = retirada;

    if (ehComputador) {
      estado.scorePC += pontos;
    } else {
      estado.scoreUsuario += pontos;
    }

    return {
      pontos: pontos,
      caiuNaDourada: caiuNaDourada,
      ativouMutacao: ativouMutacao,
      bonusFinal: bonusFinal
    };
  }

  function escolherJogadaComputador(estado) {
    var validas = obterJogadasValidas(estado);
    var rigor = estado.nivelAdaptativo || 0.50;
    var candidatas = [];

    validas.forEach(function (k) {
      var sobra = estado.pecas - k;
      var nota = (k * k) * 10;

      if (sobra === 0) {
        nota += 250;
      }
      if (sobra > 0 && estado.casasDouradas.indexOf(sobra) !== -1) {
        nota += 150 * rigor;
      }
      if (sobra > 0 && estado.casasMutacao.indexOf(sobra) !== -1) {
        nota += 90 * rigor;
      }

      // Evita deixar uma Casa Dourada de bandeja para o jogador quando o rigor estiver alto
      var deixaDouradaParaOponente = false;
      for (var j = 1; j <= estado.maxRetirada; j++) {
        if (sobra - j > 0 && estado.casasDouradas.indexOf(sobra - j) !== -1) {
          deixaDouradaParaOponente = true;
        }
      }
      if (deixaDouradaParaOponente) {
        nota -= 75 * rigor;
      }

      // Ruído humano proporcional ao nível adaptativo
      nota += Math.random() * (1 - rigor) * 120;

      candidatas.push({ k: k, nota: nota });
    });

    candidatas.sort(function (a, b) { return b.nota - a.nota; });
    return candidatas[0].k;
  }

  return {
    criarEstadoInicial: criarEstadoInicial,
    obterJogadasValidas: obterJogadasValidas,
    descreverSubRegra: descreverSubRegra,
    aplicarJogada: aplicarJogada,
    escolherJogadaComputador: escolherJogadaComputador
  };
})();