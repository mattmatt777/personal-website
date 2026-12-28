---
layout: page
title: Blackjack Simulator
permalink: /blackjack/
description: Play blackjack with basic strategy hints, or simulate thousands of hands to see the house edge for different strategies.
---

# Blackjack Simulator

Play a few hands against the dealer, practise counting cards, or let the simulator play thousands of hands to see how much each strategy really costs you. No real money involved.

<div class="bj-rules">
  <label>Decks
    <select id="bj-decks">
      <option value="1">1</option>
      <option value="2">2</option>
      <option value="6" selected>6</option>
      <option value="8">8</option>
    </select>
  </label>
  <label class="bj-check"><input type="checkbox" id="bj-h17"> Dealer hits soft 17</label>
  <label class="bj-check"><input type="checkbox" id="bj-rsa"> Resplit aces</label>
</div>
<p class="bj-note">Blackjack pays 3:2. Double on any two cards, including after a split. The dealer stands on 17 unless "Dealer hits soft 17" is ticked. Split up to four hands. Split aces get one card each and can't be split again unless "Resplit aces" is ticked. The dealer checks for blackjack. No insurance or surrender.</p>

## Play

<div id="bj-table" class="bj-table">
  <div class="bj-row">
    <div class="bj-label">Dealer <span id="bj-dealer-total" class="bj-total"></span></div>
    <div id="bj-dealer-cards" class="bj-cards"></div>
  </div>
  <div class="bj-row">
    <div class="bj-label">You</div>
    <div id="bj-player-hands" class="bj-hands"></div>
  </div>
  <p id="bj-message" class="bj-message" aria-live="polite"></p>
  <p id="bj-hint" class="bj-hint" aria-live="polite"></p>
  <p id="bj-count" class="bj-hint" hidden></p>

  <div class="bj-actions">
    <button id="bj-hit" type="button">Hit</button>
    <button id="bj-stand" type="button">Stand</button>
    <button id="bj-double" type="button">Double</button>
    <button id="bj-split" type="button">Split</button>
  </div>

  <div class="bj-betting">
    <div>Bankroll <strong id="bj-bankroll">$1,000</strong> · Bet <strong id="bj-bet-amount">$10</strong></div>
    <div class="bj-chips">
      <button class="bj-chip" type="button" data-chip="5">+5</button>
      <button class="bj-chip" type="button" data-chip="25">+25</button>
      <button class="bj-chip" type="button" data-chip="100">+100</button>
      <button class="bj-chip bj-chip-clear" type="button" data-chip="clear">Reset bet</button>
    </div>
    <button id="bj-deal" class="bj-primary" type="button">Deal</button>
  </div>

  <div class="bj-footer">
    <span class="bj-toggles">
      <label class="bj-check"><input type="checkbox" id="bj-show-hint" checked> Show basic strategy hint (tap to reveal)</label>
      <label class="bj-check"><input type="checkbox" id="bj-show-count"> Show the count</label>
    </span>
    <button id="bj-reset" class="bj-link" type="button">Reset bankroll</button>
  </div>
  <p class="bj-note bj-keys">Keyboard: D deal, H hit, S stand, X double, P split.</p>
</div>

## Count practice

Card counters keep a running tally of the cards they've seen, because a shoe with lots of tens and aces left favours the player. This drill uses the Hi-Lo count, the most common system:

- **2 to 6:** add 1
- **7 to 9:** no change
- **10, J, Q, K and A:** subtract 1

Cards flash one batch at a time. When they stop, type the running count. A full deck always counts back to 0, which makes it a good self-check. At the table, divide the running count by the decks left to get the true count. Tick "Show the count" above to check yourself while you play.

<div class="bj-rules">
  <label>Cards
    <select id="bj-drill-cards">
      <option value="10">10</option>
      <option value="20" selected>20</option>
      <option value="52">A full deck</option>
    </select>
  </label>
  <label>At a time
    <select id="bj-drill-per">
      <option value="1" selected>1</option>
      <option value="2">2</option>
      <option value="3">3</option>
    </select>
  </label>
  <label>Speed
    <select id="bj-drill-speed">
      <option value="1500">Slow</option>
      <option value="900" selected>Medium</option>
      <option value="500">Fast</option>
      <option value="300">Very fast</option>
    </select>
  </label>
</div>

<div class="bj-table bj-drill">
  <div id="bj-drill-cards-shown" class="bj-cards bj-drill-cards"></div>
  <p id="bj-drill-progress" class="bj-hint" aria-live="polite">Press Start when you're ready.</p>
  <form id="bj-drill-answer" class="bj-drill-answer" hidden>
    <label for="bj-drill-guess">Running count</label>
    <input id="bj-drill-guess" type="text" inputmode="numeric" autocomplete="off" placeholder="e.g. 3 or -2">
    <button type="submit" class="bj-primary">Check</button>
  </form>
  <p id="bj-drill-result" class="bj-message" aria-live="polite"></p>
  <details id="bj-drill-breakdown" class="bj-drill-breakdown" hidden>
    <summary>Card by card</summary>
    <div id="bj-drill-list" class="bj-drill-list"></div>
  </details>
  <div class="bj-actions">
    <button id="bj-drill-start" class="bj-primary" type="button">Start</button>
  </div>
</div>

## Simulate

Each strategy plays the same shuffled shoes with a flat bet, so the difference between the lines comes from the decisions, not the luck of the cards.

- **Basic strategy:** the mathematically best play for every hand, the one the hint above uses.
- **Mimic the dealer:** hit until 17, never double or split.
- **Never bust:** stand on any hard 12 or more, never double or split.

<div class="bj-rules bj-sim-controls">
  <label>Hands
    <select id="bj-sim-hands">
      <option value="1000">1,000</option>
      <option value="10000" selected>10,000</option>
      <option value="100000">100,000</option>
      <option value="1000000">1,000,000</option>
    </select>
  </label>
  <label>Bet per hand
    <input id="bj-sim-bet" type="number" min="1" step="1" value="10">
  </label>
  <label>Starting bankroll
    <input id="bj-sim-bankroll" type="number" min="1" step="100" value="1000">
  </label>
  <button id="bj-sim-run" class="bj-primary" type="button">Run simulation</button>
</div>
<p id="bj-sim-progress" class="bj-note" aria-live="polite"></p>

<div class="bj-chart-wrap">
  <div class="bj-legend" aria-hidden="true">
    <span><span class="bj-swatch bj-s1"></span>Basic strategy</span>
    <span><span class="bj-swatch bj-s2"></span>Mimic the dealer</span>
    <span><span class="bj-swatch bj-s3"></span>Never bust</span>
  </div>
  <canvas id="bj-chart" role="img" aria-label="Bankroll over the simulated hands for each strategy. The table below has the numbers."></canvas>
  <div id="bj-chart-tip" class="bj-chart-tip" hidden></div>
</div>

<div id="bj-sim-results" hidden>
  <table class="commission-table bj-stats">
    <thead>
      <tr><th>Strategy</th><th>Result per hand</th><th>Final bankroll</th><th>Win / lose / push</th></tr>
    </thead>
    <tbody id="bj-sim-stats"></tbody>
  </table>
  <p class="bj-note">Result per hand is your average win or loss as a share of the bet, with a 95% range. A negative number is the house edge. With basic strategy it should settle near −0.5% over a million hands, while the other two give the house roughly ten times that.</p>
</div>

<script src="{{ '/assets/js/blackjack.js' | relative_url }}"></script>
