---
layout: page
title: 3D Printing Commissions
permalink: /commissions/
description: Custom 3D printing by Matthias Wong in Vancouver, BC. Send a model or an idea and get a quote.
---

{% comment %}
Everything marked with class="placeholder" (the yellow highlights on the page) is
for Matt to fill in. Delete the <span class="placeholder"> wrapper once a value is real.
{% endcomment %}

# 3D Printing Commissions

## What I can print

- **Printer:** Bambu Lab A1
- **Build volume:** up to 256 × 256 × 256 mm in one piece. Larger parts can be split and joined.
- **Design help:** don't have a model yet? I can CAD simple parts from a sketch, a photo or a broken original. Design work is quoted per job.
- **Extras:** embedded magnets, spare or replacement parts, assembly of multi-part prints, and post-processing to clean up and finish your parts.

## Materials

<table class="commission-table">
  <thead>
    <tr><th>Material</th><th>Good for</th><th>Colours</th></tr>
  </thead>
  <tbody>
    <tr><td>PLA</td><td>Display pieces, prototypes, gifts</td><td>Black, red, white, blue, green, yellow, purple, orange</td></tr>
    <tr><td>PETG</td><td>Functional parts, some heat and moisture</td><td>White*</td></tr>
    <tr><td>TPU (68D Shore D)</td><td>Tough, impact-resistant parts with a little give: bumpers, gaskets, protective covers</td><td>White*</td></tr>
  </tbody>
</table>

<p class="fine-print">Colours are subject to availability. *Other PETG and TPU colours can be requested but aren’t guaranteed.</p>

## Pricing

Every job gets a quote before I print anything. As a rough guide:

<table class="commission-table">
  <tbody>
    <tr><th>Base fee per order</th><td>$10</td></tr>
    <tr><th>Material and print time</th><td>Quoted per order, typically around $30/kg of filament</td></tr>
    <tr><th>Design work</th><td>Quoted per job</td></tr>
    <tr><th>Extras and post-processing</th><td>Quoted per job</td></tr>
    <tr><th>Minimum order</th><td>None for single-colour prints. Multi-colour prints may have a minimum, depending on the product</td></tr>
  </tbody>
</table>

## Pickup and delivery

You can pick up in West Vancouver, or I can deliver at extra cost.

## How it works

1. Send a request with the form below.
2. I reply with a quote, a timeline and any questions about the design.
3. Once you approve the design and quote, you pay a deposit by e-Transfer and I start printing.
4. I check the part and send you a photo, and you pay the balance by e-Transfer on pickup or delivery.

## Request a quote

{% assign formspree = site.commissions.formspree_id | default: "" | strip %}
<form class="commission-form" id="commission-form"
  {% if formspree != "" %}action="https://formspree.io/f/{{ formspree }}" method="POST"{% endif %}
  data-email="{{ site.author.email }}">
  <input type="hidden" name="_subject" value="3D printing request">

  <div class="form-row-2">
    <div>
      <label for="cf-name">Name</label>
      <input id="cf-name" name="name" type="text" autocomplete="name" required>
    </div>
    <div>
      <label for="cf-email">Email</label>
      <input id="cf-email" name="email" type="email" autocomplete="email" required>
    </div>
  </div>

  <label for="cf-model">Model, photo or sketch <small>(optional)</small></label>
  <input id="cf-model" name="model_link" type="text"
    placeholder="Paste a link, or attach files to the email after you press Send">

  <div class="form-row-2">
    <div>
      <label for="cf-material">Material</label>
      <select id="cf-material" name="material">
        <option>Not sure, recommend one</option>
        <option>PLA</option>
        <option>PETG</option>
        <option>TPU</option>
      </select>
    </div>
    <div>
      <label for="cf-qty">Quantity</label>
      <input id="cf-qty" name="quantity" type="number" min="1" value="1">
    </div>
  </div>

  <fieldset class="form-extras">
    <legend>Extras <small>(optional)</small></legend>
    <label><input type="checkbox" name="extras" value="Magnets"> Embedded magnets</label>
    <label><input type="checkbox" name="extras" value="Spare parts"> Spare or replacement parts</label>
    <label><input type="checkbox" name="extras" value="Assembly"> Assembly</label>
    <label><input type="checkbox" name="extras" value="Post-processing"> Post-processing</label>
  </fieldset>

  <label for="cf-date">Needed by <small>(optional)</small></label>
  <input id="cf-date" name="needed_by" type="date">
  <p class="fine-print">Dates start 2 weeks from today. Need it sooner? Quicker turnaround is possible at an additional cost to expedite. Mention it in the details below.</p>
  <script>
    // Earliest selectable date: 14 days from today, in the visitor's local time.
    (function () {
      var d = new Date();
      d.setDate(d.getDate() + 14);
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      document.getElementById("cf-date").min = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    })();
  </script>

  <label for="cf-details">What do you need printed?</label>
  <textarea id="cf-details" name="details" rows="5" required
    placeholder="What it's for, rough size, colour, and anything else I should know."></textarea>

  <button type="submit">Send request</button>
  {% if formspree != "" %}
  <p class="form-note">
    Your request comes straight to me, and I usually reply within <span class="placeholder">[X days]</span>.
    To send model files, photos or sketches, email them to
    <a href="mailto:{{ site.author.email }}?subject=3D%20printing%20request">{{ site.author.email }}</a>.
  </p>
  {% else %}
  <p class="form-note">
    This opens your email app with the request filled in, so you can attach model files, photos or sketches before
    sending.
  </p>
  <p class="form-note">
    No model? No problem: a photo or a sketch with measurements is enough. You can also email me directly at
    <a href="mailto:{{ site.author.email }}?subject=3D%20printing%20request">{{ site.author.email }}</a>.
  </p>
  {% endif %}
</form>

{% if formspree == "" %}
<script>
  // No form service configured: turn the form into a pre-filled email.
  document.getElementById("commission-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, v = function (n) { return (f.elements[n].value || "").trim(); };
    var lines = [
      "Name: " + v("name"),
      "Email: " + v("email"),
      "Model / photos / sketches: " + (v("model_link") || "attached, or none yet"),
      "Material: " + v("material"),
      "Quantity: " + v("quantity"),
      "Extras: " + (Array.prototype.filter.call(f.querySelectorAll('input[name="extras"]'), function (c) { return c.checked; })
        .map(function (c) { return c.value; }).join(", ") || "none"),
      "Needed by: " + (v("needed_by") || "no deadline"),
      "",
      v("details"),
      "",
      "(Attach any model files, photos or sketches to this email.)"
    ];
    window.location.href = "mailto:" + f.dataset.email +
      "?subject=" + encodeURIComponent("3D printing request from " + v("name")) +
      "&body=" + encodeURIComponent(lines.join("\n"));
  });
</script>
{% endif %}
