/**
 * ============================================================================
 * MOTOR LÓGICO 1: MODO CLÁSSICO (1 PILHA)
 * ============================================================================
 * Conceito de Arquitetura:
 * Este módulo funciona como um "Processo" isolado: ele recebe o estado atual
 * da partida, aplica as regras matemáticas e retorna o novo estado, sem
 * depender de nenhum elemento visual (HTML/CSS).
 */

const ModoClassico = {
  /**
   * 1. Valida os parâmetros escolhidos na tela de configuração.
   */
  validarConfiguracao(n, m) {
    if (isNaN(n) || isNaN(m) || n < 2 || m < 1 || m >= n) {
      return {
        valido: false,
        erro: "Escolha pelo menos 2 peças na mesa e um limite máximo menor que o total."
      };
    }
    return { valido: true, erro: null };
  },

  /**
   * 2. Cria o estado inicial da partida.
   */
  criarEstadoInicial(n, m, dificuldade) {
    // No nível IA, o computador só começa se a posição inicial for vencedora para ele
    const computadorComeca = (dificuldade === 'Racicínio IA')
      ? (n % (m + 1)) !== 0
      : Math.random() < 0.5;

    return {
      modo: 'classico',
      dificuldade: dificuldade,
      pecasIniciais: n,
      pecasRestantes: n,
      maxRetirada: m,
      scorePai: 0,
      scorePc: 0,
      turnoComputador: computadorComeca = false,
      finalizado: false,
      vencedorUltimaPeca: null
    };
  },

  /**
   * 3. Lista quais jogadas são permitidas no turno atual.
   */
  obterJogadasValidas(estado) {
    const limite = Math.min(estado.maxRetirada, estado.pecasRestantes);
    const jogadas = [];
    for (let k = 1; k <= limite; k++) {
      jogadas.push(k);
    }
    return jogadas;
  },

  /**
   * 4. Calcula os pontos de uma jogada (Bônus de Ousadia: k² * 10).
   */
  calcularPontosJogada(quantidadeRetirada, pegouUltimaPeca) {
    const pontosOusadia = (quantidadeRetirada ** 2) * 10;
    const bonusFinal = pegouUltimaPeca ? 100 : 0;
    return pontosOusadia + bonusFinal;
  },

  /**
   * 5. Executa uma jogada (do Pai ou do Computador) e retorna o novo estado.
   */
  executarJogada(estado, quantidade, autor) {
    const novasPecas = estado.pecasRestantes - quantidade;
    const pegouUltima = novasPecas === 0;
    const pontosGanhos = this.calcularPontosJogada(quantidade, pegouUltima);

    // Criamos uma cópia atualizada do estado (prática de imutabilidade)
    const novoEstado = {
      ...estado,
      pecasRestantes: novasPecas,
      scorePai: autor === 'pai' ? estado.scorePai + pontosGanhos : estado.scorePai,
      scorePc: autor === 'pc' ? estado.scorePc + pontosGanhos : estado.scorePc,
      turnoComputador: autor === 'pai',
      finalizado: pegouUltima,
      vencedorUltimaPeca: pegouUltima ? autor : null
    };

    return {
      estado: novoEstado,
      pontosGanhos: pontosGanhos,
      pegouUltima: pegouUltima
    };
  },

  /**
   * 6. Inteligência Artificial do Computador (Nível Médio vs. Nível Racicínio IA).
   */
  escolherJogadaComputador(estado) {
    const validas = this.obterJogadasValidas(estado);
    const n = estado.pecasRestantes;
    const m = estado.maxRetirada;

    // Estratégia matemática perfeita: deixar múltiplo de (m + 1)
    const jogadaOtima = () => {
      const resto = n % (m + 1);
      if (resto !== 0 && validas.includes(resto)) {
        return resto;
      }
      // Se já está em posição perdedora, tira o máximo para tentar pontuar alto
      return validas[validas.length - 1];
    };

    if (estado.dificuldade === 'Racicínio IA') {
      return jogadaOtima();
    }

    // No Nível Médio, acerta a matemática em 50% das vezes e joga aleatório nas outras
    if (Math.random() < 0.5) {
      return jogadaOtima();
    }
    return validas[Math.floor(Math.random() * validas.length)];
  }
};