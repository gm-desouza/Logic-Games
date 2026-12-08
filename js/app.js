/**
 * ============================================================================
 * CONTROLADOR PRINCIPAL (UI / DOM): js/app.js
 * ============================================================================
 * Responsabilidade:
 * Conectar a interface visual (index.html) aos três motores lógicos isolados
 * (ModoClassico, ModoTresMontes e ModoDinamico), gerenciar cliques e placar.
 */

// Variáveis globais de controle da sessão
var modoSelecionado = 'classico';
var dificuldadeSelecionada = 'medium';
var estadoAtual = null;
var turnoBloqueado = false;

// ============================================================================
// 1. NAVEGAÇÃO ENTRE TELAS E CONFIGURAÇÃO
// ============================================================================

function mostrarTela(idTela) {
  var telas = ['screen-intro', 'screen-setup', 'screen-game', 'screen-result'];
  for (var i = 0; i < telas.length; i++) {
    var el = document.getElementById(telas[i]);
    if (telas[i] === idTela) {
      el.classList.remove('hidden');
    } else {
      el.classList.add('hidden');
    }
  }
}

// Botão da tela inicial para ir à configuração
document.getElementById('btn-to-setup').addEventListener('click', function() {
  mostrarTela('screen-setup');
});

// Seleção visual dos botões de Modo de Jogo
var botoesModo = document.querySelectorAll('[data-mode]');
for (var i = 0; i < botoesModo.length; i++) {
  botoesModo[i].addEventListener('click', function() {
    for (var j = 0; j < botoesModo.length; j++) {
      botoesModo[j].classList.remove('selected');
    }
    this.classList.add('selected');
    modoSelecionado = this.getAttribute('data-mode');

    // Mostra apenas os inputs de configuração do modo escolhido
    document.getElementById('params-classico').classList.add('hidden');
    document.getElementById('params-tres-montes').classList.add('hidden');
    document.getElementById('params-dinamico').classList.add('hidden');
    document.getElementById('params-' + modoSelecionado).classList.remove('hidden');
    document.getElementById('setup-error').style.display = 'none';
  });
}

// Seleção visual dos botões de Dificuldade
var botoesDiff = document.querySelectorAll('[data-diff]');
for (var i = 0; i < botoesDiff.length; i++) {
  botoesDiff[i].addEventListener('click', function() {
    for (var j = 0; j < botoesDiff.length; j++) {
      botoesDiff[j].classList.remove('selected');
    }
    this.classList.add('selected');
    dificuldadeSelecionada = this.getAttribute('data-diff');
  });
}

// Botão Iniciar Duelo
document.getElementById('btn-start-match').addEventListener('click', function() {
  iniciarNovaPartida();
});

// Botões da Tela Final
document.getElementById('btn-play-again').addEventListener('click', function() {
  iniciarNovaPartida();
});

document.getElementById('btn-change-mode').addEventListener('click', function() {
  mostrarTela('screen-setup');
});

// ============================================================================
// 2. INICIALIZAÇÃO DO MOTOR ESCOLHIDO
// ============================================================================

