---
layout: page
title: CAD Portfolio
permalink: /cad/
description: 3D models of parts Matthias Wong designed in SolidWorks. Drag to rotate, scroll or pinch to zoom.
---

<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js"></script>

# CAD Portfolio

Parts I've designed in SolidWorks, most of them printed on my Bambu Lab A1. Drag a model to turn it, and scroll or pinch to zoom.

<div class="cad-grid">
{% for item in site.data.cad %}
  <figure class="cad-card">
    <model-viewer
      src="{{ item.model | prepend: '/assets/models/' | relative_url }}"
      alt="3D model of {{ item.title | escape }}"
      data-color="{{ item.color | default: '#2f6fb3' }}"
      camera-controls
      auto-rotate
      auto-rotate-delay="0"
      rotation-per-second="20deg"
      interaction-prompt="none"
      touch-action="pan-y"
      shadow-intensity="1"
      tone-mapping="neutral"
      camera-orbit="{{ item.orbit | default: '35deg 65deg auto' }}"
      loading="lazy">
    </model-viewer>
    <figcaption>
      <strong>{{ item.title }}</strong>
      {% if item.description %}<span>{{ item.description }}</span>{% endif %}
    </figcaption>
  </figure>
{% endfor %}
</div>

<script>
  // Models exported from SolidWorks have no colour, so tint each one.
  document.querySelectorAll(".cad-card model-viewer").forEach(function (mv) {
    mv.addEventListener("load", function () {
      var colour = mv.dataset.color;
      mv.model.materials.forEach(function (m) {
        var f = m.pbrMetallicRoughness.baseColorFactor;
        if (colour && f[0] === 1 && f[1] === 1 && f[2] === 1) m.pbrMetallicRoughness.setBaseColorFactor(colour);
        m.pbrMetallicRoughness.setMetallicFactor(0);
        m.pbrMetallicRoughness.setRoughnessFactor(0.55);
      });
    });
  });
</script>
