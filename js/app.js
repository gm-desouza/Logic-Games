// ============================================================================
// CONTROLADOR DA INTERFACE (Conecta os 3 motores de jogo e o Manual)
// ============================================================================

(function () {
  var modoSelecionado = 'classico';
  var dificuldadeSelecionada = 'medium';
  var estadoAtual = null;
  var turnoBloqueado = false;

  var telas = {
    intro: document.getElementById('screen-intro'),
    setup: document.getElementById('screen-setup'),
    game: document.getElementById('screen-game'),
    result: document.getElementById('screen-result')
  };

  function mostrarTela(nomeTela) {
    Object.keys(telas).forEach(function (chave) {
      telas[chave].classList.add('hidden');
    });
    telas[nomeTela].classList.remove('hidden');
  }

  function atualizarComentario(texto, destacar) {
    var caixa = document.getElementById('commentary');
    caixa.textContent = texto;
    if (destacar) {
      caixa.classList.add('highlight');
    } else {
      caixa.classList.remove('highlight');
    }
  }

  function formatarPontos(valor) {
    return (valor >= 0 ? '+' : '') + valor + ' pts';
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

  document.querySelectorAll('[data-diff]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-diff]').forEach(function (b) {
        b.classList.remove('selected');
      });
      btn.classList.add('selected');
      dificuldadeSelecionada = btn.getAttribute('data-diff');
    });
  });

  // Iniciar Partida
  document.getElementById('btn-start-match').addEventListener('click', iniciarPartida);
  document.getElementById('btn-play-again').addEventListener('click', iniciarPartida);
  document.getElementById('btn-change-mode').addEventListener('click', function () {
    mostrarTela('setup');
  });

  function iniciarPartida() {
    var erroEl = document.getElementById('setup-error');
    erroEl.style.display = 'none';

    if (modoSelecionado === 'classico') {
      var n = parseInt(document.getElementById('cls-n').value, 10);
      var m = parseInt(document.getElementById('cls-m').value, 10);

      if (isNaN(n) || isNaN(m) || n < 2 || m < 1 || m >= n) {
        erroEl.textContent = 'Escolha pelo menos 2 peças na mesa e um máximo menor que o total.';
        erroEl.style.display = 'block';
        return;
      }
      estadoAtual = ModoClassico.criarEstadoInicial(n, m, dificuldadeSelecionada);
      document.getElementById('mode-badge').textContent = 'Clássico (Máx ' + m + ')';

    } else if (modoSelecionado === 'tres-montes') {
      var p1 = parseInt(document.getElementById('tm-p1').value, 10);
      var p2 = parseInt(document.getElementById('tm-p2').value, 10);

      if (isNaN(p1) || isNaN(p2) || p1 < 16 || p2 < 16) {
        erroEl.textContent = 'Para comportar combos de até 8 peças, escolha pelo menos 16 peças em cada uma das suas duas pilhas.';
        erroEl.style.display = 'block';
        return;
      }
      if (p1 === p2) {
        erroEl.textContent = 'As suas duas pilhas precisam ter tamanhos diferentes entre si.';
        erroEl.style.display = 'block';
        return;
      }
      estadoAtual = ModoTresMontes.criarEstadoInicial(p1, p2, dificuldadeSelecionada);
      document.getElementById('mode-badge').textContent = 'Três Montes (Teto ' + (estadoAtual.impulsoUsuario ? 8 : 4) + ')';

    } else {
      var dinN = parseInt(document.getElementById('din-n').value, 10);
      var dinM = parseInt(document.getElementById('din-m').value, 10);

      if (isNaN(dinN) || isNaN(dinM) || dinN < 50 || dinM < 3 || dinM >= dinN) {
        erroEl.textContent = 'O modo dinâmico exige no mínimo 50 peças na mesa e máximo de pelo menos 3.';
        erroEl.style.display = 'block';
        return;
      }
      estadoAtual = ModoDinamico.criarEstadoInicial(dinN, dinM, dificuldadeSelecionada);
      document.getElementById('mode-badge').textContent = 'Dinâmico (Máx ' + dinM + ')';
    }

    turnoBloqueado = false;
    mostrarTela('game');
    atualizarInterface();

    if (estadoAtual.computadorComeca) {
      turnoBloqueado = true;
      var msgAbertura = (modoSelecionado === 'tres-montes')
        ? 'Escolhi ' + estadoAtual.pilhaCEscolhida + ' peças para a Pilha C (' + estadoAtual.bussola + ') e eu começo jogando.'
        : 'Eu abro a partida desta vez. Deixe-me pensar na primeira jogada.';
      atualizarComentario(msgAbertura, false);
      atualizarInterface();
      setTimeout(executarTurnoComputador, 1100);
    } else {
      var msgSuaVez = (modoSelecionado === 'tres-montes')
        ? 'Escolhi ' + estadoAtual.pilhaCEscolhida + ' peças para a Pilha C. ' + estadoAtual.bussola + ' Sua vez!'
        : 'Você começa, Pai. Escolha a sua primeira jogada.';
      atualizarComentario(msgSuaVez, false);
    }
  }

  // Renderização da mesa e dos controles
  function atualizarInterface() {
    document.getElementById('score-indicator').textContent =
      'Pai ' + estadoAtual.scoreUsuario + ' pts × ' + estadoAtual.scorePC + ' pts PC';

    var banner = document.getElementById('rule-banner');
    if (estadoAtual.modo === 'dinamico' && estadoAtual.subRegraAtiva) {
      banner.textContent = 'Mutação Ativa: ' + ModoDinamico.descreverSubRegra(estadoAtual.subRegraAtiva);
      banner.classList.remove('hidden');
    } else if (estadoAtual.modo === 'tres-montes') {
      document.getElementById('mode-badge').textContent = 'Três Montes (Teto ' + (estadoAtual.impulsoUsuario ? 8 : 4) + ')';
      if (estadoAtual.impulsoUsuario) {
        banner.textContent = 'Golpe Carregado Ativo! Você destravou o limite de até 8 peças neste turno.';
        banner.classList.remove('hidden');
      } else {
        banner.textContent = 'Teto normal: 4 peças. Iguale duas pilhas ou forme uma sequência para destravar 8 peças!';
        banner.classList.remove('hidden');
      }
    } else {
      banner.classList.add('hidden');
    }

    var board = document.getElementById('board-area');
    board.innerHTML = '';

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
      promptEl.textContent = 'Quantas peças você vai tirar?';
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
      promptEl.textContent = 'Quantas peças você vai tirar?';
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

    var resumo;
    if (estadoAtual.modo === 'classico') {
      resumo = ModoClassico.aplicarJogada(estadoAtual, retirada, false);
      atualizarComentario('Você tirou ' + retirada + ' (' + formatarPontos(resumo.pontos) + '). Agora é a minha vez.', false);

    } else if (estadoAtual.modo === 'tres-montes') {
      var nomes = ['Pilha A', 'Pilha B', 'Pilha C'];
      var pilhaUsada = nomes[estadoAtual.pilhaSelecionada];
      resumo = ModoTresMontes.aplicarJogada(estadoAtual, estadoAtual.pilhaSelecionada, retirada, false);

      var msg = 'Você tirou ' + retirada + ' da ' + pilhaUsada + ' (' + formatarPontos(resumo.pontos) + ').';
      if (resumo.penalidade) msg += ' Atenção: penalidade de 120 pts por zerar pilha cedo!';
      if (resumo.gerouNovoImpulso) msg += ' Você equilibrou a mesa e ganhou Impulso (até 8 peças) para a próxima!';
      atualizarComentario(msg, resumo.gerouNovoImpulso);

    } else {
      resumo = ModoDinamico.aplicarJogada(estadoAtual, retirada, false);
      var texto = 'Você tirou ' + retirada + ' (' + formatarPontos(resumo.pontos) + ').';
      if (resumo.caiuNaDourada) texto += ' Casa Dourada (+120 pts)!';
      if (resumo.ativouMutacao) texto += ' Você ativou uma mutação na regra!';
      atualizarComentario(texto, resumo.caiuNaDourada || resumo.ativouMutacao);
    }

    atualizarInterface();

    if (estadoAtual.encerrado) {
      setTimeout(exibirTelaResultado, 900);
      return;
    }

    setTimeout(executarTurnoComputador, 950);
  }

  function executarTurnoComputador() {
    if (estadoAtual.encerrado) return;

    if (estadoAtual.modo === 'classico') {
      var k = ModoClassico.escolherJogadaComputador(estadoAtual);
      var res = ModoClassico.aplicarJogada(estadoAtual, k, true);
      atualizarComentario('Tirei ' + k + ' peça' + (k > 1 ? 's' : '') + ' (' + formatarPontos(res.pontos) + '). Sua vez!', true);

    } else if (estadoAtual.modo === 'tres-montes') {
      var jogada = ModoTresMontes.escolherJogadaComputador(estadoAtual);
      var nomes = ['Pilha A', 'Pilha B', 'Pilha C'];
      var resTM = ModoTresMontes.aplicarJogada(estadoAtual, jogada.pilha, jogada.retirada, true);
      var aviso = 'Tirei ' + jogada.retirada + ' da ' + nomes[jogada.pilha] + ' (' + formatarPontos(resTM.pontos) + ').';
      if (resTM.gerouNovoImpulso) aviso += ' Destravei meu Golpe Carregado para o próximo turno!';
      atualizarComentario(aviso + ' Sua vez!', true);

    } else {
      var kDin = ModoDinamico.escolherJogadaComputador(estadoAtual);
      var resDin = ModoDinamico.aplicarJogada(estadoAtual, kDin, true);
      var msgDin = 'Tirei ' + kDin + ' (' + formatarPontos(resDin.pontos) + ').';
      if (resDin.caiuNaDourada) msgDin += ' Peguei uma Casa Dourada!';
      if (resDin.ativouMutacao) msgDin += ' Ativei uma mutação de regra!';
      atualizarComentario(msgDin + ' Sua vez!', true);
    }

    atualizarInterface();

    if (estadoAtual.encerrado) {
      setTimeout(exibirTelaResultado, 900);
      return;
    }

    turnoBloqueado = false;
    renderizarBotoesJogada();
  }

  function exibirTelaResultado() {
    var scorePai = estadoAtual.scoreUsuario;
    var scorePC = estadoAtual.scorePC;

    var eyebrow = document.getElementById('result-eyebrow');
    var titulo = document.getElementById('result-title');
    var desc = document.getElementById('result-desc');
    var resumoBox = document.getElementById('score-summary');

    resumoBox.innerHTML =
      '<div class="score-row"><span>Pontuação do Pai</span><strong>' + scorePai + ' pts</strong></div>' +
      '<div class="score-row"><span>Pontuação do Computador</span><strong>' + scorePC + ' pts</strong></div>';

    if (scorePai > scorePC) {
      eyebrow.textContent = 'Vitória no Placar';
      titulo.textContent = 'Você venceu a partida, Pai!';
      desc.textContent = 'Excelente leitura de mesa. Você soube dosar o ritmo e somar mais pontos que o computador.';
    } else if (scorePC > scorePai) {
      eyebrow.textContent = 'Fim do Duelo';
      titulo.textContent = 'Desta vez eu levei a melhor!';
      desc.textContent = 'Consegui encaixar mais pontos ao longo das rodadas. Abra o Manual de Estratégia para testar uma abordagem diferente!';
    } else {
      eyebrow.textContent = 'Equilíbrio Total';
      titulo.textContent = 'Empate exato nos pontos!';
      desc.textContent = 'Ninguém cedeu um milímetro. Vamos para a negra!';
    }

    mostrarTela('result');
  }
})();