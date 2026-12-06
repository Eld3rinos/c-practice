/*
 * MemViz: a step-by-step memory visualizer (stack frames, heap blocks, pointer arrows).
 * The steps are prepared by scripts/build.py from visuals/<name>/viz.json, so this file
 * only draws snapshots: window.MemViz.mount(element, visual, { onFinish: fn(id) }).
 */
(function () {
  "use strict";

  var uid = 0;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* Syntax-highlighted HTML for each line of code. */
  function codeLines(code) {
    if (!(window.CodeMirror && window.CodeMirror.runMode)) return code.split("\n").map(esc);
    var lines = [""];
    window.CodeMirror.runMode(code, "text/x-csrc", function (text, style) {
      if (text === "\n") { lines.push(""); return; }
      var h = esc(text);
      lines[lines.length - 1] += style ? '<span class="cm-' + style.replace(/ +/g, " cm-") + '">' + h + "</span>" : h;
    });
    return lines;
  }

  function cellHTML(c, changed) {
    var cls = "viz-cell", val = c.value;
    if (c.ptr) {
      cls += " ptr";
      if (!c.to) cls += c.value === "NULL" ? " null" : " garbage";
      if (c.dangling) cls += " dangling";
      if (c.past) cls += " past";
    } else if (val === "?") {
      cls += " garbage";
    }
    if (changed[c.key]) cls += " changed";
    var title = c.dangling ? "Dangling pointer: the memory it points to is no longer valid" :
      c.past ? "Points one past the end of the array" :
      val === "?" ? "Uninitialized: whatever bytes were there before" : "";
    return '<div class="viz-slot">' +
      (c.label ? '<div class="viz-idx">' + esc(c.label) + "</div>" : "") +
      '<div class="' + cls + '" data-key="' + esc(c.key) + '"' +
      (c.to ? ' data-to="' + esc(c.to) + '"' : "") + (title ? ' title="' + esc(title) + '"' : "") + ">" +
      esc(val) + (c.dangling ? ' <span class="viz-warn">⚠</span>' : "") + "</div>" +
      '<div class="viz-addr">' + esc(c.addr) + "</div></div>";
  }

  function varHTML(v, changed) {
    return '<div class="viz-var" data-key="' + esc(v.key) + '">' +
      '<div class="viz-name"><b>' + esc(v.name) + "</b><span>" + esc(v.type) + "</span></div>" +
      '<div class="viz-cells">' + v.cells.map(function (c) { return cellHTML(c, changed); }).join("") + "</div></div>";
  }

  /* SVG path through the points with rounded corners of radius r. */
  function roundedPath(pts, r) {
    var d = "M" + pts[0][0] + "," + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i], prev = pts[i - 1], next = pts[i + 1];
      var l1 = Math.hypot(p[0] - prev[0], p[1] - prev[1]), l2 = Math.hypot(next[0] - p[0], next[1] - p[1]);
      var rr = Math.min(r, l1 / 2, l2 / 2);
      if (!rr) { d += " L" + p[0] + "," + p[1]; continue; }
      var a = [p[0] - (p[0] - prev[0]) / l1 * rr, p[1] - (p[1] - prev[1]) / l1 * rr];
      var b = [p[0] + (next[0] - p[0]) / l2 * rr, p[1] + (next[1] - p[1]) / l2 * rr];
      d += " L" + a[0] + "," + a[1] + " Q" + p[0] + "," + p[1] + " " + b[0] + "," + b[1];
    }
    var last = pts[pts.length - 1];
    return d + " L" + last[0] + "," + last[1];
  }

  function mount(host, viz, opts) {
    opts = opts || {};
    if (host._vizDestroy) host._vizDestroy();
    var id = ++uid;
    var n = viz.steps.length;
    var step = 0, finished = false, timer = null;
    var usesHeap = viz.steps.some(function (s) { return s.heap.length; });

    host.classList.add("viz");
    host.tabIndex = 0;
    host.setAttribute("role", "group");
    host.setAttribute("aria-label", "Memory visualization: " + viz.title);
    host.innerHTML =
      '<div class="viz-head">' +
        '<div class="viz-title"><span class="viz-badge">🔬 Memory view</span> ' + esc(viz.title) + "</div>" +
        '<div class="viz-controls">' +
          '<button class="btn ghost small" data-act="first" title="Back to the start">⏮</button>' +
          '<button class="btn ghost small" data-act="prev" title="Previous step (←)">◀</button>' +
          '<span class="viz-count"></span>' +
          '<button class="btn primary small" data-act="next" title="Next step (→)">Step ▶</button>' +
          '<button class="btn ghost small" data-act="play" title="Play all steps">⏵ Play</button>' +
        "</div>" +
      "</div>" +
      '<input type="range" class="viz-range" min="0" max="' + (n - 1) + '" value="0" aria-label="Step">' +
      '<div class="viz-body">' +
        '<div class="viz-code"><pre>' + codeLines(viz.code).map(function (h, i) {
          return '<div class="viz-line" data-n="' + (i + 1) + '"><span class="ln">' + (i + 1) + "</span>" + (h || " ") + "</div>";
        }).join("") + "</pre></div>" +
        '<div class="viz-right">' +
          '<div class="viz-note" aria-live="polite"></div>' +
          '<div class="viz-mem' + (usesHeap ? " has-heap" : "") + '">' +
            '<div class="viz-col"><div class="viz-col-title">Stack</div><div class="viz-frames"></div></div>' +
            (usesHeap ? '<div class="viz-col"><div class="viz-col-title">Heap</div><div class="viz-blocks"></div></div>' : "") +
            '<svg class="viz-arrows" aria-hidden="true"></svg>' +
          "</div>" +
          '<div class="viz-out"><div class="viz-out-label">Output</div><pre></pre></div>' +
        "</div>" +
      "</div>" +
      '<div class="viz-foot muted">Addresses are made up and shortened (real ones are longer). ' +
        '<span class="viz-key"><i class="k-garbage">?</i> uninitialized</span>' +
        '<span class="viz-key"><i class="k-changed"></i> just changed</span>' +
        '<span class="viz-key"><i class="k-dangling"></i> dangling pointer</span></div>';

    function q(sel) { return host.querySelector(sel); }
    var mem = q(".viz-mem"), svg = q(".viz-arrows"), codeBox = q(".viz-code");

    function render() {
      var s = viz.steps[step];
      var changed = {};
      s.changed.forEach(function (k) { changed[k] = true; });

      q(".viz-count").textContent = (step + 1) + " / " + n;
      q(".viz-range").value = step;
      q('[data-act="first"]').disabled = q('[data-act="prev"]').disabled = step === 0;
      q('[data-act="next"]').disabled = step === n - 1;
      q('[data-act="play"]').textContent = timer ? "⏸ Pause" : step === n - 1 ? "↺ Replay" : "⏵ Play";

      host.querySelectorAll(".viz-line").forEach(function (el) {
        el.classList.toggle("current", Number(el.dataset.n) === s.line);
      });
      var cur = q(".viz-line.current");
      if (cur) {
        var top = cur.offsetTop, h = codeBox.clientHeight;
        if (top < codeBox.scrollTop + 20 || top > codeBox.scrollTop + h - 40) codeBox.scrollTop = Math.max(0, top - h / 3);
      }

      q(".viz-note").innerHTML = '<span class="viz-step-no">Line ' + s.line + "</span> " + s.note;
      q(".viz-frames").innerHTML = s.frames.length ? s.frames.slice().reverse().map(function (f, i) {
        return '<div class="viz-frame' + (i === 0 ? " top" : "") + '"><div class="viz-frame-name">' + esc(f.fn) + "()</div>" +
          (f.vars.length ? f.vars.map(function (v) { return varHTML(v, changed); }).join("") :
            '<div class="viz-empty">no variables yet</div>') + "</div>";
      }).join("") : '<div class="viz-empty">empty</div>';
      if (usesHeap) {
        q(".viz-blocks").innerHTML = s.heap.length ? s.heap.map(function (b) {
          return '<div class="viz-block' + (b.freed ? " freed" : "") + '" data-key="' + esc(b.key) + '">' +
            '<div class="viz-frame-name">' + esc(b.type) + (b.freed ? ' <span class="viz-freed">freed</span>' : "") + "</div>" +
            '<div class="viz-cells">' + b.cells.map(function (c) { return cellHTML(c, changed); }).join("") + "</div></div>";
        }).join("") : '<div class="viz-empty">nothing allocated</div>';
      }
      var out = q(".viz-out pre");
      out.textContent = s.out;
      out.classList.toggle("muted", !s.out);
      if (!s.out) out.textContent = "(nothing printed yet)";

      drawArrows();
      if (step === n - 1 && !finished) {
        finished = true;
        if (opts.onFinish) opts.onFinish(viz.id);
      }
    }

    function drawArrows() {
      var box = mem.getBoundingClientRect();
      if (!box.width) return;
      svg.setAttribute("width", mem.scrollWidth);
      svg.setAttribute("height", mem.scrollHeight);
      var targets = {};
      mem.querySelectorAll(".viz-var[data-key], .viz-block[data-key]").forEach(function (el) { targets[el.dataset.key] = el; });
      mem.querySelectorAll(".viz-cell[data-key]").forEach(function (el) { targets[el.dataset.key] = el; });
      var paths = "", lane = 0;
      mem.querySelectorAll(".viz-cell[data-to]").forEach(function (src) {
        var dst = targets[src.dataset.to];
        if (!dst) return;
        var a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
        var ox = box.left - mem.scrollLeft, oy = box.top - mem.scrollTop;
        var sx = a.right - ox, sy = a.top + a.height / 2 - oy, d;
        if (src.closest(".viz-col") !== dst.closest(".viz-col")) {
          // Target is to the right (the heap): a smooth curve into its left side.
          var tx = b.left - ox - 2, ty = b.top + Math.min(b.height / 2, 18) - oy;
          var mid = (sx + tx) / 2;
          d = "M" + sx + "," + sy + " C" + mid + "," + sy + " " + mid + "," + ty + " " + tx + "," + ty;
        } else {
          // Same column: leave to the right, run down/up a "lane" beside the frames, and come
          // back in, so the line never crosses other boxes.
          var col = src.closest(".viz-col").getBoundingClientRect();
          var frameRight = 0;
          src.closest(".viz-col").querySelectorAll(".viz-frame, .viz-block").forEach(function (f) {
            frameRight = Math.max(frameRight, f.getBoundingClientRect().right);
          });
          var bx = Math.min(frameRight, col.right) - ox + 14 + 10 * lane++;
          var pts;
          if (dst.classList.contains("viz-cell") && dst.parentNode.querySelector(".viz-idx")) {
            // An array element: arrive from above, onto its index label.
            var cx = b.left + b.width / 2 - ox, cy = b.top - oy - 16, topY = cy - 12;
            pts = [[sx, sy], [bx, sy], [bx, topY], [cx, topY], [cx, cy]];
          } else {
            // A single variable or a whole struct: arrive at its right side.
            var ex = b.right - ox + 3, ey = b.top + Math.min(b.height / 2, 15) - oy;
            pts = [[sx, sy], [bx, sy], [bx, ey], [ex, ey]];
          }
          d = roundedPath(pts, 8);
        }
        var bad = src.classList.contains("dangling");
        paths += '<path class="viz-arrow' + (bad ? " bad" : "") + '" d="' + d + '" marker-end="url(#vzh' + id + (bad ? "b" : "") + ')"/>';
      });
      svg.innerHTML =
        '<defs><marker id="vzh' + id + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">' +
        '<path d="M0,0 L10,5 L0,10 z" class="viz-head-ok"/></marker>' +
        '<marker id="vzh' + id + 'b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">' +
        '<path d="M0,0 L10,5 L0,10 z" class="viz-head-bad"/></marker></defs>' + paths;
    }

    function go(i) {
      step = Math.max(0, Math.min(n - 1, i));
      render();
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    function play() {
      if (timer) { stop(); render(); return; }
      if (step === n - 1) step = 0;
      timer = setInterval(function () {
        if (!host.isConnected || step >= n - 1) { stop(); render(); return; }
        go(step + 1);
      }, 1600);
      render();
    }

    host.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-act]");
      if (!btn) return;
      var act = btn.dataset.act;
      if (act === "play") { play(); return; }
      stop();
      if (act === "first") go(0);
      else if (act === "prev") go(step - 1);
      else if (act === "next") go(step + 1);
    });
    q(".viz-range").addEventListener("input", function (e) { stop(); go(Number(e.target.value)); });
    host.addEventListener("keydown", function (e) {
      if (e.target.tagName === "INPUT") return;
      if (e.key === "ArrowRight") { e.preventDefault(); stop(); go(step + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); stop(); go(step - 1); }
    });

    var ro = window.ResizeObserver ? new ResizeObserver(function () {
      if (!host.isConnected) { ro.disconnect(); return; }
      drawArrows();
    }) : null;
    if (ro) ro.observe(mem);

    host._vizDestroy = function () { stop(); if (ro) ro.disconnect(); host._vizDestroy = null; };
    render();
    return { go: go, destroy: host._vizDestroy };
  }

  window.MemViz = { mount: mount };
})();