function iniciarNovaPartida() {
  var erroEl = document.getElementById('setup-error');
  erroEl.style.display = 'none';

  // Roteamento para o motor lógico correspondente
  if (modoSelecionado === 'classico') {
    var n = parseInt(document.getElementById('cls-n').value, 10);
    var m = parseInt(document.getElementById('cls-m').value, 10);
    var validacao = ModoClassico.validarConfiguracao(n, m);

    if (!validacao.valido) {
      erroEl.textContent = validacao.erro;
      erroEl.style.display = 'block';
      return;
    }
    estadoAtual = ModoClassico.criarEstadoInicial(n, m, dificuldadeSelecionada);
    document.getElementById('mode-badge').textContent = 'Modo Clássico';

  } else if (modoSelecionado === 'tres-montes') {
    var p1 = parseInt(document.getElementById('tm-p1').value, 10);
    var p2 = parseInt(document.getElementById('tm-p2').value, 10);
    var p3 = parseInt(document.getElementById('tm-p3').value, 10);
    var validacaoTM = ModoTresMontes.validarConfiguracao(p1, p2, p3);

    if (!validacaoTM.valido) {
      erroEl.textContent = validacaoTM.erro;
      erroEl.style.display = 'block';
      return;
    }
    estadoAtual = ModoTresMontes.criarEstadoInicial(p1, p2, p3, dificuldadeSelecionada);
    var textoBadge = 'Três Montes';
    if (estadoAtual.multiplicadorCaos > 1) {
      textoBadge = textoBadge + ' (Bônus Caos 1.5x)';
    }
    document.getElementById('mode-badge').textContent = textoBadge;

  } else if (modoSelecionado === 'dinamico') {
    var dn = parseInt(document.getElementById('din-n').value, 10);
    var dm = parseInt(document.getElementById('din-m').value, 10);
    var validacaoDin = ModoDinamico.validarConfiguracao(dn, dm);

    if (!validacaoDin.valido) {
      erroEl.textContent = validacaoDin.erro;
      erroEl.style.display = 'block';
      return;
    }
    estadoAtual = ModoDinamico.criarEstadoInicial(dn, dm, dificuldadeSelecionada);
    document.getElementById('mode-badge').textContent = 'Tabuleiro Dinâmico';
  }

  mostrarTela('screen-game');
  atualizarInterface();

  if (estadoAtual.turnoComputador) {
    turnoBloqueado = true;
    definirComentario("Eu começo essa rodada. Deixa eu calcular a mesa...", true);
    setTimeout(executarTurnoComputador, 950);
  } else {
    turnoBloqueado = false;
    definirComentario("Sua vez, Pai. Você abre o tabuleiro.", false);
  }
}

// ============================================================================
// 3. RENDERIZAÇÃO VISUAL DO TABULEIRO E CONTROLES
// ============================================================================

function definirComentario(texto, destaque) {
  var box = document.getElementById('commentary');
  box.textContent = texto;
  if (destaque) {
    box.classList.add('highlight');
  } else {
    box.classList.remove('highlight');
  }
}

function atualizarInterface() {
  // Atualiza placar no topo
  document.getElementById('score-indicator').textContent =
    'Pai ' + estadoAtual.scorePai + ' pts × ' + estadoAtual.scorePc + ' pts PC';

  var boardArea = document.getElementById('board-area');
  var ruleBanner = document.getElementById('rule-banner');
  boardArea.innerHTML = '';
  ruleBanner.classList.add('hidden');

  // --- DESENHO DO MODO CLÁSSICO ---
  if (estadoAtual.modo === 'classico') {
    desenharPilhaUnica(boardArea, estadoAtual.pecasRestantes, [], []);
    desenharBotoesRetirada(ModoClassico.obterJogadasValidas(estadoAtual), false);

  // --- DESENHO DO MODO TRÊS MONTES ---
  } else if (estadoAtual.modo === 'tres-montes') {
    desenharTresPilhas(boardArea);
    var nomePilha = ['Pilha A', 'Pilha B', 'Pilha C'][estadoAtual.pilhaSelecionada];
    document.getElementById('controls-prompt').textContent =
      'Quantas peças tirar da ' + nomePilha + '? (Clique na coluna acima para trocar)';
    desenharBotoesRetirada(ModoTresMontes.obterJogadasValidas(estadoAtual), false);

  // --- DESENHO DO MODO DINÂMICO ---
  } else if (estadoAtual.modo === 'dinamico') {
    desenharPilhaUnica(
      boardArea,
      estadoAtual.pecasRestantes,
      estadoAtual.casasDouradas,
      estadoAtual.casasMutacao
    );

    // Exibe aviso de sub-regra ativa (se houver)
    var resultadoValidas = ModoDinamico.obterJogadasValidas(estadoAtual);
    if (estadoAtual.subRegraAtiva !== null) {
      ruleBanner.classList.remove('hidden');
      var descricaoRegra = '';
      if (estadoAtual.subRegraAtiva === 'eco') {
        descricaoRegra = 'SUB-REGRA ATIVA: Proibido tirar ' + estadoAtual.ultimaJogada + ' peça(s) (não pode repetir o oponente).';
      } else if (estadoAtual.subRegraAtiva === 'par') {
        descricaoRegra = 'SUB-REGRA ATIVA: Sua jogada deve deixar um número PAR de peças na mesa.';
      } else if (estadoAtual.subRegraAtiva === 'salto') {
        descricaoRegra = 'SUB-REGRA ATIVA: Salto obrigatório — proibido tirar apenas 1 peça!';
      }

      if (resultadoValidas.valvulaEscapeAtivada) {
        descricaoRegra = 'VÁLVULA DE ESCAPE: A sub-regra bloqueou todas as jogadas — mesa liberada neste turno!';
      }
      ruleBanner.textContent = descricaoRegra;
    }

    desenharBotoesRetirada(resultadoValidas.jogadas, false);
  }
}

