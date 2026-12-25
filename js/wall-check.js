/* Wall check: which side, what you see, how old. The answer goes into the estimate form already on the page. */
(function () {
  "use strict";
  var w = document.getElementById("wall-check"); if (!w) { return; } w.hidden = false;
  var SIDE = {
    South: "South walls take the most direct sun. Fading and chalk show up here and on the west side first.",
    West: "West walls get the afternoon sun and the downslope wind off the foothills, so they often wear ahead of the rest.",
    East: "Look low on this side. Snow bounces sun back up at lower siding, trim and the undersides of eaves.",
    North: "Water is the thing to check here. It gets in behind a failed caulk joint, freezes, and pushes the paint off."
  };
  var SEE = {
    Fading: ["Wash the wall so new paint has a clean surface.", "Two full coats of a premium line on the walls that take the most sun."],
    Chalking: ["Wash off the chalk. Paint does not hold to powder.", "Check the caulk joints and seal the ones that have opened.", "Two full coats of a premium line."],
    Cracking: ["Scrape to a sound edge, then sand and fill.", "Seal the joints and prime any bare wood.", "Two full coats of a premium line.", "We walk this one in person first."],
    "Bare wood": ["Check for boards that need a carpenter before a painter.", "Scrape, sand and prime all bare wood.", "Seal the joints, then two full coats of a premium line.", "We walk this one in person first."]
  };
  var side = "South", see = "", old = false, out = w.querySelector(".wc-out"), list = w.querySelector(".wc-list"), why = w.querySelector(".wc-why"), go = w.querySelector(".wc-go"), house = w.querySelector(".wc-house");
  function press(sel, v) { w.querySelectorAll(sel).forEach(function (b) { b.setAttribute("aria-pressed", String(b.value === v)); }); }
  function show() {
    press(".wc-side", side); press(".wc-see", see); house.setAttribute("data-side", side); why.textContent = SIDE[side]; out.hidden = !see; if (!see) { return; }
    list.textContent = ""; var s = SEE[see].slice(); if (old) { s.unshift("If it was built before 1978, lead-safe containment and cleanup go in the plan."); }
    s.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; list.appendChild(li); });
    w.querySelector(".wc-head").textContent = side + " wall, " + see.toLowerCase() + ": what the prep usually looks like";
  }
  w.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) { return; } if (b.classList.contains("wc-side")) { side = b.value; show(); } else if (b.classList.contains("wc-see")) { see = b.value; show(); } });
  w.querySelector("#wc-old").addEventListener("change", function () { old = this.checked; show(); });
  go.addEventListener("click", function () {
    var m = document.getElementById("home-m"), s = document.getElementById("home-s"), line = "Wall check: " + side + " wall, " + see.toLowerCase() + (old ? ", may be built before 1978" : "") + ".";
    if (m) { m.value = (line + "\n" + m.value.replace(/^Wall check:.*\n?/, "")).trim() + "\n"; } if (s) { s.value = "Exterior"; s.dataset.touched = "1"; }
    if (see === "Cracking" || see === "Bare wood") { var r = document.querySelector('#estimate input[value="In-person walkthrough"]'); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } }
    try { gtag("event", "wall_check_used", { side: side, seen: see }); } catch (e) { /* optional */ }
    setTimeout(function () { var n = document.getElementById("home-n"); if (n) { n.focus({ preventScroll: true }); } }, 700);
  });
  show();
  if (location.hash === "#wall-check") { w.scrollIntoView(); }
})();
