/**
 * ============================================================================
 * MOTOR LÓGICO 3: MODO DINÂMICO (50+ PEÇAS, ARMADILHAS E SUB-REGRAS)
 * ============================================================================
 * Conceito de Arquitetura:
 * Implementa validação dinâmica de jogadas (filtro de restrições) com
 * válvula de escape (fallback) para evitar becos sem saída matemáticos.
 */

var ModoDinamico = {
  /**
   * 1. Valida a configuração inicial (exige pelo menos 50 peças e máximo >= 3).
   */
  validarConfiguracao: function(n, m) {
    if (isNaN(n) || isNaN(m) || n < 50) {
      return {
        valido: false,
        erro: "No Modo Dinâmico, a maratona exige pelo menos 50 peças na mesa."
      };
    }
    if (m < 3 || m >= n) {
      return {
        valido: false,
        erro: "Escolha um limite máximo de pelo menos 3 peças (e menor que o total)."
      };
    }
    return { valido: true, erro: null };
  },

  /**
   * 2. Sorteia posições únicas no tabuleiro para Casas Douradas e de Mutação.
   */
  sortearCasasEspeciais: function(totalPecas) {
    var casasDouradas = [];
    var casasMutacao = [];
    var usadas = {};

    // Sorteia 4 Casas Douradas (bônus de +120 pts) entre a peça 4 e (total - 3)
    while (casasDouradas.length < 4) {
      var posOuro = Math.floor(Math.random() * (totalPecas - 6)) + 4;
      if (!usadas[posOuro]) {
        usadas[posOuro] = true;
        casasDouradas.push(posOuro);
      }
    }

    // Sorteia 5 Casas de Mutação (trocam a sub-regra da partida)
    while (casasMutacao.length < 5) {
      var posMut = Math.floor(Math.random() * (totalPecas - 6)) + 4;
      if (!usadas[posMut]) {
        usadas[posMut] = true;
        casasMutacao.push(posMut);
      }
    }

    return {
      douradas: casasDouradas,
      mutacao: casasMutacao
    };
  },

  /**
   * 3. Cria o estado inicial da partida.
   */
  criarEstadoInicial: function(n, m, dificuldade) {
    var casas = this.sortearCasasEspeciais(n);

    return {
      modo: 'dinamico',
      dificuldade: dificuldade,
      pecasIniciais: n,
      pecasRestantes: n,
      maxRetirada: m,
      casasDouradas: casas.douradas,
      casasMutacao: casas.mutacao,
      subRegraAtiva: null,      // Pode ser: null, 'eco', 'par' ou 'salto'
      ultimaJogada: null,       // Guarda quantas peças foram tiradas no turno anterior
      scorePai: 0,
      scorePc: 0,
      turnoComputador: Math.random() < 0.5,
      finalizado: false,
      vencedorUltimaPeca: null
    };
  },

  /**
   * 4. Calcula as jogadas permitidas aplicando a sub-regra ativa + Válvula de Escape.
   */
  obterJogadasValidas: function(estado) {
    var limite = Math.min(estado.maxRetirada, estado.pecasRestantes);
    var todasOpcoes = [];
    for (var k = 1; k <= limite; k++) {
      todasOpcoes.push(k);
    }

    // Se não há sub-regra ativa, todas as jogadas de 1 até o limite estão liberadas
    if (estado.subRegraAtiva === null) {
      return {
        jogadas: todasOpcoes,
        valvulaEscapeAtivada: false
      };
    }

    // Filtra as opções de acordo com a sub-regra do momento
    var filtradas = [];
    for (var i = 0; i < todasOpcoes.length; i++) {
      var k = todasOpcoes[i];
      var sobraNaMesa = estado.pecasRestantes - k;
      var permitida = true;

      if (estado.subRegraAtiva === 'eco' && k === estado.ultimaJogada) {
        permitida = false; // Proibido repetir a quantidade da jogada anterior
      }
      if (estado.subRegraAtiva === 'par' && (sobraNaMesa % 2 !== 0)) {
        permitida = false; // Obrigatório deixar número PAR na mesa
      }
      if (estado.subRegraAtiva === 'salto' && k === 1) {
        permitida = false; // Proibido tirar apenas 1 peça
      }

      if (permitida) {
        filtradas.push(k);
      }
    }

    // VÁLVULA DE ESCAPE (Fallback): Se a regra bloqueou tudo, libera geral para não travar!
    if (filtradas.length === 0) {
      return {
        jogadas: todasOpcoes,
        valvulaEscapeAtivada: true
      };
    }

    return {
      jogadas: filtradas,
      valvulaEscapeAtivada: false
    };
  },

  /**
   * 5. Função auxiliar simples para verificar se um número está dentro de uma lista.
   */
  estaNaLista: function(numero, lista) {
    for (var i = 0; i < lista.length; i++) {
      if (lista[i] === numero) {
        return true;
      }
    }
    return false;
  },

  /**
   * 6. Sorteia uma nova sub-regra quando alguém cai numa Casa de Mutação.
   */
  sortearNovaSubRegra: function(regraAtual) {
    var opcoes = ['eco', 'par', 'salto'];
    var escolhida = opcoes[Math.floor(Math.random() * opcoes.length)];
    // Garante que a nova regra seja diferente da atual para manter o dinamismo
    while (escolhida === regraAtual) {
      escolhida = opcoes[Math.floor(Math.random() * opcoes.length)];
    }
    return escolhida;
  },

  /**
   * 7. Executa a jogada, verifica casas armadilha, calcula score e atualiza regras.
   */
  executarJogada: function(estado, quantidade, autor) {
    var novasPecas = estado.pecasRestantes - quantidade;
    var pegouUltima = (novasPecas === 0);

    // Pontos base por ousadia: k² * 10
    var pontosGanhos = (quantidade * quantidade) * 10;

    // Verifica se parou em Casa Dourada (+120 pontos!)
    var caiuNoOuro = this.estaNaLista(novasPecas, estado.casasDouradas);
    if (caiuNoOuro) {
      pontosGanhos = pontosGanhos + 120;
    }

    // Bônus por tirar a última peça da maratona
    if (pegouUltima) {
      pontosGanhos = pontosGanhos + 250;
    }

    // Verifica se parou em Casa de Mutação (muda a regra da próxima rodada)
    var novaSubRegra = estado.subRegraAtiva;
    var caiuNaMutacao = this.estaNaLista(novasPecas, estado.casasMutacao);
    if (caiuNaMutacao && !pegouUltima) {
      novaSubRegra = this.sortearNovaSubRegra(estado.subRegraAtiva);
    }

    var novoScorePai = estado.scorePai;
    var novoScorePc = estado.scorePc;
    if (autor === 'pai') {
      novoScorePai = novoScorePai + pontosGanhos;
    } else {
      novoScorePc = novoScorePc + pontosGanhos;
    }

    var novoEstado = {
      modo: estado.modo,
      dificuldade: estado.dificuldade,
      pecasIniciais: estado.pecasIniciais,
      pecasRestantes: novasPecas,
      maxRetirada: estado.maxRetirada,
      casasDouradas: estado.casasDouradas,
      casasMutacao: estado.casasMutacao,
      subRegraAtiva: novaSubRegra,
      ultimaJogada: quantidade,
      scorePai: novoScorePai,
      scorePc: novoScorePc,
      turnoComputador: (autor === 'pai'),
      finalizado: pegouUltima,
      vencedorUltimaPeca: pegouUltima ? autor : null
    };

    return {
      estado: novoEstado,
      pontosGanhos: pontosGanhos,
      caiuNoOuro: caiuNoOuro,
      caiuNaMutacao: caiuNaMutacao,
      pegouUltima: pegouUltima
    };
  },

  /**
   * 8. Inteligência do Computador (Raciocínio IA avalia score + armadilhas + final).
   */
  escolherJogadaComputador: function(estado) {
    var resultadoValidas = this.obterJogadasValidas(estado);
    var validas = resultadoValidas.jogadas;

    // No Nível Médio, escolhe aleatoriamente entre as jogadas permitidas
    if (estado.dificuldade !== 'ia' && estado.dificuldade !== 'usp') {
      return validas[Math.floor(Math.random() * validas.length)];
    }

    // No Raciocínio IA: avalia cada jogada permitida e escolhe a que dá maior vantagem
    var melhorJogada = validas[0];
    var maiorValor = -9999;

    for (var i = 0; i < validas.length; i++) {
      var k = validas[i];
      var sobra = estado.pecasRestantes - k;
      var valorJogada = (k * k) * 10; // Valoriza tirar muitas peças

      // Prioridade máxima: ganhar o jogo na última peça
      if (sobra === 0) {
        valorJogada = valorJogada + 1000;
      }

      // Se cair em Casa Dourada, ganha +120 pts extras
      if (this.estaNaLista(sobra, estado.casasDouradas)) {
        valorJogada = valorJogada + 150;
      }

      // Evita deixar o tabuleiro exatamente no alcance do jogador humano (1 até maxRetirada)
      if (sobra > 0 && sobra <= estado.maxRetirada) {
        valorJogada = valorJogada - 500;
      }

      if (valorJogada > maiorValor) {
        maiorValor = valorJogada;
        melhorJogada = k;
      }
    }

    return melhorJogada;
  }
};