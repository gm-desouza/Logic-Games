// ============================================================================
// CONTROLADOR DA INTERFACE (Personalidades da IA + Anti-Repetição + Tema Azul)
// ============================================================================

(function () {
  var modoSelecionado = 'classico';
  var estadoAtual = null;
  var turnoBloqueado = false;
  var timerTurno = null;
  var historicoPartida = {};

  // Definição das 3 Personalidades da IA com falas cômicas de abertura e pensamento
  var PERSONALIDADES = {
    calculista: {
      id: 'calculista',
      nome: 'O Calculista',
      classeCSS: 'ai-calculista',
      aberturas: [
        'Modo O Calculista ativado! Hoje não tem chute nem sorte, Pai e Gabriel — é pura matemática fria e planilha na cabeça!',
        'Assumi a personalidade O Calculista! Já fiz a conta até a última peça antes mesmo de vocês piscarem.',
        'Hoje vocês encaram O Calculista! Preparem a calculadora, porque eu não vou deixar sobrar nem um múltiplo fora do lugar.'
      ],
      pensamentos: [
        'O Calculista: conferindo os múltiplos exatos para trancar a saída de vocês...',
        'O Calculista: rodando 8.192 equações para garantir a última peça...',
        'O Calculista: calma, Pai, estou apenas ajustando a precisão decimal do meu próximo lance...',
        'O Calculista: Gabriel, a probabilidade de vocês escaparem dessa conta é de 3,14%...'
      ]
    },
    cacador: {
      id: 'cacador',
      nome: 'O Caçador de Combos',
      classeCSS: 'ai-cacador',
      aberturas: [
        'Modo O Caçador de Combos na área! Esqueçam jogadinha de 1 peça — hoje eu vim para arrancar pilhas inteiras e estourar o placar!',
        'Personalidade O Caçador de Combos ligada! Se piscarem, eu levo todas as Casas Douradas e combos máximos da mesa!',
        'Hoje estou no modo O Caçador de Combos! Quero ver quem tem coragem de disputar pontuação pesada comigo!'
      ],
      pensamentos: [
        'O Caçador: farejando o maior combo possível nesta rodada...',
        'O Caçador: mirando na pontuação máxima para abrir vantagem no placar!',
        'O Caçador: calculando o salto perfeito para cravar uma Casa Dourada...',
        'O Caçador: preparando um golpe alto que vai fazer barulho na mesa...'
      ]
    },
    sabotador: {
      id: 'sabotador',
      nome: 'O Sabotador',
      classeCSS: 'ai-sabotador',
      aberturas: [
        'Modo O Sabotador ativado! Meu objetivo hoje não é só ganhar — é bagunçar a cabeça de vocês com armadilhas e mutações!',
        'Assumi a personalidade O Sabotador! Adoro quando vocês montam um plano perfeito... bem antes de eu estragar tudo!',
        'Hoje vocês enfrentam O Sabotador! Preparem-se para regras viradas do avesso e iscas perigosas.'
      ],
      pensamentos: [
        'O Sabotador: escolhendo qual armadilha vai deixar o Pai e o Gabriel mais confusos...',
        'O Sabotador: procurando um jeito de travar a coluna favorita de vocês...',
        'O Sabotador: ajustando uma pequena sabotagem matemática no tabuleiro...',
        'O Sabotador: preparando uma mutação surpresa para a próxima rodada de vocês...'
      ]
    }
  };

  var frasesPensamentoGerais = [
    'Meu algoritmo está pensando na melhor forma de irritar vocês...',
    'Calculando a jogada exata para bagunçar os planos do Pai e do Gabriel...',
    'Simulando 4.096 cenários para ver onde vocês vão escorregar...',
    'Calma, Pai, estou procurando a falha na sua defesa...',
    'Gabriel, aposto que você não esperava o cálculo que estou montando agora...',
    'Analisando as colunas para ver como travar o próximo combo de vocês...',
    'Processando probabilidades... e preparando uma pequena armadilha.',
    'Deixe-me conferir se consigo roubar o ritmo dessa mesa agora...',
    'Cruzando dados matemáticos para tirar o sono do Pai e do Gabriel...',
    'Um segundo... estou escolhendo o lance mais incômodo possível.',
    'Rodando equações secretas do IME-USP para virar esse jogo...',
    'Pai, essa sua última jogada me obrigou a usar o modo turbo do processador...',
    'Gabriel, estou vendo um buraco na estratégia de vocês. Só um instante...',
    'Fazendo contas de cabeça... e olha que eu não tenho cabeça!',
    'Consultando meu banco de táticas anti-Pai e anti-Gabriel...'
  ];

  var frasesDebocheDesistencia = [
    'Já entregaram os pontos, Pai e Gabriel? Eu nem tinha usado 10% do meu processador!',
    'Bandeira branca tão cedo? Vou anotar essa vitória fácil no meu histórico!',
    'Sabia que a matemática ia assustar vocês! Quando quiserem uma aula, é só clicar em jogar de novo.',
    'Fugindo da mesa antes do fim? O algoritmo agradece a gentileza, Pai e Gabriel!',
    'Desistir também é uma estratégia... a estratégia preferida de quem já estava sem saída!',
    'Nem precisou contar as últimas peças: o Pai e o Gabriel correram da raia!',
    'Vou salvar esse abandono como troféu na minha memória RAM. Tentem de novo se tiverem coragem!',
    'Opa, apertaram o botão do pânico! Respirem fundo, leiam o Manual e voltem para a revanche.'
  ];

  var telas = {
    intro: document.getElementById('screen-intro'),
    setup: document.getElementById('screen-setup'),
    game: document.getElementById('screen-game'),
    result: document.getElementById('screen-result')
  };

  // Garante que nunca repete a mesma personalidade da partida anterior
  function sortearPersonalidadeSemRepetir() {
    var chaves = Object.keys(PERSONALIDADES);
    var ultima = null;
    try {
      ultima = localStorage.getItem('logicaNim_ultimaPersonalidade');
    } catch (e) {}

    var disponiveis = chaves.filter(function (k) { return k !== ultima; });
    if (disponiveis.length === 0) disponiveis = chaves;

    var escolhida = disponiveis[Math.floor(Math.random() * disponiveis.length)];
    try {
      localStorage.setItem('logicaNim_ultimaPersonalidade', escolhida);
    } catch (e) {}

    return PERSONALIDADES[escolhida];
  }

  function limparTimerPendente() {
    if (timerTurno) {
      clearTimeout(timerTurno);
      timerTurno = null;
    }
  }

  function mostrarTela(nomeTela) {
    Object.keys(telas).forEach(function (chave) {
      telas[chave].classList.add('hidden');
    });
    telas[nomeTela].classList.remove('hidden');
  }

  function atualizarComentario(texto, estilo) {
    var caixa = document.getElementById('commentary');
    caixa.textContent = texto;
    caixa.classList.remove('highlight', 'pc-commentary');

    if (estilo === 'pc') {
      caixa.classList.add('pc-commentary');
    } else if (estilo === 'user-highlight') {
      caixa.classList.add('highlight');
    }
  }

  function mostrarPensamentoPC(visivel) {
    var toast = document.getElementById('pc-thinking-toast');
    if (!visivel) {
      toast.classList.add('hidden');
      return;
    }
    var pers = PERSONALIDADES[estadoAtual.personalidadeIA] || PERSONALIDADES.calculista;
    var pool = pers.pensamentos.concat(frasesPensamentoGerais);
    var indice = Math.floor(Math.random() * pool.length);
    toast.textContent = pool[indice];
    toast.classList.remove('hidden');
  }

  function formatarPontos(valor) {
    return (valor >= 0 ? '+' : '') + valor + ' pts';
  }

  function reiniciarHistorico() {
    historicoPartida = {
      combosUsuario: 0,
      combosPC: 0,
      penalidadesUsuario: 0,
      penalidadesPC: 0,
      douradasUsuario: 0,
      douradasPC: 0,
      ultimaPecaUsuario: false,
      mesaInicialClassicoRuim: false,
      maiorRetiradaUsuario: 0
    };
  }

  function calibrarDificuldadeAdaptativa(jogadaBrilhante, sofreuPenalidade) {
    var nivel = estadoAtual.nivelAdaptativo || 0.50;

    if (jogadaBrilhante) nivel += 0.12;
    if (sofreuPenalidade) nivel -= 0.12;

    var saldo = estadoAtual.scoreUsuario - estadoAtual.scorePC;
    if (saldo >= 150) {
      nivel += 0.08;
    } else if (saldo <= -150) {
      nivel -= 0.08;
    }

    estadoAtual.nivelAdaptativo = Math.max(0.25, Math.min(0.88, nivel));
  }

  // Controle do Modal do Manual de Estratégia
  var modalManual = document.getElementById('modal-manual');
  function abrirManual() { modalManual.classList.remove('hidden'); }
  function fecharManual() { modalManual.classList.add('hidden'); }

  document.getElementById('btn-open-manual-intro').addEventListener('click', abrirManual);
  document.getElementById('btn-open-manual-setup').addEventListener('click', abrirManual);
  document.getElementById('btn-open-manual-game').addEventListener('click', abrirManual);
  document.getElementById('btn-close-manual-top').addEventListener('click', fecharManual);
  document.getElementById('btn-close-manual-bottom').addEventListener('click', fecharManual);

  // Navegação e seleções da Tela 2
  document.getElementById('btn-to-setup').addEventListener('click', function () {
    mostrarTela('setup');
  });

  document.querySelectorAll('[data-mode]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-mode]').forEach(function (b) {
        b.classList.remove('selected');
      });
      btn.classList.add('selected');
      modoSelecionado = btn.getAttribute('data-mode');

      document.getElementById('params-classico').classList.add('hidden');
      document.getElementById('params-tres-montes').classList.add('hidden');
      document.getElementById('params-dinamico').classList.add('hidden');
      document.getElementById('params-' + modoSelecionado).classList.remove('hidden');
    });
  });

  // Iniciar, Reiniciar e Desistir
  document.getElementById('btn-start-match').addEventListener('click', iniciarPartida);
  document.getElementById('btn-play-again').addEventListener('click', iniciarPartida);
  document.getElementById('btn-change-mode').addEventListener('click', function () {
    limparTimerPendente();
    mostrarTela('setup');
  });
  document.getElementById('btn-forfeit').addEventListener('click', desistirDaPartida);

  function desistirDaPartida() {
    if (!estadoAtual || estadoAtual.encerrado) return;
    limparTimerPendente();
    estadoAtual.encerrado = true;
    turnoBloqueado = true;
    mostrarPensamentoPC(false);

    var deboche = frasesDebocheDesistencia[Math.floor(Math.random() * frasesDebocheDesistencia.length)];
    var scoreUser = estadoAtual.scoreUsuario;
    var scorePC = estadoAtual.scorePC;

    document.getElementById('result-eyebrow').textContent = 'Abandono de Mesa';
    document.getElementById('result-title').textContent = 'Vocês desistiram!';
    document.getElementById('result-desc').textContent = deboche;

    document.getElementById('score-summary').innerHTML =
      '<div class="score-row"><span>Pontuação Pai & Gabriel (antes de fugir)</span><strong>' + scoreUser + ' pts</strong></div>' +
      '<div class="score-row"><span>Pontuação do Computador</span><strong>' + scorePC + ' pts</strong></div>';

    document.getElementById('coach-feedback').innerHTML =
      '<strong>Conselho do Algoritmo:</strong>' +
      'Nunca abandone o tabuleiro antes do fim! Mesmo atrás no placar, um único Golpe Carregado de 8 peças (640 pts) ou o bônus final de +250 pts vira o jogo em dois lances.';

    mostrarTela('result');
  }

  function iniciarPartida() {
    limparTimerPendente();
    var erroEl = document.getElementById('setup-error');
    erroEl.style.display = 'none';
    reiniciarHistorico();

    var personalidadeSorteada = sortearPersonalidadeSemRepetir();

    if (modoSelecionado === 'classico') {
      var n = parseInt(document.getElementById('cls-n').value, 10);
      var m = parseInt(document.getElementById('cls-m').value, 10);

      if (isNaN(n) || isNaN(m) || n < 2 || n > 120 || m < 1 || m >= n) {
        erroEl.textContent = 'Escolha entre 2 e 120 peças na mesa e um máximo menor que o total.';
        erroEl.style.display = 'block';
        return;
      }
      estadoAtual = ModoClassico.criarEstadoInicial(n, m);
      if (n % (m + 1) === 0) historicoPartida.mesaInicialClassicoRuim = true;

    } else if (modoSelecionado === 'tres-montes') {
      var p1 = parseInt(document.getElementById('tm-p1').value, 10);
      var p2 = parseInt(document.getElementById('tm-p2').value, 10);

      if (isNaN(p1) || isNaN(p2) || p1 < 16 || p2 < 16 || p1 > 45 || p2 > 45) {
        erroEl.textContent = 'Escolha entre 16 e 45 peças em cada uma das suas duas pilhas.';
        erroEl.style.display = 'block';
        return;
      }
      if (p1 === p2) {
        erroEl.textContent = 'As suas duas pilhas precisam ter tamanhos diferentes entre si.';
        erroEl.style.display = 'block';
        return;
      }
      estadoAtual = ModoTresMontes.criarEstadoInicial(p1, p2);

    } else {
      var dinN = parseInt(document.getElementById('din-n').value, 10);
      var dinM = parseInt(document.getElementById('din-m').value, 10);

      if (isNaN(dinN) || isNaN(dinM) || dinN < 50 || dinN > 120 || dinM < 3 || dinM >= dinN) {
        erroEl.textContent = 'O modo dinâmico exige entre 50 e 120 peças na mesa e máximo de pelo menos 3.';
        erroEl.style.display = 'block';
        return;
      }
      estadoAtual = ModoDinamico.criarEstadoInicial(dinN, dinM);
    }

    estadoAtual.personalidadeIA = personalidadeSorteada.id;

    // Aplica a classe visual da personalidade na tela do jogo
    var telaJogo = document.getElementById('screen-game');
    telaJogo.classList.remove('ai-calculista', 'ai-cacador', 'ai-sabotador');
    telaJogo.classList.add(personalidadeSorteada.classeCSS);

    turnoBloqueado = false;
    mostrarPensamentoPC(false);
    mostrarTela('game');
    atualizarInterface();

    var falaAberturaPers = personalidadeSorteada.aberturas[Math.floor(Math.random() * personalidadeSorteada.aberturas.length)];

    if (estadoAtual.computadorComeca) {
      turnoBloqueado = true;
      var msgAbertura = (modoSelecionado === 'tres-montes')
        ? falaAberturaPers + ' Escolhi ' + estadoAtual.pilhaCEscolhida + ' peças para a Pilha C e eu começo!'
        : falaAberturaPers + ' Eu abro a partida desta vez!';
      atualizarComentario(msgAbertura, 'pc');
      atualizarInterface();
      // Dá 7,5 segundos extras na abertura para lerem a personalidade antes do PC pensar
      agendarTurnoComputador(7500);
    } else {
      var msgSuaVez = (modoSelecionado === 'tres-montes')
        ? falaAberturaPers + ' Escolhi ' + estadoAtual.pilhaCEscolhida + ' peças para a Pilha C. Sua vez, Pai e Gabriel!'
        : falaAberturaPers + ' Podem fazer a primeira jogada, Pai e Gabriel!';
      atualizarComentario(msgSuaVez, 'pc');
    }
  }

  function atualizarRadarTatico() {
    var radarEl = document.getElementById('radar-hint-box');
    if (turnoBloqueado || estadoAtual.encerrado) {
      radarEl.classList.add('hidden');
      return;
    }

    var dica = '';

    if (estadoAtual.modo === 'tres-montes') {
      if (estadoAtual.impulsoUsuario) {
        dica = 'Habilidade Ativa: Golpe Carregado liberado! Vocês podem tirar até 8 peças (640 pts) agora.';
      } else {
        var teto = ModoTresMontes.obterLimiteDeRetirada(estadoAtual, false);
        var achouCombo = false;
        for (var i = 0; i < 3; i++) {
          if (estadoAtual.pilhas[i] === 0 || ModoTresMontes.pilhaEstaBloqueada(estadoAtual, i, false)) continue;
          for (var k = 1; k <= Math.min(teto, estadoAtual.pilhas[i]); k++) {
            var teste = estadoAtual.pilhas.slice();
            teste[i] -= k;
            if (ModoTresMontes.verificarGatilhoImpulso(teste)) {
              achouCombo = true;
            }
          }
        }
        if (achouCombo) {
          dica = 'Radar Tático: há uma jogada nesta rodada que alinha as 3 pilhas (trinca ou sequência) e destrava o Golpe Carregado (8 peças)!';
        }
      }

    } else if (estadoAtual.modo === 'dinamico') {
      var validas = ModoDinamico.obterJogadasValidas(estadoAtual);
      var alcanceDourada = validas.some(function (k) {
        return estadoAtual.casasDouradas.indexOf(estadoAtual.pecas - k) !== -1;
      });
      var alcanceMutacao = validas.some(function (k) {
        return estadoAtual.casasMutacao.indexOf(estadoAtual.pecas - k) !== -1;
      });
      if (alcanceDourada) {
        dica = 'Radar Tático: há uma Casa Dourada (+120 pts) ao alcance exato dos seus botões nesta rodada!';
      } else if (alcanceMutacao) {
        dica = 'Radar Tático: vocês podem parar em uma Casa de Mutação vermelha agora para mudar a regra do PC.';
      }

    } else if (estadoAtual.modo === 'classico') {
      var passo = estadoAtual.maxRetirada + 1;
      var resto = estadoAtual.pecas % passo;
      if (resto > 0 && resto <= estadoAtual.maxRetirada) {
        dica = 'Radar Tático: se vocês tirarem exatamente ' + resto + ' peça(s) agora, deixam um múltiplo de ' + passo + ' para o PC!';
      }
    }

    if (dica) {
      radarEl.textContent = dica;
      radarEl.classList.remove('hidden');
    } else {
      radarEl.classList.add('hidden');
    }
  }

  function atualizarInterface() {
    var telaJogo = document.getElementById('screen-game');
    if (turnoBloqueado && !estadoAtual.encerrado) {
      telaJogo.classList.add('pc-turn');
    } else {
      telaJogo.classList.remove('pc-turn');
    }

    var pers = PERSONALIDADES[estadoAtual.personalidadeIA] || PERSONALIDADES.calculista;

    document.getElementById('score-indicator').textContent =
      'Vocês ' + estadoAtual.scoreUsuario + ' pts × ' + estadoAtual.scorePC + ' pts PC';

    var banner = document.getElementById('rule-banner');
    if (estadoAtual.modo === 'classico') {
      document.getElementById('mode-badge').textContent = 'Clássico • ' + pers.nome;
      banner.classList.add('hidden');
    } else if (estadoAtual.modo === 'dinamico') {
      document.getElementById('mode-badge').textContent = 'Dinâmico • ' + pers.nome;
      if (estadoAtual.subRegraAtiva) {
        banner.textContent = 'Mutação Ativa: ' + ModoDinamico.descreverSubRegra(estadoAtual.subRegraAtiva);
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    } else if (estadoAtual.modo === 'tres-montes') {
      var tetoAtualUser = ModoTresMontes.obterLimiteDeRetirada(estadoAtual, false);
      document.getElementById('mode-badge').textContent = 'Três Montes (Teto ' + tetoAtualUser + ') • ' + pers.nome;
      if (estadoAtual.impulsoUsuario) {
        banner.textContent = 'Golpe Carregado Ativo (até 8 peças)! Atenção: usar 5+ peças causa Exaustão (teto 2) no próximo turno.';
        banner.classList.remove('hidden');
      } else if (estadoAtual.exaustoUsuario) {
        banner.textContent = 'Exaustão Pós-Combo: seu teto neste turno caiu para 2 peças.';
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }

    atualizarRadarTatico();

    var board = document.getElementById('board-area');
    board.innerHTML = '';
    board.className = 'board-area board-mode-' + estadoAtual.modo;

    if (estadoAtual.modo === 'tres-montes') {
      renderizarTabuleiroTresMontes(board);
    } else {
      renderizarTabuleiroPilhaUnica(board);
    }

    renderizarBotoesJogada();
  }

  function renderizarTabuleiroPilhaUnica(board) {
    var info = document.createElement('p');
    info.className = 'pieces-count';
    info.textContent = 'Peças na mesa: ' + estadoAtual.pecas;
    board.appendChild(info);

    var grid = document.createElement('div');
    grid.className = 'pieces-grid';

    for (var i = estadoAtual.pecas; i >= 1; i--) {
      var p = document.createElement('div');
      p.className = 'piece';
      if (estadoAtual.modo === 'dinamico') {
        if (estadoAtual.casasDouradas.indexOf(i) !== -1) p.classList.add('trap-gold');
        else if (estadoAtual.casasMutacao.indexOf(i) !== -1) p.classList.add('trap-mutation');
      }
      grid.appendChild(p);
    }
    board.appendChild(grid);

    if (estadoAtual.modo === 'dinamico') {
      var legenda = document.createElement('div');
      legenda.className = 'legend-row';
      legenda.innerHTML =
        '<span><i class="legend-dot" style="background:#e6a817"></i>Casa Dourada (+120 pts)</span>' +
        '<span><i class="legend-dot" style="background:#c94a3d"></i>Mutação de Regra</span>';
      board.appendChild(legenda);
    }
  }

  function renderizarTabuleiroTresMontes(board) {
    var nomes = ['Pilha A', 'Pilha B', 'Pilha C'];
    var container = document.createElement('div');
    container.className = 'piles-container';

    estadoAtual.pilhas.forEach(function (qtd, idx) {
      var bloqueada = ModoTresMontes.pilhaEstaBloqueada(estadoAtual, idx, false);
      var col = document.createElement('div');
      col.className = 'pile-column';

      if (qtd === 0) col.classList.add('empty-pile');
      else if (bloqueada) col.classList.add('blocked-pile');
      else if (estadoAtual.pilhaSelecionada === idx) col.classList.add('active-pile');

      col.innerHTML = '<div class="pile-title">' + nomes[idx] + ' (' + qtd + ')</div>';

      var stack = document.createElement('div');
      stack.className = 'pile-stack';
      for (var c = 0; c < qtd; c++) {
        var piece = document.createElement('div');
        piece.className = 'piece';
        stack.appendChild(piece);
      }
      col.appendChild(stack);

      if (bloqueada && qtd > 0) {
        var tag = document.createElement('span');
        tag.className = 'pile-status-tag';
        tag.textContent = 'Bloqueada neste turno';
        col.appendChild(tag);
      }

      if (qtd > 0 && !bloqueada) {
        col.addEventListener('click', function () {
          if (turnoBloqueado) return;
          estadoAtual.pilhaSelecionada = idx;
          atualizarInterface();
        });
      }

      container.appendChild(col);
    });

    board.appendChild(container);
  }

  function renderizarBotoesJogada() {
    var areaBotoes = document.getElementById('take-buttons');
    var promptEl = document.getElementById('controls-prompt');
    areaBotoes.innerHTML = '';

    var opcoes = [];
    if (estadoAtual.modo === 'classico') {
      promptEl.textContent = 'Quantas peças vocês vão tirar?';
      var lim = Math.min(estadoAtual.maxRetirada, estadoAtual.pecas);
      for (var k = 1; k <= lim; k++) opcoes.push(k);

    } else if (estadoAtual.modo === 'tres-montes') {
      var nomes = ['Pilha A', 'Pilha B', 'Pilha C'];
      var idx = estadoAtual.pilhaSelecionada;
      var teto = ModoTresMontes.obterLimiteDeRetirada(estadoAtual, false);
      promptEl.textContent = 'Tirar quantas peças da ' + nomes[idx] + ' (teto de ' + teto + ')?';
      var limPilha = Math.min(teto, estadoAtual.pilhas[idx]);
      for (var p = 1; p <= limPilha; p++) opcoes.push(p);

    } else {
      promptEl.textContent = 'Quantas peças vocês vão tirar?';
      opcoes = ModoDinamico.obterJogadasValidas(estadoAtual);
    }

    opcoes.forEach(function (qtd) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'take-btn';
      btn.textContent = qtd;
      btn.disabled = turnoBloqueado;
      btn.addEventListener('click', function () {
        executarTurnoUsuario(qtd);
      });
      areaBotoes.appendChild(btn);
    });
  }

  function executarTurnoUsuario(retirada) {
    if (turnoBloqueado || estadoAtual.encerrado) return;
    turnoBloqueado = true;

    if (retirada > historicoPartida.maiorRetiradaUsuario) {
      historicoPartida.maiorRetiradaUsuario = retirada;
    }

    var resumo;
    var jogadaBrilhante = false;
    var sofreuPenalidade = false;

    if (estadoAtual.modo === 'classico') {
      resumo = ModoClassico.aplicarJogada(estadoAtual, retirada, false);
      if (estadoAtual.pecas % (estadoAtual.maxRetirada + 1) === 0) jogadaBrilhante = true;
      atualizarComentario('Vocês tiraram ' + retirada + ' (' + formatarPontos(resumo.pontos) + '). Agora é a minha vez.', 'normal');

    } else if (estadoAtual.modo === 'tres-montes') {
      var nomes = ['Pilha A', 'Pilha B', 'Pilha C'];
      var pilhaUsada = nomes[estadoAtual.pilhaSelecionada];
      if (estadoAtual.impulsoUsuario && retirada > 4) historicoPartida.combosUsuario++;

      resumo = ModoTresMontes.aplicarJogada(estadoAtual, estadoAtual.pilhaSelecionada, retirada, false);
      if (resumo.penalidade) {
        historicoPartida.penalidadesUsuario++;
        sofreuPenalidade = true;
      }
      if (resumo.gerouNovoImpulso || retirada >= 5) jogadaBrilhante = true;

      var msg = 'Vocês tiraram ' + retirada + ' da ' + pilhaUsada + ' (' + formatarPontos(resumo.pontos) + ').';
      if (resumo.bonusVirada) msg += ' Bônus de virada (+60 pts)!';
      if (resumo.penalidade) msg += ' Penalidade de 120 pts por zerar pilha cedo!';
      if (resumo.gerouExaustao) msg += ' Golpe pesado destravou todas as pilhas do PC e gerou Exaustão (teto 2) para vocês na próxima!';
      if (resumo.gerouNovoImpulso) msg += ' Alinharam as 3 pilhas e ganharam Impulso (até 8 peças)!';
      atualizarComentario(msg, (resumo.gerouNovoImpulso || resumo.bonusVirada) ? 'user-highlight' : 'normal');

    } else {
      resumo = ModoDinamico.aplicarJogada(estadoAtual, retirada, false);
      if (resumo.caiuNaDourada) {
        historicoPartida.douradasUsuario++;
        jogadaBrilhante = true;
      }
      if (resumo.ativouMutacao) jogadaBrilhante = true;

      var texto = 'Vocês tiraram ' + retirada + ' (' + formatarPontos(resumo.pontos) + ').';
      if (resumo.caiuNaDourada) texto += ' Casa Dourada (+120 pts)!';
      if (resumo.ativouMutacao) texto += ' Ativaram uma mutação na regra!';
      atualizarComentario(texto, (resumo.caiuNaDourada || resumo.ativouMutacao) ? 'user-highlight' : 'normal');
    }

    calibrarDificuldadeAdaptativa(jogadaBrilhante, sofreuPenalidade);

    if (estadoAtual.encerrado) {
      historicoPartida.ultimaPecaUsuario = true;
      atualizarInterface();
      timerTurno = setTimeout(exibirTelaResultado, 5500);
      return;
    }

    atualizarInterface();
    agendarTurnoComputador();
  }

  function agendarTurnoComputador(atrasoInicial) {
    limparTimerPendente();
    var espera = (typeof atrasoInicial === 'number') ? atrasoInicial : 3500;
    timerTurno = setTimeout(function () {
      if (!estadoAtual || estadoAtual.encerrado) return;
      mostrarPensamentoPC(true);
      timerTurno = setTimeout(executarTurnoComputador, 4500);
    }, espera);
  }

  function executarTurnoComputador() {
    if (!estadoAtual || estadoAtual.encerrado) return;
    mostrarPensamentoPC(false);

    if (estadoAtual.modo === 'classico') {
      var k = ModoClassico.escolherJogadaComputador(estadoAtual);
      var res = ModoClassico.aplicarJogada(estadoAtual, k, true);
      atualizarComentario('Tirei ' + k + ' peça' + (k > 1 ? 's' : '') + ' (' + formatarPontos(res.pontos) + '). Sua vez, Pai e Gabriel!', 'pc');

    } else if (estadoAtual.modo === 'tres-montes') {
      var jogada = ModoTresMontes.escolherJogadaComputador(estadoAtual);
      var nomes = ['Pilha A', 'Pilha B', 'Pilha C'];
      if (estadoAtual.impulsoPC && jogada.retirada > 4) historicoPartida.combosPC++;

      var resTM = ModoTresMontes.aplicarJogada(estadoAtual, jogada.pilha, jogada.retirada, true);
      if (resTM.penalidade) historicoPartida.penalidadesPC++;

      var aviso = 'Tirei ' + jogada.retirada + ' da ' + nomes[jogada.pilha] + ' (' + formatarPontos(resTM.pontos) + ').';
      if (resTM.gerouExaustao) aviso += ' Fiquei exausto (teto 2 na minha próxima) e todas as pilhas de vocês foram destravadas!';
      if (resTM.gerouNovoImpulso) aviso += ' Alinhei as 3 pilhas e destravei meu Golpe Carregado!';
      atualizarComentario(aviso + ' Sua vez!', 'pc');

    } else {
      var kDin = ModoDinamico.escolherJogadaComputador(estadoAtual);
      var resDin = ModoDinamico.aplicarJogada(estadoAtual, kDin, true);
      if (resDin.caiuNaDourada) historicoPartida.douradasPC++;

      var msgDin = 'Tirei ' + kDin + ' (' + formatarPontos(resDin.pontos) + ').';
      if (resDin.caiuNaDourada) msgDin += ' Peguei uma Casa Dourada!';
      if (resDin.ativouMutacao) msgDin += ' Ativei uma mutação de regra!';
      atualizarComentario(msgDin + ' Sua vez!', 'pc');
    }

    atualizarInterface();

    if (estadoAtual.encerrado) {
      timerTurno = setTimeout(exibirTelaResultado, 5500);
      return;
    }

    timerTurno = setTimeout(function () {
      if (!estadoAtual || estadoAtual.encerrado) return;
      turnoBloqueado = false;
      atualizarInterface();
    }, 3500);
  }

  function gerarDiagnosticoReal() {
    if (estadoAtual.modo === 'classico') {
      var magico = estadoAtual.maxRetirada + 1;
      if (historicoPartida.mesaInicialClassicoRuim) {
        return 'Na montagem desta mesa, o total inicial era múltiplo exato de ' + magico + ' (máximo + 1). Na próxima, escolha um número quebrado como ' + (estadoAtual.maxRetirada * 4 + 1) + ' ou ' + (estadoAtual.maxRetirada * 4 + 2) + ' para tomar o controle logo no primeiro lance.';
      }
      if (!historicoPartida.ultimaPecaUsuario) {
        return 'Vocês perderam o bônus final de +100 pts porque o PC pegou a última peça. Tentem calcular a reta final para deixar sempre ' + magico + ' ou ' + (magico * 2) + ' peças na mesa para o computador.';
      }
      return 'Vocês dominaram o número mágico (' + magico + '). Para aumentar ainda mais o placar na próxima, experimentem subir o limite máximo por jogada para liberar golpes de 160 ou 250 pontos.';
    }

    if (estadoAtual.modo === 'tres-montes') {
      if (historicoPartida.penalidadesUsuario > 0) {
        return 'Vocês sofreram ' + historicoPartida.penalidadesUsuario + ' penalidade(s) de −120 pts por zerar uma coluna enquanto as outras ainda tinham mais de 10 peças. Na próxima, espalhem as retiradas pelas três pilhas e deixem para fechá-las apenas no final.';
      }
      if (historicoPartida.combosPC > historicoPartida.combosUsuario) {
        return 'O computador encaixou ' + historicoPartida.combosPC + ' Golpe(s) Carregado(s) contra ' + historicoPartida.combosUsuario + ' de vocês. Observem o Radar Tático verde acima da mesa: sempre que puderem alinhar as três pilhas, façam isso para roubar o teto de 8 peças (640 pts).';
      }
      return 'Boa disputa de colunas! Para pressionar mais a IA na próxima, tentem montar pilhas iniciais com diferença pequena (ex: 18 e 20) para forçar o computador a criar uma Pilha C assimétrica.';
    }

    if (historicoPartida.douradasPC > historicoPartida.douradasUsuario) {
      return 'O computador conquistou mais Casas Douradas (+120 pts cada) do que vocês. Contem as bolinhas amarelas na fila e usem jogadas curtas de 1 ou 2 peças para travar a contagem exatamente em cima delas.';
    }
    return 'No Tabuleiro Dinâmico, usem as Mutações Vermelhas a seu favor: quando faltar pouco para o PC jogar, parem em uma casa vermelha para restringir as opções altas dele na rodada seguinte.';
  }

  function exibirTelaResultado() {
    var scoreUser = estadoAtual.scoreUsuario;
    var scorePC = estadoAtual.scorePC;

    var eyebrow = document.getElementById('result-eyebrow');
    var titulo = document.getElementById('result-title');
    var desc = document.getElementById('result-desc');
    var resumoBox = document.getElementById('score-summary');
    var coachBox = document.getElementById('coach-feedback');

    resumoBox.innerHTML =
      '<div class="score-row"><span>Pontuação Pai & Gabriel</span><strong>' + scoreUser + ' pts</strong></div>' +
      '<div class="score-row"><span>Pontuação do Computador</span><strong>' + scorePC + ' pts</strong></div>';

    if (scoreUser > scorePC) {
      eyebrow.textContent = 'Vitória no Placar';
      titulo.textContent = 'Vocês venceram a IA!';
      desc.textContent = 'Excelente trabalho em dupla, Pai e Gabriel. Souberam dosar o ritmo e somar mais pontos que o algoritmo.';
    } else if (scorePC > scoreUser) {
      eyebrow.textContent = 'Fim do Duelo';
      titulo.textContent = 'Desta vez o algoritmo levou a melhor!';
      desc.textContent = 'Consegui encaixar mais pontos ao longo das rodadas, mas a revanche já está pronta.';
    } else {
      eyebrow.textContent = 'Equilíbrio Total';
      titulo.textContent = 'Empate exato nos pontos!';
      desc.textContent = 'Ninguém cedeu um milímetro. Vamos para a negra!';
    }

    coachBox.innerHTML =
      '<strong>Dica real para a próxima partida:</strong>' +
      gerarDiagnosticoReal();

    mostrarTela('result');
  }
})();