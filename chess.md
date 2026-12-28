---
layout: page
title: Chess
permalink: /chess/
description: Play a game of chess in your browser against the computer or a friend.
---

<link rel="stylesheet" href="{{ '/assets/css/chess.css' | relative_url }}">

# Chess

Play against the computer, or pass the device back and forth with a friend. Tap a piece to see where it can go, then tap a square to move.

<p class="chess-warning" role="note"><strong>Warning:</strong> the chess bot is really strong. Good luck.</p>

<div id="chess-game" class="chess">
  <div class="chess-controls">
    <label>Opponent
      <select id="chess-mode">
        <option value="computer" selected>Computer</option>
        <option value="friend">Friend (same device)</option>
      </select>
    </label>
    <label>Play as
      <select id="chess-color">
        <option value="w" selected>White</option>
        <option value="b">Black</option>
      </select>
    </label>
    <label>Level
      <select id="chess-level">
        <option value="1">Easy</option>
        <option value="2" selected>Medium</option>
        <option value="3">Hard</option>
      </select>
    </label>
  </div>

  <p class="chess-status" role="status" aria-live="polite"></p>

  <div class="chess-wrap">
    <div class="chess-board" aria-label="Chess board"></div>
    <div class="chess-promo" hidden aria-label="Choose a piece to promote to"></div>
  </div>

  <div class="chess-buttons">
    <button type="button" id="chess-new">New game</button>
    <button type="button" id="chess-undo">Undo</button>
    <button type="button" id="chess-flip">Flip board</button>
  </div>

  <h2>Moves</h2>
  <p class="chess-no-moves">No moves yet</p>
  <ol class="chess-moves"></ol>
</div>

<noscript>The chess game needs JavaScript turned on.</noscript>

<script src="{{ '/assets/js/chess.js' | relative_url }}"></script>