function desenharPilhaUnica(container, total, douradas, mutacoes) {
  var info = document.createElement('div');
  info.className = 'pieces-count';
  info.textContent = total + (total === 1 ? ' peça restante na mesa' : ' peças restantes na mesa');
  container.appendChild(info);

  var grid = document.createElement('div');
  grid.className = 'pieces-grid';

  for (var i = 1; i <= total; i++) {
    var peca = document.createElement('div');
    peca.className = 'piece';
    peca.title = 'Posição ' + i;

    // Marca visualmente as casas especiais do Modo Dinâmico
    if (ModoDinamico.estaNaLista(i, douradas)) {
      peca.classList.add('trap-gold');
      peca.title = 'Casa Dourada (+120 pts se a mesa parar aqui!)';
    } else if (ModoDinamico.estaNaLista(i, mutacoes)) {
      peca.classList.add('trap-mutation');
      peca.title = 'Casa de Mutação (Altera a regra da próxima rodada!)';
    }

    grid.appendChild(peca);
  }
  container.appendChild(grid);

  // Legenda para o Modo Dinâmico
  if (douradas.length > 0 || mutacoes.length > 0) {
    var legenda = document.createElement('div');
    legenda.className = 'legend-row';
    legenda.innerHTML =
      '<span><i class="legend-dot" style="background:#e6a817;"></i>Casa Dourada (+120 pts)</span>' +
      '<span><i class="legend-dot" style="background:#c94a3d;"></i>Casa de Mutação (Muda Regra)</span>';
    container.appendChild(legenda);
  }

  document.getElementById('controls-prompt').textContent = 'Quantas peças você vai tirar?';
}

function desenharTresPilhas(container) {
  var wrapper = document.createElement('div');
  wrapper.className = 'piles-container';
  var nomes = ['Pilha A', 'Pilha B', 'Pilha C'];

  for (var idx = 0; idx < 3; idx++) {
    var qtd = estadoAtual.pilhas[idx];
    var coluna = document.createElement('div');
    coluna.className = 'pile-column';

    if (qtd === 0) {
      coluna.classList.add('empty-pile');
    } else if (idx === estadoAtual.pilhaSelecionada) {
      coluna.classList.add('active-pile');
    }

    // Permite clicar na coluna para selecionar qual pilha atacar
    (function(indiceClicado, pecasNaColuna) {
      coluna.addEventListener('click', function() {
        if (turnoBloqueado || pecasNaColuna === 0) return;
        estadoAtual.pilhaSelecionada = indiceClicado;
        atualizarInterface();
      });
    })(idx, qtd);

    var titulo = document.createElement('div');
    titulo.className = 'pile-title';
    titulo.textContent = nomes[idx] + ' (' + qtd + ')';
    coluna.appendChild(titulo);

    var stack = document.createElement('div');
    stack.className = 'pile-stack';
    for (var p = 0; p < qtd; p++) {
      var bolinha = document.createElement('div');
      bolinha.className = 'piece';
      stack.appendChild(bolinha);
    }
    coluna.appendChild(stack);
    wrapper.appendChild(coluna);
  }

  container.appendChild(wrapper);
}

