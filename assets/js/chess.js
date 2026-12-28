/* Chess for /chess/: full rules, click-to-move, and a small alpha-beta computer opponent.
   No dependencies. Board squares are 0..63, a8 = 0, h1 = 63. */
(function () {
  "use strict";

  var root = document.getElementById("chess-game");
  if (!root) return;

  // ---------- Rules ----------

  var N = -8, S = 8, E = 1, W = -1;
  var KNIGHT = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var KING = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var ROOK = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var BISHOP = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  var GLYPH = { K: "\u2654", Q: "\u2655", R: "\u2656", B: "\u2657", N: "\u2658", P: "\u2659",
                k: "\u265A", q: "\u265B", r: "\u265C", b: "\u265D", n: "\u265E", p: "\u265F" };
  var NAME = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

  function colorOf(p) { return p ? (p === p.toUpperCase() ? "w" : "b") : null; }
  function rowOf(i) { return i >> 3; }
  function colOf(i) { return i & 7; }
  function sq(r, c) { return r * 8 + c; }
  function onBoard(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  function sqName(i) { return "abcdefgh"[colOf(i)] + (8 - rowOf(i)); }

  function startPosition() {
    var b = [];
    var back = "rnbqkbnr";
    for (var i = 0; i < 64; i++) b.push(null);
    for (var c = 0; c < 8; c++) {
      b[c] = back[c];
      b[8 + c] = "p";
      b[48 + c] = "P";
      b[56 + c] = back[c].toUpperCase();
    }
    return { board: b, turn: "w", castle: { K: true, Q: true, k: true, q: true }, ep: -1, half: 0, full: 1 };
  }

  function clonePos(p) {
    return { board: p.board.slice(), turn: p.turn,
             castle: { K: p.castle.K, Q: p.castle.Q, k: p.castle.k, q: p.castle.q },
             ep: p.ep, half: p.half, full: p.full };
  }

  // Is square i attacked by side `by`?
  function attacked(b, i, by) {
    var r = rowOf(i), c = colOf(i), k, rr, cc, p;
    // pawns
    var pr = by === "w" ? r + 1 : r - 1;
    var pawn = by === "w" ? "P" : "p";
    if (onBoard(pr, c - 1) && b[sq(pr, c - 1)] === pawn) return true;
    if (onBoard(pr, c + 1) && b[sq(pr, c + 1)] === pawn) return true;
    var knight = by === "w" ? "N" : "n";
    for (k = 0; k < 8; k++) {
      rr = r + KNIGHT[k][0]; cc = c + KNIGHT[k][1];
      if (onBoard(rr, cc) && b[sq(rr, cc)] === knight) return true;
    }
    var king = by === "w" ? "K" : "k";
    for (k = 0; k < 8; k++) {
      rr = r + KING[k][0]; cc = c + KING[k][1];
      if (onBoard(rr, cc) && b[sq(rr, cc)] === king) return true;
    }
    var rq = by === "w" ? "RQ" : "rq", bq = by === "w" ? "BQ" : "bq";
    for (k = 0; k < 4; k++) {
      rr = r + ROOK[k][0]; cc = c + ROOK[k][1];
      while (onBoard(rr, cc)) {
        p = b[sq(rr, cc)];
        if (p) { if (rq.indexOf(p) >= 0) return true; break; }
        rr += ROOK[k][0]; cc += ROOK[k][1];
      }
      rr = r + BISHOP[k][0]; cc = c + BISHOP[k][1];
      while (onBoard(rr, cc)) {
        p = b[sq(rr, cc)];
        if (p) { if (bq.indexOf(p) >= 0) return true; break; }
        rr += BISHOP[k][0]; cc += BISHOP[k][1];
      }
    }
    return false;
  }

  function kingSquare(b, side) {
    var k = side === "w" ? "K" : "k";
    for (var i = 0; i < 64; i++) if (b[i] === k) return i;
    return -1;
  }

  function inCheck(pos, side) {
    return attacked(pos.board, kingSquare(pos.board, side), side === "w" ? "b" : "w");
  }

  // Pseudo-legal moves; each move is {from, to, piece, captured, promo, flag}
  function pseudoMoves(pos) {
    var b = pos.board, side = pos.turn, moves = [];
    var enemy = side === "w" ? "b" : "w";
    function add(from, to, flag) {
      var piece = b[from];
      var m = { from: from, to: to, piece: piece, captured: b[to], promo: null, flag: flag || "" };
      if (flag === "ep") m.captured = side === "w" ? "p" : "P";
      if (piece.toLowerCase() === "p" && (rowOf(to) === 0 || rowOf(to) === 7)) {
        "qrbn".split("").forEach(function (pr) {
          var mm = Object.assign({}, m);
          mm.promo = side === "w" ? pr.toUpperCase() : pr;
          moves.push(mm);
        });
      } else moves.push(m);
    }
    for (var i = 0; i < 64; i++) {
      var p = b[i];
      if (!p || colorOf(p) !== side) continue;
      var t = p.toLowerCase(), r = rowOf(i), c = colOf(i), k, rr, cc, j;
      if (t === "p") {
        var dir = side === "w" ? -1 : 1, startRow = side === "w" ? 6 : 1;
        rr = r + dir;
        if (onBoard(rr, c) && !b[sq(rr, c)]) {
          add(i, sq(rr, c));
          if (r === startRow && !b[sq(rr + dir, c)]) add(i, sq(rr + dir, c), "double");
        }
        for (var dc = -1; dc <= 1; dc += 2) {
          cc = c + dc;
          if (!onBoard(rr, cc)) continue;
          j = sq(rr, cc);
          if (b[j] && colorOf(b[j]) === enemy) add(i, j);
          else if (j === pos.ep) add(i, j, "ep");
        }
      } else if (t === "n" || t === "k") {
        var offs = t === "n" ? KNIGHT : KING;
        for (k = 0; k < 8; k++) {
          rr = r + offs[k][0]; cc = c + offs[k][1];
          if (!onBoard(rr, cc)) continue;
          j = sq(rr, cc);
          if (!b[j] || colorOf(b[j]) === enemy) add(i, j);
        }
        if (t === "k") {
          var home = side === "w" ? 60 : 4;
          if (i === home && !attacked(b, home, enemy)) {
            var ks = side === "w" ? "K" : "k", qs = side === "w" ? "Q" : "q";
            if (pos.castle[ks] && !b[home + 1] && !b[home + 2] &&
                !attacked(b, home + 1, enemy) && !attacked(b, home + 2, enemy))
              add(i, home + 2, "castleK");
            if (pos.castle[qs] && !b[home - 1] && !b[home - 2] && !b[home - 3] &&
                !attacked(b, home - 1, enemy) && !attacked(b, home - 2, enemy))
              add(i, home - 2, "castleQ");
          }
        }
      } else {
        var dirs = t === "r" ? ROOK : t === "b" ? BISHOP : ROOK.concat(BISHOP);
        for (k = 0; k < dirs.length; k++) {
          rr = r + dirs[k][0]; cc = c + dirs[k][1];
          while (onBoard(rr, cc)) {
            j = sq(rr, cc);
            if (b[j]) { if (colorOf(b[j]) === enemy) add(i, j); break; }
            add(i, j);
            rr += dirs[k][0]; cc += dirs[k][1];
          }
        }
      }
    }
    return moves;
  }

  function makeMove(pos, m) {
    var n = clonePos(pos), b = n.board, side = pos.turn;
    b[m.to] = m.promo || m.piece;
    b[m.from] = null;
    if (m.flag === "ep") b[m.to + (side === "w" ? S : N)] = null;
    if (m.flag === "castleK") { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = null; }
    if (m.flag === "castleQ") { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = null; }
    n.ep = m.flag === "double" ? (m.from + m.to) / 2 : -1;
    // castling rights
    [m.from, m.to].forEach(function (s) {
      if (s === 60) { n.castle.K = false; n.castle.Q = false; }
      if (s === 4) { n.castle.k = false; n.castle.q = false; }
      if (s === 63) n.castle.K = false;
      if (s === 56) n.castle.Q = false;
      if (s === 7) n.castle.k = false;
      if (s === 0) n.castle.q = false;
    });
    n.half = (m.piece.toLowerCase() === "p" || m.captured) ? 0 : pos.half + 1;
    if (side === "b") n.full++;
    n.turn = side === "w" ? "b" : "w";
    return n;
  }

  function legalMoves(pos) {
    return pseudoMoves(pos).filter(function (m) {
      return !inCheck(makeMove(pos, m), pos.turn);
    });
  }

  function posKey(pos) {
    var s = "";
    for (var i = 0; i < 64; i++) s += pos.board[i] || ".";
    return s + pos.turn + (pos.castle.K ? "K" : "") + (pos.castle.Q ? "Q" : "") +
      (pos.castle.k ? "k" : "") + (pos.castle.q ? "q" : "") + pos.ep;
  }

  function insufficientMaterial(b) {
    var minors = [], i, p;
    for (i = 0; i < 64; i++) {
      p = b[i];
      if (!p || p.toLowerCase() === "k") continue;
      if ("pqrPQR".indexOf(p) >= 0) return false;
      minors.push({ p: p.toLowerCase(), shade: (rowOf(i) + colOf(i)) & 1 });
    }
    if (minors.length <= 1) return true;
    // only bishops, all on the same colour squares
    return minors.every(function (m) { return m.p === "b" && m.shade === minors[0].shade; });
  }

  function sanFor(pos, m, legal) {
    var t = m.piece.toLowerCase(), s;
    if (m.flag === "castleK") s = "O-O";
    else if (m.flag === "castleQ") s = "O-O-O";
    else {
      s = "";
      if (t !== "p") {
        s = t.toUpperCase();
        var others = legal.filter(function (o) {
          return o.piece === m.piece && o.to === m.to && o.from !== m.from;
        });
        if (others.length) {
          var sameFile = others.some(function (o) { return colOf(o.from) === colOf(m.from); });
          var sameRank = others.some(function (o) { return rowOf(o.from) === rowOf(m.from); });
          if (!sameFile) s += "abcdefgh"[colOf(m.from)];
          else if (!sameRank) s += 8 - rowOf(m.from);
          else s += sqName(m.from);
        }
      } else if (m.captured) s = "abcdefgh"[colOf(m.from)];
      if (m.captured) s += "x";
      s += sqName(m.to);
      if (m.promo) s += "=" + m.promo.toUpperCase();
    }
    var after = makeMove(pos, m);
    if (inCheck(after, after.turn)) s += legalMoves(after).length ? "+" : "#";
    return s;
  }

  // ---------- Computer opponent ----------

  var VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  // Piece-square tables from White's point of view, a8 first.
  var PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10,
        5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5,
        5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30,
        -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30,
        -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10,
        -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10,
        -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10,
        -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10,
        -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10,
        20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
  };

  // Score from the side to move's point of view.
  function evaluate(pos) {
    var score = 0, b = pos.board;
    for (var i = 0; i < 64; i++) {
      var p = b[i];
      if (!p) continue;
      var t = p.toLowerCase();
      if (colorOf(p) === "w") score += VALUE[t] + PST[t][i];
      else score -= VALUE[t] + PST[t][(7 - rowOf(i)) * 8 + colOf(i)];
    }
    return pos.turn === "w" ? score : -score;
  }

  function orderMoves(moves) {
    return moves.sort(function (a, b) {
      var va = (a.captured ? 10 * VALUE[a.captured.toLowerCase()] - VALUE[a.piece.toLowerCase()] : 0) + (a.promo ? 800 : 0);
      var vb = (b.captured ? 10 * VALUE[b.captured.toLowerCase()] - VALUE[b.piece.toLowerCase()] : 0) + (b.promo ? 800 : 0);
      return vb - va;
    });
  }

  var MATE = 100000, nodes = 0, deadline = 0;

  function quiesce(pos, alpha, beta, qdepth) {
    nodes++;
    var stand = evaluate(pos);
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (qdepth <= 0) return alpha;
    var caps = orderMoves(pseudoMoves(pos).filter(function (m) { return m.captured || m.promo; }));
    for (var i = 0; i < caps.length; i++) {
      var n = makeMove(pos, caps[i]);
      if (inCheck(n, pos.turn)) continue;
      var sc = -quiesce(n, -beta, -alpha, qdepth - 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }

  function search(pos, depth, alpha, beta, ply) {
    if (depth <= 0) return quiesce(pos, alpha, beta, 4);
    nodes++;
    var moves = orderMoves(pseudoMoves(pos)), any = false;
    for (var i = 0; i < moves.length; i++) {
      var n = makeMove(pos, moves[i]);
      if (inCheck(n, pos.turn)) continue;
      any = true;
      var sc = -search(n, depth - 1, -beta, -alpha, ply + 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    if (!any) return inCheck(pos, pos.turn) ? -MATE + ply : 0;
    if (pos.half >= 100) return 0;
    return alpha;
  }

  function bestMove(pos, depth, randomness) {
    var moves = orderMoves(legalMoves(pos)), scored = [];
    nodes = 0;
    for (var i = 0; i < moves.length; i++) {
      var sc = -search(makeMove(pos, moves[i]), depth - 1, -MATE - 1, MATE + 1, 1);
      scored.push({ m: moves[i], s: sc + (randomness ? Math.random() * randomness : 0) });
    }
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.length ? scored[0].m : null;
  }

  // ---------- UI ----------

  var LEVELS = { 1: { depth: 1, noise: 120 }, 2: { depth: 2, noise: 30 }, 3: { depth: 3, noise: 8 } };

  var boardEl = root.querySelector(".chess-board");
  var statusEl = root.querySelector(".chess-status");
  var movesEl = root.querySelector(".chess-moves");
  var noMovesEl = root.querySelector(".chess-no-moves");
  var modeEl = root.querySelector("#chess-mode");
  var colorEl = root.querySelector("#chess-color");
  var levelEl = root.querySelector("#chess-level");
  var promoEl = root.querySelector(".chess-promo");

  var state, history, sanList, selected, legalCache, lastMove, flipped, thinking, gameOver, pendingPromo, seen;

  function newGame() {
    state = startPosition();
    history = [];
    sanList = [];
    selected = -1;
    lastMove = null;
    thinking = false;
    gameOver = null;
    pendingPromo = null;
    seen = {};
    seen[posKey(state)] = 1;
    flipped = vsComputer() && colorEl.value === "b";
    legalCache = legalMoves(state);
    render();
    maybeComputer();
  }

  function vsComputer() { return modeEl.value === "computer"; }
  function humanColor() { return colorEl.value; }

  function isHumanTurn() {
    return !vsComputer() || state.turn === humanColor();
  }

  function updateGameOver() {
    var side = state.turn === "w" ? "White" : "Black";
    var other = state.turn === "w" ? "Black" : "White";
    if (!legalCache.length) {
      gameOver = inCheck(state, state.turn) ? "Checkmate. " + other + " wins." : "Stalemate. It's a draw.";
    } else if (state.half >= 100) gameOver = "Draw by the 50-move rule.";
    else if (seen[posKey(state)] >= 3) gameOver = "Draw by threefold repetition.";
    else if (insufficientMaterial(state.board)) gameOver = "Draw: not enough material to checkmate.";
    else gameOver = null;
    return side;
  }

  function play(m) {
    var san = sanFor(state, m, legalCache);
    history.push({ state: state, lastMove: lastMove, key: posKey(state) });
    state = makeMove(state, m);
    var key = posKey(state);
    seen[key] = (seen[key] || 0) + 1;
    sanList.push(san);
    lastMove = m;
    selected = -1;
    legalCache = legalMoves(state);
    updateGameOver();
    render();
    maybeComputer();
  }

  function maybeComputer() {
    if (gameOver || !vsComputer() || state.turn === humanColor()) return;
    thinking = true;
    render();
    var lvl = LEVELS[levelEl.value] || LEVELS[2];
    var gameAtStart = state;
    setTimeout(function () {
      if (state !== gameAtStart) return; // game was reset or undone
      var m = bestMove(state, lvl.depth, lvl.noise);
      thinking = false;
      if (m) play(m); else render();
    }, 250);
  }

  function undo() {
    if (!history.length || thinking) return;
    // In computer mode, take back the computer's reply and your move.
    var steps = vsComputer() ? (state.turn === humanColor() ? 2 : 1) : 1;
    steps = Math.min(steps, history.length);
    for (var s = 0; s < steps; s++) {
      var key = posKey(state);
      seen[key]--;
      var h = history.pop();
      state = h.state;
      lastMove = h.lastMove;
      sanList.pop();
    }
    selected = -1;
    pendingPromo = null;
    legalCache = legalMoves(state);
    updateGameOver();
    render();
    maybeComputer();
  }

  function onSquare(i) {
    if (gameOver || thinking || pendingPromo || !isHumanTurn()) return;
    var p = state.board[i];
    if (selected >= 0) {
      var options = legalCache.filter(function (m) { return m.from === selected && m.to === i; });
      if (options.length) {
        if (options.length > 1) { askPromotion(options); return; }
        play(options[0]);
        return;
      }
    }
    if (p && colorOf(p) === state.turn && i !== selected) selected = i;
    else selected = -1;
    render();
  }

  function askPromotion(options) {
    pendingPromo = options;
    promoEl.innerHTML = "";
    options.forEach(function (m) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = GLYPH[m.promo];
      btn.setAttribute("aria-label", "Promote to " + NAME[m.promo.toLowerCase()]);
      btn.addEventListener("click", function () {
        pendingPromo = null;
        promoEl.hidden = true;
        play(m);
      });
      promoEl.appendChild(btn);
    });
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "chess-promo-cancel";
    cancel.textContent = "\u2715";
    cancel.setAttribute("aria-label", "Cancel");
    cancel.addEventListener("click", function () {
      pendingPromo = null;
      promoEl.hidden = true;
      selected = -1;
      render();
    });
    promoEl.appendChild(cancel);
    promoEl.hidden = false;
  }

  function render() {
    var targets = {};
    if (selected >= 0) legalCache.forEach(function (m) { if (m.from === selected) targets[m.to] = m; });
    var checkSq = inCheck(state, state.turn) ? kingSquare(state.board, state.turn) : -1;
    boardEl.innerHTML = "";
    for (var v = 0; v < 64; v++) {
      var i = flipped ? 63 - v : v;
      var cell = document.createElement("button");
      cell.type = "button";
      var r = rowOf(i), c = colOf(i), p = state.board[i];
      cell.className = "chess-sq " + (((r + c) & 1) ? "dark" : "light");
      if (i === selected) cell.className += " selected";
      if (lastMove && (i === lastMove.from || i === lastMove.to)) cell.className += " last";
      if (i === checkSq) cell.className += " check";
      if (targets[i]) cell.className += p ? " capture" : " target";
      if (p) {
        var span = document.createElement("span");
        span.className = "piece " + (colorOf(p) === "w" ? "white" : "black");
        span.textContent = GLYPH[p.toLowerCase()];
        cell.appendChild(span);
      }
      cell.setAttribute("aria-label", sqName(i) + (p ? " " + (colorOf(p) === "w" ? "white " : "black ") + NAME[p.toLowerCase()] : ""));
      if ((flipped ? v % 8 === 0 : c === 0)) cell.setAttribute("data-rank", 8 - r);
      if ((flipped ? v >= 56 : r === 7)) cell.setAttribute("data-file", "abcdefgh"[c]);
      cell.addEventListener("click", onSquare.bind(null, i));
      boardEl.appendChild(cell);
    }

    var toMove = state.turn === "w" ? "White" : "Black";
    if (gameOver) statusEl.textContent = gameOver;
    else if (thinking) statusEl.textContent = "Computer is thinking\u2026";
    else {
      var who = vsComputer() ? (state.turn === humanColor() ? "Your move" : "Computer's move") : toMove + " to move";
      statusEl.textContent = who + (vsComputer() ? " (" + toMove.toLowerCase() + ")" : "") +
        (inCheck(state, state.turn) ? ". Check!" : ".");
    }

    movesEl.innerHTML = "";
    for (var k = 0; k < sanList.length; k += 2) {
      var li = document.createElement("li");
      li.textContent = sanList[k] + (sanList[k + 1] ? "  " + sanList[k + 1] : "");
      movesEl.appendChild(li);
    }
    movesEl.scrollTop = movesEl.scrollHeight;
    movesEl.hidden = sanList.length === 0;
    noMovesEl.hidden = sanList.length > 0;

    colorEl.disabled = levelEl.disabled = !vsComputer();
  }

  root.querySelector("#chess-new").addEventListener("click", newGame);
  root.querySelector("#chess-undo").addEventListener("click", undo);
  root.querySelector("#chess-flip").addEventListener("click", function () { flipped = !flipped; render(); });
  modeEl.addEventListener("change", newGame);
  colorEl.addEventListener("change", newGame);
  levelEl.addEventListener("change", render);

  // Exposed for testing in the browser console.
  window.__chess = { legalMoves: legalMoves, makeMove: makeMove, startPosition: startPosition,
                     perft: function perft(pos, d) {
                       if (!d) return 1;
                       return legalMoves(pos).reduce(function (n, m) { return n + perft(makeMove(pos, m), d - 1); }, 0);
                     } };

  newGame();
})();
