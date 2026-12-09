# Lógica NIM | Laboratório de Estratégia

Uma releitura tática, dinâmica e pontuada do clássico **Jogo do NIM**, desenvolvida em HTML, CSS e JavaScript puro para rodar direto no navegador (desktop e mobile) sem dependências externas.

Diferente da versão tradicional — onde apenas pegar a última peça define o vencedor —, o **Lógica NIM** transforma cada rodada em uma disputa de pontuação quadrática contra uma Inteligência Artificial adaptativa com personalidades distintas.

---

## Principais Mecânicas

### 1. Sistema de Pontuação Quadrática
Cada retirada vale pontos proporcionais ao quadrado da quantidade de peças removidas ($k^2 \times 10$):
* **1 peça:** 10 pts | **2 peças:** 40 pts | **3 peças:** 90 pts | **4 peças:** 160 pts
* **5 peças:** 250 pts | **6 peças:** 360 pts | **7 peças:** 490 pts | **8 peças:** 640 pts
* **Bônus de Encerramento:** Pegar a última peça da mesa garante **+100 pts** no modo Clássico e **+250 pts** nos modos Três Montes e Dinâmico.

### 2. Três Tabuleiros Distintos
* **Clássico (1 Pilha):** Duelo direto onde o jogador define o tamanho da mesa (até 120 peças) e o limite máximo por jogada.
* **Três Montes (Maratona Tática):** O jogador escolhe duas pilhas (16 a 45 peças) e a IA cria a terceira para quebrar a simetria.
  * *Trava de Coluna:* Não é permitido retirar peças da mesma pilha duas vezes seguidas.
  * *Golpe Carregado (até 8 peças):* Alinhar as 3 pilhas ativas em **trinca perfeita** ou **sequência** libera o teto de 8 peças no turno seguinte.
  * *Exaustão Pós-Combo:* Usar um golpe pesado (5 a 8 peças) reduz o teto do próprio jogador para **2 peças** no turno seguinte e destrava todas as pilhas do oponente.
  * *Efeito Elástico (+60 pts):* Jogadores atrás no placar recebem +60 pts extras ao encaixar golpes pesados.
  * *Penalidade de Coluna (−120 pts):* Zerar uma pilha enquanto as outras somam mais de 10 peças aplica multa de 120 pontos.
* **Tabuleiro Dinâmico (50 a 120 Peças):** Mesa longa com casas especiais espalhadas:
  * *Casas Douradas (amarelas):* Concedem **+120 pts** imediatos ao parar exatamente sobre elas.
  * *Casas de Mutação (vermelhas):* Ativam restrições temporárias de 1 turno (proibir repetir a jogada anterior, exigir sobra par, reduzir o teto temporariamente ou permitir apenas retiradas ímpares).

### 3. Inteligência Artificial Adaptativa & Personalidades
* **Calibragem em Tempo Real (`nivelAdaptativo`):** A IA ajusta seu rigor matemático entre `0.25` e `0.88` conforme o desempenho e a vantagem no placar do jogador.
* **Ciclo sem Repetição (`localStorage`):** A cada nova partida, o sistema sorteia uma personalidade diferente da anterior, alterando a paleta visual da interface, as falas e os pesos heurísticos da IA:
  * **O Calculista (Azul):** Prioriza múltiplos exatos, paridade binária (XOR) e a última peça.
  * **O Caçador de Combos (Âmbar):** Busca retiradas máximas, alinhamentos e Casas Douradas.
  * **O Sabotador (Roxo):** Foca em ativar mutações de regra e induzir penalidades de coluna.

---
Adaptação lúdica e estratégica do Jogo do NIM, inspirada nos desafios de lógica e programação do IME-USP (Instituto de Matemática e Estatística da Universidade de São Paulo).
XOR
    ├── modo-dinamico.js    # Geração de casas especiais e mutações temporárias
    └── app.js              # Controlador de interface, timers, radar tático e IA adaptativa