function desenharBotoesRetirada(listaJogadas) {
  var areaBotoes = document.getElementById('take-buttons');
  areaBotoes.innerHTML = '';

  for (var i = 0; i < listaJogadas.length; i++) {
    var k = listaJogadas[i];
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'take-btn';
    btn.textContent = k;
    btn.disabled = turnoBloqueado;

    (function(quantidadeEscolhida) {
      btn.addEventListener('click', function() {
        executarJogadaPai(quantidadeEscolhida);
      });
    })(k);

    areaBotoes.appendChild(btn);
  }
}

// ============================================================================
// 4. FLUXO DE TURNOS (PAI -> COMPUTADOR -> RESULTADO)
// ============================================================================

function executarJogadaPai(quantidade) {
  if (turnoBloqueado || estadoAtual.finalizado) return;
  turnoBloqueado = true;

  var msg = '';

  if (estadoAtual.modo === 'classico') {
    var res = ModoClassico.executarJogada(estadoAtual, quantidade, 'pai');
    estadoAtual = res.estado;
    msg = 'Você tirou ' + quantidade + ' peça(s) e marcou +' + res.pontosGanhos + ' pts.';

  } else if (estadoAtual.modo === 'tres-montes') {
    var nomePilha = ['Pilha A', 'Pilha B', 'Pilha C'][estadoAtual.pilhaSelecionada];
    var resTM = ModoTresMontes.executarJogada(estadoAtual, estadoAtual.pilhaSelecionada, quantidade, 'pai');
    estadoAtual = resTM.estado;
    msg = 'Você tirou ' + quantidade + ' da ' + nomePilha + ' (' + (resTM.pontosGanhos >= 0 ? '+' : '') + resTM.pontosGanhos + ' pts).';
    if (resTM.penalizado) {
      msg = msg + ' Penalidade de -40 pts por esvaziar uma pilha cedo demais!';
    }

  } else if (estadoAtual.modo === 'dinamico') {
    var resDin = ModoDinamico.executarJogada(estadoAtual, quantidade, 'pai');
    estadoAtual = resDin.estado;
    msg = 'Você tirou ' + quantidade + ' peça(s) (+' + resDin.pontosGanhos + ' pts).';
    if (resDin.caiuNoOuro) {
      msg = msg + ' Acertou uma Casa Dourada (+120 pts)!';
    }
    if (resDin.caiuNaMutacao) {
      msg = msg + ' Ativou uma Casa de Mutação — a regra mudou!';
    }
  }

  atualizarInterface();

  if (estadoAtual.finalizado) {
    definirComentario(msg + ' Fim de jogo!', true);
    setTimeout(exibirTelaResultado, 1100);
    return;
  }

  definirComentario(msg + ' Minha vez...', false);
  setTimeout(executarTurnoComputador, 1000);
}

