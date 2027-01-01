/* Seeded RNG for course simulations. Same seed and the same actions replay the same draws. */
(function (global) {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let current = Math.random;
  let seedValue = null;

  const api = {
    random: function () {
      return current();
    },
    setSeed: function (seed) {
      if (seed === null || seed === undefined || seed === "") {
        current = Math.random;
        seedValue = null;
        return null;
      }
      const n = Number(seed);
      if (!Number.isFinite(n)) {
        current = Math.random;
        seedValue = null;
        return null;
      }
      seedValue = n >>> 0;
      current = mulberry32(seedValue);
      return seedValue;
    },
    getSeed: function () {
      return seedValue;
    },
  };

  global.BWRandom = api;

  function mount() {
    if (document.getElementById("bw-seed")) return;
    const host = document.querySelector(".controls") || document.querySelector("main") || document.body;
    const wrap = document.createElement("div");
    wrap.className = "field";
    wrap.innerHTML =
      '<label for="bw-seed">Seed (optional)</label>' +
      '<input id="bw-seed" inputmode="numeric" autocomplete="off" placeholder="Leave blank for a new sequence">' +
      '<button type="button" class="secondary" id="bw-seed-apply">Use this seed</button>' +
      '<p class="meta-line" id="bw-seed-status">No seed is set. Each run uses a new random sequence.</p>';
    host.appendChild(wrap);
    document.getElementById("bw-seed-apply").addEventListener("click", function () {
      const raw = document.getElementById("bw-seed").value.trim();
      const used = api.setSeed(raw);
      const status = document.getElementById("bw-seed-status");
      status.textContent = used === null
        ? "No seed is set. Each run uses a new random sequence."
        : "Seed " + used + " is set. Reset, then repeat the same actions to replay this sequence.";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})(window);
