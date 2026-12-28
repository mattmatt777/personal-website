/* Blackjack simulator for /blackjack/.
   The engine (shoe, hand totals, basic strategy, round play) has no DOM code, so the
   play table and the simulator share it, and Node can load it for testing. */
(function (root) {
  "use strict";

  // ---------- engine ----------

  // Cards are ranks 1-13 (1 = ace, 11-13 = J Q K).
  function cardValue(rank) {
    return rank > 10 ? 10 : rank;
  }

  function handTotal(cards) {
    var total = 0;
    var aces = 0;
    for (var i = 0; i < cards.length; i++) {
      var v = cardValue(cards[i]);
      total += v;
      if (v === 1) aces++;
    }
    var soft = aces > 0 && total + 10 <= 21;
    return { total: soft ? total + 10 : total, soft: soft };
  }

  function isBlackjack(cards) {
    return cards.length === 2 && handTotal(cards).total === 21;
  }

  // A shoe of `decks` decks, reshuffled once `penetration` of it has been dealt.
  function Shoe(decks, penetration, rng) {
    this.decks = decks;
    this.penetration = penetration || 0.75;
    this.rng = rng || Math.random;
    this.cards = [];
    this.shuffle();
  }

  Shoe.prototype.shuffle = function () {
    var cards = [];
    for (var d = 0; d < this.decks * 4; d++) {
      for (var r = 1; r <= 13; r++) cards.push(r);
    }
    for (var i = cards.length - 1; i > 0; i--) {
      var j = Math.floor(this.rng() * (i + 1));
      var t = cards[i];
      cards[i] = cards[j];
      cards[j] = t;
    }
    this.cards = cards;
    this.pos = 0;
    this.cutCard = Math.floor(cards.length * this.penetration);
  };

  Shoe.prototype.needsShuffle = function () {
    return this.pos >= this.cutCard;
  };

  Shoe.prototype.draw = function () {
    if (this.pos >= this.cards.length) this.shuffle();
    return this.cards[this.pos++];
  };

  // Dealer up card as 2-11 (ace = 11).
  function upValue(rank) {
    return rank === 1 ? 11 : cardValue(rank);
  }

  // Multi-deck basic strategy with double after split and no surrender.
  // Returns "H" hit, "S" stand, "D" double, "P" split.
  // opts: { canDouble, canSplit, h17 }
  function basicStrategy(cards, dealerUpRank, opts) {
    var up = upValue(dealerUpRank);
    var h17 = !!opts.h17;
    var canDouble = opts.canDouble && cards.length === 2;
    var ht = handTotal(cards);
    var t = ht.total;

    if (opts.canSplit && cards.length === 2 && cardValue(cards[0]) === cardValue(cards[1])) {
      var p = cardValue(cards[0]);
      var split = false;
      if (p === 1 || p === 8) split = true;
      else if (p === 9) split = up <= 9 && up !== 7;
      else if (p === 7) split = up <= 7;
      else if (p === 6) split = up <= 6;
      else if (p === 4) split = up === 5 || up === 6;
      else if (p === 2 || p === 3) split = up <= 7;
      if (split) return "P";
    }

    function dbl(fallback) {
      return canDouble ? "D" : fallback;
    }

    if (ht.soft) {
      if (t >= 20) return "S";
      if (t === 19) return h17 && up === 6 ? dbl("S") : "S";
      if (t === 18) {
        if (up >= 3 && up <= 6) return dbl("S");
        if (up === 2) return h17 ? dbl("S") : "S";
        if (up === 7 || up === 8) return "S";
        return "H";
      }
      if (t === 17) return up >= 3 && up <= 6 ? dbl("H") : "H";
      if (t === 15 || t === 16) return up >= 4 && up <= 6 ? dbl("H") : "H";
      return up === 5 || up === 6 ? dbl("H") : "H"; // soft 13-14
    }

    if (t >= 17) return "S";
    if (t >= 13) return up <= 6 ? "S" : "H";
    if (t === 12) return up >= 4 && up <= 6 ? "S" : "H";
    if (t === 11) return up === 11 && !h17 ? "H" : dbl("H");
    if (t === 10) return up <= 9 ? dbl("H") : "H";
    if (t === 9) return up >= 3 && up <= 6 ? dbl("H") : "H";
    return "H";
  }

  // Simple strategies to compare against basic strategy in the simulator.
  function mimicDealer(cards) {
    return handTotal(cards).total < 17 ? "H" : "S";
  }

  function neverBust(cards) {
    var ht = handTotal(cards);
    if (ht.soft) return ht.total < 18 ? "H" : "S";
    return ht.total < 12 ? "H" : "S";
  }

  var STRATEGIES = {
    basic: { name: "Basic strategy", fn: basicStrategy },
    mimic: { name: "Mimic the dealer", fn: mimicDealer },
    never: { name: "Never bust", fn: neverBust }
  };

  function dealerShouldHit(cards, h17) {
    var ht = handTotal(cards);
    return ht.total < 17 || (h17 && ht.total === 17 && ht.soft);
  }

  // Plays one round to the end with a strategy. Returns the net result in bet units.
  // rules: { h17, rsa (resplit aces), maxHands }
  function playRound(shoe, strategy, rules) {
    var maxHands = rules.maxHands || 4;
    var player = [shoe.draw()];
    var dealer = [shoe.draw()];
    player.push(shoe.draw());
    dealer.push(shoe.draw());

    var dealerBJ = isBlackjack(dealer);
    if (isBlackjack(player)) return dealerBJ ? 0 : 1.5;
    if (dealerBJ) return -1; // dealer peeks with an ace or ten up

    var hands = [{ cards: player, bet: 1, done: false, splitAces: false }];
    for (var i = 0; i < hands.length; i++) {
      var h = hands[i];
      while (!h.done) {
        if (h.cards.length === 1) h.cards.push(shoe.draw()); // second card after a split
        var acePair = h.cards.length === 2 && h.cards[0] === 1 && h.cards[1] === 1;
        var resplitAces = h.splitAces && acePair && rules.rsa && hands.length < maxHands;
        if ((h.splitAces && !resplitAces) || handTotal(h.cards).total >= 21) {
          h.done = true;
          break;
        }
        var canSplit =
          h.cards.length === 2 &&
          cardValue(h.cards[0]) === cardValue(h.cards[1]) &&
          hands.length < maxHands &&
          !(h.splitAces && !rules.rsa);
        var move = strategy(h.cards, dealer[0], { canDouble: h.cards.length === 2, canSplit: canSplit, h17: rules.h17 });
        if (move === "P" && canSplit) {
          var aces = h.cards[0] === 1;
          var other = { cards: [h.cards.pop()], bet: h.bet, done: false, splitAces: aces, fromSplit: true };
          h.splitAces = aces;
          h.fromSplit = true;
          hands.splice(i + 1, 0, other);
        } else if (move === "D" && h.cards.length === 2) {
          h.bet *= 2;
          h.cards.push(shoe.draw());
          h.done = true;
        } else if (move === "H" || move === "P" || move === "D") {
          h.cards.push(shoe.draw());
        } else {
          h.done = true;
        }
      }
    }

    var live = hands.some(function (x) {
      return handTotal(x.cards).total <= 21;
    });
    if (live) {
      while (dealerShouldHit(dealer, rules.h17)) dealer.push(shoe.draw());
    }
    var d = handTotal(dealer).total;
    var net = 0;
    hands.forEach(function (x) {
      var p = handTotal(x.cards).total;
      if (p > 21) net -= x.bet;
      else if (d > 21 || p > d) net += x.bet;
      else if (p < d) net -= x.bet;
    });
    return net;
  }

  // Hi-Lo count value: 2-6 are +1, 7-9 are 0, tens and aces are -1.
  function hiLo(rank) {
    var v = cardValue(rank);
    if (v >= 2 && v <= 6) return 1;
    if (v === 1 || v === 10) return -1;
    return 0;
  }

  // Seedable RNG so a simulation can be repeated.
  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var engine = {
    cardValue: cardValue,
    handTotal: handTotal,
    isBlackjack: isBlackjack,
    Shoe: Shoe,
    basicStrategy: basicStrategy,
    STRATEGIES: STRATEGIES,
    dealerShouldHit: dealerShouldHit,
    playRound: playRound,
    mulberry32: mulberry32,
    hiLo: hiLo
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = engine;
    return;
  }
  if (typeof document === "undefined") return;
  root.Blackjack = engine;

  // ---------- shared UI helpers ----------

  var RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var SUITS = ["♠", "♥", "♦", "♣"];
  var MOVE_NAMES = { H: "Hit", S: "Stand", D: "Double", P: "Split" };

  function $(id) {
    return document.getElementById(id);
  }

  function money(n) {
    var s = Math.abs(n).toLocaleString("en-CA", { maximumFractionDigits: 0 });
    return (n < 0 ? "−$" : "$") + s;
  }

  function rules() {
    return {
      decks: parseInt($("bj-decks").value, 10),
      h17: $("bj-h17").checked,
      rsa: $("bj-rsa").checked,
      maxHands: 4
    };
  }

  // ---------- play table ----------

  var table = {
    bankroll: 1000,
    bet: 10,
    shoe: null,
    shoeKey: "",
    dealer: [],
    hands: [],
    active: 0,
    inRound: false
  };

  function tableShoe() {
    var r = rules();
    var key = r.decks + "";
    if (!table.shoe || table.shoeKey !== key || table.shoe.needsShuffle()) {
      table.shoe = new Shoe(r.decks, 0.75);
      table.shoeKey = key;
      if (table.dealer.length) setMessage("Shuffling a fresh shoe.");
    }
    return table.shoe;
  }

  function drawCard() {
    return { rank: table.shoe.draw(), suit: SUITS[Math.floor(Math.random() * 4)] };
  }

  function ranks(cards) {
    return cards.map(function (c) {
      return c.rank;
    });
  }

  function cardEl(card, hidden) {
    var el = document.createElement("span");
    if (hidden) {
      el.className = "bj-card bj-card-back";
      el.setAttribute("aria-label", "face-down card");
      return el;
    }
    var red = card.suit === "♥" || card.suit === "♦";
    el.className = "bj-card" + (red ? " bj-red" : "");
    el.textContent = RANKS[card.rank] + card.suit;
    return el;
  }

  function totalLabel(cards) {
    var ht = handTotal(ranks(cards));
    if (isBlackjack(ranks(cards))) return "Blackjack";
    if (ht.total > 21) return ht.total + ", bust";
    return (ht.soft ? "soft " : "") + ht.total;
  }

  function setMessage(text) {
    $("bj-message").textContent = text;
  }

  function render() {
    var dealerBox = $("bj-dealer-cards");
    dealerBox.innerHTML = "";
    var hideHole = table.inRound;
    table.dealer.forEach(function (c, i) {
      dealerBox.appendChild(cardEl(c, hideHole && i === 1));
    });
    $("bj-dealer-total").textContent = table.dealer.length
      ? hideHole
        ? "showing " + (table.dealer[0].rank === 1 ? "A" : cardValue(table.dealer[0].rank))
        : totalLabel(table.dealer)
      : "";

    var handsBox = $("bj-player-hands");
    handsBox.innerHTML = "";
    table.hands.forEach(function (h, i) {
      var wrap = document.createElement("div");
      wrap.className = "bj-hand" + (table.inRound && i === table.active && table.hands.length > 1 ? " bj-hand-active" : "");
      var cards = document.createElement("div");
      cards.className = "bj-cards";
      h.cards.forEach(function (c) {
        cards.appendChild(cardEl(c, false));
      });
      var label = document.createElement("div");
      label.className = "bj-total";
      label.textContent = totalLabel(h.cards) + " · bet " + money(h.bet) + (h.result ? " · " + h.result : "");
      wrap.appendChild(cards);
      wrap.appendChild(label);
      handsBox.appendChild(wrap);
    });

    $("bj-bankroll").textContent = money(table.bankroll);
    $("bj-bet-amount").textContent = money(table.bet);

    var h = table.hands[table.active];
    var canAct = table.inRound && h;
    var onSplitAce = canAct && h.splitAces; // only split again or stand
    var canDouble = canAct && !onSplitAce && h.cards.length === 2 && table.bankroll >= h.bet;
    var canSplit =
      canAct &&
      h.cards.length === 2 &&
      cardValue(h.cards[0].rank) === cardValue(h.cards[1].rank) &&
      table.hands.length < 4 &&
      (!h.splitAces || rules().rsa) &&
      table.bankroll >= h.bet;

    $("bj-deal").disabled = table.inRound || table.bankroll < table.bet;
    $("bj-hit").disabled = !canAct || onSplitAce;
    $("bj-stand").disabled = !canAct;
    $("bj-double").disabled = !canDouble;
    $("bj-split").disabled = !canSplit;
    document.querySelectorAll(".bj-chip").forEach(function (b) {
      b.disabled = table.inRound;
    });

    renderCount();

    var hint = $("bj-hint");
    if (canAct && $("bj-show-hint").checked) {
      var move = basicStrategy(ranks(h.cards), table.dealer[0].rank, {
        canDouble: canDouble,
        canSplit: canSplit,
        h17: rules().h17
      });
      // The move sits behind a spoiler so you can decide first. It stays revealed
      // only while the same decision is on the table.
      var key = table.active + ":" + ranks(h.cards).join(",") + ":" + move;
      if (hint.dataset.key !== key) {
        hint.dataset.key = key;
        hint.textContent = "Basic strategy says: ";
        var spoiler = document.createElement("button");
        spoiler.type = "button";
        spoiler.className = "bj-spoiler";
        spoiler.textContent = MOVE_NAMES[move];
        spoiler.setAttribute("aria-label", "Reveal basic strategy hint");
        spoiler.title = "Click to reveal";
        spoiler.addEventListener("click", function () {
          spoiler.classList.add("bj-revealed");
          spoiler.removeAttribute("aria-label");
          spoiler.removeAttribute("title");
          spoiler.disabled = true;
        });
        hint.appendChild(spoiler);
        hint.appendChild(document.createTextNode("."));
      }
    } else {
      delete hint.dataset.key;
      hint.textContent = "";
    }
  }

  // Running count of every card seen in this shoe. The dealer's hole card
  // only counts once it is turned over.
  function renderCount() {
    var box = $("bj-count");
    if (!$("bj-show-count").checked || !table.shoe) {
      box.hidden = true;
      return;
    }
    var shoe = table.shoe;
    var rc = 0;
    for (var i = 0; i < shoe.pos; i++) rc += hiLo(shoe.cards[i]);
    if (table.inRound && table.dealer[1]) rc -= hiLo(table.dealer[1].rank);
    var decksLeft = (shoe.cards.length - shoe.pos) / 52;
    var tc = rc / Math.max(decksLeft, 0.25);
    box.hidden = false;
    box.textContent =
      "Running count " + signed(rc) + " · true count " + signed(Math.round(tc * 10) / 10) + " · " + decksLeft.toFixed(1) + " decks left";
  }

  function signed(n) {
    return n > 0 ? "+" + n : n < 0 ? "−" + Math.abs(n) : "0";
  }

  function deal() {
    if (table.inRound || table.bankroll < table.bet) return;
    tableShoe();
    table.bankroll -= table.bet;
    // Deal in casino order: player, dealer, player, dealer.
    var p1 = drawCard();
    var d1 = drawCard();
    var p2 = drawCard();
    var d2 = drawCard();
    table.dealer = [d1, d2];
    table.hands = [{ cards: [p1, p2], bet: table.bet, splitAces: false, fromSplit: false }];
    table.active = 0;
    table.inRound = true;
    setMessage("");

    var playerBJ = isBlackjack(ranks(table.hands[0].cards));
    var dealerBJ = isBlackjack(ranks(table.dealer));
    if (playerBJ || dealerBJ) {
      finishRound();
      return;
    }
    render();
  }

  function currentHand() {
    return table.hands[table.active];
  }

  // A split ace normally gets one card and is finished. With resplit aces on,
  // a split ace that draws another ace can be split again (or stood on).
  function canResplitAces(h) {
    return (
      h.splitAces &&
      rules().rsa &&
      h.cards.length === 2 &&
      h.cards[0].rank === 1 &&
      h.cards[1].rank === 1 &&
      table.hands.length < 4
    );
  }

  function nextHand() {
    table.active++;
    while (table.active < table.hands.length) {
      var h = currentHand();
      if (h.cards.length === 1) h.cards.push(drawCard());
      var t = handTotal(ranks(h.cards)).total;
      if ((h.splitAces && !canResplitAces(h)) || t >= 21) {
        table.active++;
        continue;
      }
      render();
      return;
    }
    finishRound();
  }

  function hit() {
    var h = currentHand();
    h.cards.push(drawCard());
    if (handTotal(ranks(h.cards)).total >= 21) nextHand();
    else render();
  }

  function stand() {
    nextHand();
  }

  function doubleDown() {
    var h = currentHand();
    table.bankroll -= h.bet;
    h.bet *= 2;
    h.cards.push(drawCard());
    nextHand();
  }

  function split() {
    var h = currentHand();
    table.bankroll -= h.bet;
    var aces = h.cards[0].rank === 1;
    var other = { cards: [h.cards.pop()], bet: h.bet, splitAces: aces, fromSplit: true };
    h.splitAces = aces;
    h.fromSplit = true;
    table.hands.splice(table.active + 1, 0, other);
    h.cards.push(drawCard());
    if ((aces && !canResplitAces(h)) || handTotal(ranks(h.cards)).total >= 21) nextHand();
    else render();
  }

  function finishRound() {
    table.inRound = false;
    var r = rules();
    var dealerBJ = isBlackjack(ranks(table.dealer));
    var first = table.hands[0];
    var net = 0;

    if (table.hands.length === 1 && isBlackjack(ranks(first.cards)) && !first.fromSplit) {
      if (dealerBJ) {
        first.result = "push";
        table.bankroll += first.bet;
      } else {
        first.result = "blackjack pays 3:2";
        table.bankroll += first.bet * 2.5;
        net = first.bet * 1.5;
      }
    } else if (dealerBJ) {
      first.result = "lose";
      net = -first.bet;
    } else {
      var live = table.hands.some(function (h) {
        return handTotal(ranks(h.cards)).total <= 21;
      });
      if (live) {
        while (dealerShouldHit(ranks(table.dealer), r.h17)) table.dealer.push(drawCard());
      }
      var d = handTotal(ranks(table.dealer)).total;
      table.hands.forEach(function (h) {
        var p = handTotal(ranks(h.cards)).total;
        if (p > 21) {
          h.result = "lose";
          net -= h.bet;
        } else if (d > 21 || p > d) {
          h.result = "win";
          table.bankroll += h.bet * 2;
          net += h.bet;
        } else if (p < d) {
          h.result = "lose";
          net -= h.bet;
        } else {
          h.result = "push";
          table.bankroll += h.bet;
        }
      });
    }

    var msg = dealerBJ ? "Dealer has blackjack. " : "";
    if (net > 0) msg += "You win " + money(net) + ".";
    else if (net < 0) msg += "You lose " + money(-net) + ".";
    else msg += "Push. Your bet comes back.";
    if (table.bankroll < 5) msg += " You're out of chips. Reset the bankroll to keep playing.";
    setMessage(msg);
    if (table.bet > table.bankroll && table.bankroll >= 5) {
      table.bet = Math.max(5, Math.floor(table.bankroll / 5) * 5);
    }
    render();
  }

  function setupTable() {
    document.querySelectorAll(".bj-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-chip");
        if (v === "clear") table.bet = 5;
        else table.bet = Math.min(table.bankroll, table.bet + parseInt(v, 10));
        if (table.bet < 5) table.bet = 5;
        render();
      });
    });
    $("bj-deal").addEventListener("click", deal);
    $("bj-hit").addEventListener("click", hit);
    $("bj-stand").addEventListener("click", stand);
    $("bj-double").addEventListener("click", doubleDown);
    $("bj-split").addEventListener("click", split);
    $("bj-show-hint").addEventListener("change", render);
    $("bj-show-count").addEventListener("change", render);
    $("bj-reset").addEventListener("click", function () {
      if (table.inRound) return;
      table.bankroll = 1000;
      table.bet = 10;
      table.dealer = [];
      table.hands = [];
      setMessage("Bankroll reset to $1,000.");
      render();
    });
    document.addEventListener("keydown", function (e) {
      if (e.target.closest && e.target.closest("input, select, textarea")) return;
      var keys = { d: "bj-deal", h: "bj-hit", s: "bj-stand", x: "bj-double", p: "bj-split" };
      var id = keys[e.key.toLowerCase()];
      if (id && !e.metaKey && !e.ctrlKey && !e.altKey && !$(id).disabled) {
        e.preventDefault();
        $(id).click();
      }
    });
    render();
  }

  // ---------- simulator ----------

  var SERIES = ["basic", "mimic", "never"];
  var sim = { running: false, data: null };

  function runSimulation() {
    if (sim.running) {
      sim.running = false;
      return;
    }
    var r = rules();
    var hands = parseInt($("bj-sim-hands").value, 10);
    var bet = parseInt($("bj-sim-bet").value, 10) || 10;
    var start = parseInt($("bj-sim-bankroll").value, 10) || 1000;
    var seed = Math.floor(Math.random() * 1e9);
    var points = 300;
    var every = Math.max(1, Math.floor(hands / points));

    var runs = SERIES.map(function (key) {
      // Each strategy gets its own shoe from the same seed, so luck is comparable.
      return {
        key: key,
        name: STRATEGIES[key].name,
        fn: STRATEGIES[key].fn,
        shoe: new Shoe(r.decks, 0.75, mulberry32(seed)),
        net: 0,
        wins: 0,
        losses: 0,
        pushes: 0,
        sumSq: 0,
        low: 0,
        bustedAt: null,
        path: [{ x: 0, y: start }]
      };
    });

    sim.running = true;
    sim.data = { runs: runs, hands: hands, bet: bet, start: start, done: 0 };
    $("bj-sim-run").textContent = "Stop";
    var done = 0;

    function chunk() {
      if (!sim.running) return finish();
      var end = Math.min(hands, done + 20000);
      for (; done < end; ) {
        done++;
        for (var k = 0; k < runs.length; k++) {
          var run = runs[k];
          if (run.shoe.needsShuffle()) run.shoe.shuffle();
          var n = playRound(run.shoe, run.fn, r);
          run.net += n;
          run.sumSq += n * n;
          if (n > 0) run.wins++;
          else if (n < 0) run.losses++;
          else run.pushes++;
          var bank = start + run.net * bet;
          if (bank < run.low) run.low = bank;
          if (run.bustedAt === null && bank <= 0) run.bustedAt = done;
          if (done % every === 0 || done === hands) run.path.push({ x: done, y: bank });
        }
      }
      sim.data.done = done;
      $("bj-sim-progress").textContent = done < hands ? "Simulated " + done.toLocaleString("en-CA") + " of " + hands.toLocaleString("en-CA") + " hands…" : "";
      drawChart();
      renderStats();
      if (done < hands) setTimeout(chunk, 0);
      else finish();
    }

    function finish() {
      sim.running = false;
      $("bj-sim-run").textContent = "Run simulation";
      $("bj-sim-progress").textContent = "";
      drawChart();
      renderStats();
    }

    setTimeout(chunk, 0);
  }

  function pct(n, d) {
    return d ? ((100 * n) / d).toFixed(1) + "%" : "–";
  }

  function renderStats() {
    var data = sim.data;
    if (!data) return;
    var body = $("bj-sim-stats");
    body.innerHTML = "";
    data.runs.forEach(function (run, i) {
      var n = data.done;
      var edge = n ? (100 * run.net) / n : 0;
      // 95% interval on the average result per hand.
      var sd = n > 1 ? Math.sqrt(run.sumSq / n - Math.pow(run.net / n, 2)) : 0;
      var ci = n ? (196 * sd) / Math.sqrt(n) : 0;
      var tr = document.createElement("tr");
      var cells = [
        '<span class="bj-swatch bj-s' + (i + 1) + '"></span>' + run.name,
        (edge >= 0 ? "+" : "−") + Math.abs(edge).toFixed(2) + "%<br><small>±&nbsp;" + ci.toFixed(2) + "</small>",
        money(data.start + run.net * data.bet),
        pct(run.wins, n) + " / " + pct(run.losses, n) + " / " + pct(run.pushes, n)
      ];
      cells.forEach(function (html) {
        var td = document.createElement("td");
        td.innerHTML = html;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    $("bj-sim-results").hidden = false;
  }

  function cssVar(el, name) {
    return getComputedStyle(el).getPropertyValue(name).trim();
  }

  function niceStep(range, count) {
    var raw = range / count;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    var step = norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10;
    return step * mag;
  }

  function shortMoney(v) {
    var a = Math.abs(v);
    var s = a >= 1e6 ? (a / 1e6).toFixed(a % 1e6 ? 1 : 0) + "M" : a >= 1e3 ? (a / 1e3).toFixed(a % 1e3 ? 1 : 0) + "k" : a.toFixed(0);
    return (v < 0 ? "−$" : "$") + s;
  }

  var chart = { geom: null, hover: null };

  function drawChart() {
    var canvas = $("bj-chart");
    var wrap = canvas.parentElement;
    var data = sim.data;
    var w = wrap.clientWidth;
    var h = Math.max(220, Math.min(340, Math.round(w * 0.55)));
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + "px";
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!data) return;

    var text = cssVar(wrap, "--color-text");
    var muted = cssVar(wrap, "--bj-muted");
    var grid = cssVar(wrap, "--color-border");
    var surface = cssVar(wrap, "--color-background");
    var colors = [cssVar(wrap, "--bj-series-1"), cssVar(wrap, "--bj-series-2"), cssVar(wrap, "--bj-series-3")];
    var font = getComputedStyle(wrap).fontFamily;

    var ymin = Infinity;
    var ymax = -Infinity;
    data.runs.forEach(function (run) {
      run.path.forEach(function (p) {
        if (p.y < ymin) ymin = p.y;
        if (p.y > ymax) ymax = p.y;
      });
    });
    if (ymin === ymax) {
      ymin -= 100;
      ymax += 100;
    }
    var step = niceStep(ymax - ymin, 4);
    ymin = Math.floor(ymin / step) * step;
    ymax = Math.ceil(ymax / step) * step;

    ctx.font = "12px " + font;
    var labelW = 0;
    for (var v = ymin; v <= ymax + step / 2; v += step) labelW = Math.max(labelW, ctx.measureText(shortMoney(v)).width);
    var endLabelW = w < 480 ? 0 : 110;
    var pad = { l: labelW + 10, r: endLabelW + 8, t: 10, b: 26 };
    var pw = w - pad.l - pad.r;
    var ph = h - pad.t - pad.b;
    var xmax = data.hands;
    function X(x) {
      return pad.l + (x / xmax) * pw;
    }
    function Y(y) {
      return pad.t + (1 - (y - ymin) / (ymax - ymin)) * ph;
    }
    chart.geom = { X: X, Y: Y, pad: pad, pw: pw, ph: ph, xmax: xmax, w: w, h: h };

    // grid and y labels
    ctx.lineWidth = 1;
    ctx.fillStyle = muted;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (v = ymin; v <= ymax + step / 2; v += step) {
      var y = Math.round(Y(v)) + 0.5;
      ctx.strokeStyle = grid;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + pw, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillText(shortMoney(v), pad.l - 6, y);
    }
    // starting bankroll reference
    ctx.strokeStyle = muted;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.l, Math.round(Y(data.start)) + 0.5);
    ctx.lineTo(pad.l + pw, Math.round(Y(data.start)) + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // x labels
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    var xs = niceStep(xmax, w < 480 ? 3 : 5);
    for (var x = 0; x <= xmax; x += xs) {
      var xl = x === 0 ? "0 hands" : x >= 1000 ? x / 1000 + "k" : String(x);
      ctx.textAlign = x === 0 ? "left" : x + xs > xmax && !endLabelW ? "right" : "center";
      ctx.fillText(xl, X(x), pad.t + ph + 8);
    }

    // lines, drawn last-first so basic strategy sits on top
    for (var i = data.runs.length - 1; i >= 0; i--) {
      var run = data.runs[i];
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      run.path.forEach(function (p, j) {
        if (j === 0) ctx.moveTo(X(p.x), Y(p.y));
        else ctx.lineTo(X(p.x), Y(p.y));
      });
      ctx.stroke();
    }

    // direct end labels, nudged apart so they don't collide
    if (endLabelW) {
      var labels = data.runs.map(function (run, i) {
        var last = run.path[run.path.length - 1];
        return { i: i, name: run.name, y: Y(last.y), x: X(last.x) };
      });
      labels.sort(function (a, b) {
        return a.y - b.y;
      });
      for (var k = 1; k < labels.length; k++) {
        if (labels[k].y - labels[k - 1].y < 15) labels[k].y = labels[k - 1].y + 15;
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      labels.forEach(function (l) {
        ctx.fillStyle = colors[l.i];
        ctx.beginPath();
        ctx.arc(l.x + 10, l.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = text;
        ctx.fillText(l.name, l.x + 18, l.y);
      });
    }

    // hover crosshair
    if (chart.hover !== null && data.done > 0) {
      var hx = Math.max(0, Math.min(data.done, chart.hover));
      var idx = 0;
      var path0 = data.runs[0].path;
      for (var q = 0; q < path0.length; q++) {
        if (Math.abs(path0[q].x - hx) < Math.abs(path0[idx].x - hx)) idx = q;
      }
      var px = X(path0[idx].x);
      ctx.strokeStyle = muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(px) + 0.5, pad.t);
      ctx.lineTo(Math.round(px) + 0.5, pad.t + ph);
      ctx.stroke();
      var tip = ["After " + path0[idx].x.toLocaleString("en-CA") + " hands"];
      data.runs.forEach(function (run, i) {
        var p = run.path[Math.min(idx, run.path.length - 1)];
        ctx.fillStyle = colors[i];
        ctx.strokeStyle = surface;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, Y(p.y), 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        tip.push(run.name + ": " + money(p.y));
      });
      var tipEl = $("bj-chart-tip");
      tipEl.textContent = "";
      tip.forEach(function (line, j) {
        var div = document.createElement("div");
        if (j > 0) {
          var sw = document.createElement("span");
          sw.className = "bj-swatch bj-s" + j;
          div.appendChild(sw);
        }
        div.appendChild(document.createTextNode(line));
        tipEl.appendChild(div);
      });
      tipEl.hidden = false;
      var left = px + 12;
      if (left + tipEl.offsetWidth > w) left = px - 12 - tipEl.offsetWidth;
      if (left < 0) left = 0;
      tipEl.style.left = left + "px";
      tipEl.style.top = canvas.offsetTop + pad.t + "px";
    } else {
      $("bj-chart-tip").hidden = true;
    }
  }

  // ---------- count practice ----------

  var drill = { cards: [], shown: 0, timer: null, right: 0, total: 0, phase: "idle" };

  function drillStart() {
    clearTimeout(drill.timer);
    var n = parseInt($("bj-drill-cards").value, 10);
    var shoe = new Shoe(1, 1); // one shuffled deck, so a full deck counts back to 0
    drill.cards = [];
    var suitsUsed = {};
    for (var i = 0; i < n; i++) {
      var rank = shoe.draw();
      suitsUsed[rank] = (suitsUsed[rank] || 0) + 1; // each rank gets each suit once, like a real deck
      drill.cards.push({ rank: rank, suit: SUITS[suitsUsed[rank] - 1] });
    }
    drill.shown = 0;
    drill.phase = "showing";
    $("bj-drill-answer").hidden = true;
    $("bj-drill-result").textContent = "";
    $("bj-drill-breakdown").hidden = true;
    $("bj-drill-start").textContent = "Restart";
    drillStep();
  }

  function drillStep() {
    var per = parseInt($("bj-drill-per").value, 10);
    var ms = parseInt($("bj-drill-speed").value, 10);
    var box = $("bj-drill-cards-shown");
    box.innerHTML = "";
    if (drill.shown >= drill.cards.length) {
      drill.phase = "answer";
      $("bj-drill-progress").textContent = "Done. What's the running count?";
      $("bj-drill-answer").hidden = false;
      $("bj-drill-guess").value = "";
      $("bj-drill-guess").focus();
      return;
    }
    var batch = drill.cards.slice(drill.shown, drill.shown + per);
    batch.forEach(function (c) {
      box.appendChild(cardEl(c, false));
    });
    drill.shown += batch.length;
    $("bj-drill-progress").textContent = "Card " + drill.shown + " of " + drill.cards.length;
    drill.timer = setTimeout(drillStep, ms * batch.length);
  }

  function drillCheck(e) {
    e.preventDefault();
    if (drill.phase !== "answer") return;
    var raw = $("bj-drill-guess").value.trim().replace("−", "-").replace("+", "");
    if (raw === "" || isNaN(parseInt(raw, 10))) {
      $("bj-drill-result").textContent = "Type a number, like 3 or -2.";
      return;
    }
    var guess = parseInt(raw, 10);
    var answer = 0;
    drill.cards.forEach(function (c) {
      answer += hiLo(c.rank);
    });
    drill.total++;
    if (guess === answer) drill.right++;
    drill.phase = "checked";
    $("bj-drill-result").textContent =
      (guess === answer ? "Correct! The count is " + signed(answer) + "." : "Not quite. The count is " + signed(answer) + ", and you said " + signed(guess) + ".") +
      " Score: " + drill.right + " of " + drill.total + ".";

    var list = $("bj-drill-list");
    list.innerHTML = "";
    var rc = 0;
    drill.cards.forEach(function (c) {
      rc += hiLo(c.rank);
      var item = document.createElement("span");
      item.className = "bj-drill-item";
      item.appendChild(cardEl(c, false));
      var v = document.createElement("small");
      v.textContent = signed(hiLo(c.rank)) + " → " + signed(rc);
      item.appendChild(v);
      list.appendChild(item);
    });
    $("bj-drill-breakdown").hidden = false;
    $("bj-drill-breakdown").open = guess !== answer;
    $("bj-drill-progress").textContent = "";
    $("bj-drill-start").textContent = "Next round";
  }

  function setupDrill() {
    $("bj-drill-start").addEventListener("click", drillStart);
    $("bj-drill-answer").addEventListener("submit", drillCheck);
  }

  function setupSimulator() {
    $("bj-sim-run").addEventListener("click", runSimulation);
    var canvas = $("bj-chart");
    function move(e) {
      if (!chart.geom || !sim.data) return;
      var rect = canvas.getBoundingClientRect();
      var cx = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
      var g = chart.geom;
      if (cx < g.pad.l - 10 || cx > g.pad.l + g.pw + 10) chart.hover = null;
      else chart.hover = ((cx - g.pad.l) / g.pw) * g.xmax;
      drawChart();
    }
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("touchstart", move, { passive: true });
    canvas.addEventListener("touchmove", move, { passive: true });
    canvas.addEventListener("mouseleave", function () {
      chart.hover = null;
      drawChart();
    });
    window.addEventListener("resize", drawChart);
    // Redraw in the new colours when the theme toggles.
    new MutationObserver(drawChart).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", drawChart);
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!$("bj-table")) return;
    setupTable();
    setupSimulator();
    setupDrill();
  });
})(this);