function executarTurnoComputador() {
  if (estadoAtual.finalizado) return;
  var msg = '';

  if (estadoAtual.modo === 'classico') {
    var jogada = ModoClassico.escolherJogadaComputador(estadoAtual);
    var res = ModoClassico.executarJogada(estadoAtual, jogada, 'pc');
    estadoAtual = res.estado;
    msg = 'Eu tirei ' + jogada + ' peça(s) (+' + res.pontosGanhos + ' pts).';

  } else if (estadoAtual.modo === 'tres-montes') {
    var escolha = ModoTresMontes.escolherJogadaComputador(estadoAtual);
    var nomePilha = ['Pilha A', 'Pilha B', 'Pilha C'][escolha.indicePilha];
    var resTM = ModoTresMontes.executarJogada(estadoAtual, escolha.indicePilha, escolha.quantidade, 'pc');
    estadoAtual = resTM.estado;
    msg = 'Eu tirei ' + escolha.quantidade + ' da ' + nomePilha + ' (' + (resTM.pontosGanhos >= 0 ? '+' : '') + resTM.pontosGanhos + ' pts).';
    if (resTM.penalizado) {
      msg = msg + ' Levei penalidade de -40 pts por esvaziar a pilha!';
    }

  } else if (estadoAtual.modo === 'dinamico') {
    var jogadaDin = ModoDinamico.escolherJogadaComputador(estadoAtual);
    var resDin = ModoDinamico.executarJogada(estadoAtual, jogadaDin, 'pc');
    estadoAtual = resDin.estado;
    msg = 'Eu tirei ' + jogadaDin + ' peça(s) (+' + resDin.pontosGanhos + ' pts).';
    if (resDin.caiuNoOuro) {
      msg = msg + ' Peguei o bônus da Casa Dourada!';
    }
    if (resDin.caiuNaMutacao) {
      msg = msg + ' Mudei a regra do tabuleiro para você!';
    }
  }

  turnoBloqueado = false;
  atualizarInterface();

  if (estadoAtual.finalizado) {
    definirComentario(msg + ' Peguei a última peça!', true);
    setTimeout(exibirTelaResultado, 1100);
    return;
  }

  definirComentario(msg + ' Sua vez, Pai.', true);
}

// ============================================================================
// 5. TELA DE RESULTADO E ANÁLISE DE PONTUAÇÃO
// ============================================================================

function exibirTelaResultado() {
  mostrarTela('screenderesult');

  var paiVenceuNoScore = estadoAtual.scorePai > estadoAtual.scorePc;
  var empate = estadoAtual.scorePai === estadoAtual.scorePc;
  var quemPegouUltima = (estadoAtual.vencedorUltimaPeca === 'pai') ? 'Você (Pai)' : 'Computador';

  var tituloEl = document.getElementById('result-title');
  var eyebrowEl = document.getElementById('result-eyebrow');
  var descEl = document.getElementById('result-desc');

  if (paiVenceuNoScore) {
    eyebrowEl.textContent = 'Vitória no Score';
    tituloEl.textContent = 'Você venceu o duelo, Pai!';
    if (estadoAtual.vencedorUltimaPeca === 'pc') {
      descEl.textContent = 'Eu até peguei a última peça da mesa, mas você jogou com mais estratégia durante a partida e ganhou no placar de pontos!';
    } else {
      descEl.textContent = 'Domínio completo: além de administrar os pontos no caminho, você ainda deu o golpe final na última peça.';
    }
  } else if (empate) {
    eyebrowEl.textContent = 'Empate Técnico';
    tituloEl.textContent = 'Empate exato nos pontos!';
    descEl.textContent = 'Cálculo milimétrico dos dois lados. Vamos desempatar na próxima rodada?';
  } else {
    eyebrowEl.textContent = 'Vitória do Laboratório';
    tituloEl.textContent = 'Dessa vez eu levei a melhor!';
    if (estadoAtual.vencedorUltimaPeca === 'pai') {
      descEl.textContent = 'Você conseguiu pegar a última peça, Pai, mas eu acumulei mais pontos nas jogadas intermediárias. Vale a pena arriscar retiradas maiores!';
    } else {
      descEl.textContent = 'A matemática fechou a meu favor dessa vez. Quer tentar quebrar o padrão de novo?';
    }
  }

  var summaryEl = document.getElementById('score-summary');
  summaryEl.innerHTML =
    '<div class="score-row"><span>Golpe Final (Última Peça):</span><strong>' + quemPegouUltima + '</strong></div>' +
    '<div class="score-row"><span>Pontuação Final — Pai:</span><strong>' + estadoAtual.scorePai + ' pts</strong></div>' +
    '<div class="score-row"><span>Pontuação Final — Computador:</span><strong>' + estadoAtual.scorePc + ' pts</strong></div>' +
    '<div class="score-row"><span>Vencedor Geral:</span><strong>' + (paiVenceuNoScore ? 'Pai' : (empate ? 'Empate' : 'Computador')) + '</strong></div>';
}