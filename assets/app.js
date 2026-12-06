/* C Practice: main application logic. */
(function () {
  "use strict";

  var EXERCISES = window.EXERCISES || [];
  var Runner = window.Runner;
  var KEY = "cpractice.";
  var PLAYGROUND_STARTER =
    '#include <stdio.h>\n\nint main(void) {\n    char name[64];\n    if (scanf("%63s", name) == 1)\n' +
    '        printf("Hello, %s!\\n", name);\n    else\n        printf("Hello, World!\\n");\n    return 0;\n}\n';

  /* ---------- storage ---------- */
  var store = {
    get: function (k, fallback) {
      try {
        var v = localStorage.getItem(KEY + k);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (k, v) {
      try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* storage full or disabled */ }
    },
    remove: function (k) { localStorage.removeItem(KEY + k); },
  };

  var solved = store.get("solved", {});

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function byId(id) {
    for (var i = 0; i < EXERCISES.length; i++) if (EXERCISES[i].id === id) return i;
    return -1;
  }
  function showWhitespace(s) {
    return s === "" ? '<span class="muted">(empty)</span>' : esc(s);
  }
  var toastTimer;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------- editor (CodeMirror, with a plain textarea fallback) ---------- */
  function createEditor(host, onRun, onTest) {
    if (window.CodeMirror) {
      var extraKeys = {
        "Ctrl-Enter": onRun, "Cmd-Enter": onRun,
        "Tab": function (cm) {
          if (cm.somethingSelected()) cm.indentSelection("add");
          else cm.replaceSelection("    ", "end");
        },
        "Shift-Tab": function (cm) { cm.indentSelection("subtract"); },
      };
      if (onTest) { extraKeys["Shift-Ctrl-Enter"] = onTest; extraKeys["Shift-Cmd-Enter"] = onTest; }
      var cm = window.CodeMirror(host, {
        mode: "text/x-csrc",
        lineNumbers: true,
        indentUnit: 4,
        tabSize: 4,
        matchBrackets: true,
        autoCloseBrackets: true,
        extraKeys: extraKeys,
      });
      var marked = [];
      return {
        get: function () { return cm.getValue(); },
        set: function (v) { cm.setValue(v); cm.clearHistory(); },
        onChange: function (fn) { cm.on("change", fn); },
        refresh: function () { cm.refresh(); },
        focus: function () { cm.focus(); },
        mark: function (diags) {
          marked.forEach(function (h) { cm.removeLineClass(h, "background"); });
          marked = [];
          diags.forEach(function (d) {
            var h = cm.addLineClass(d.line - 1, "background", "cm-diag-" + d.severity);
            if (h) marked.push(h);
          });
        },
      };
    }
    // Fallback: CodeMirror failed to load (offline / CDN blocked).
    var ta = document.createElement("textarea");
    ta.className = "fallback-editor";
    ta.spellcheck = false;
    host.appendChild(ta);
    ta.addEventListener("keydown", function (e) {
      if (e.key === "Tab") {
        e.preventDefault();
        var s = ta.selectionStart;
        ta.setRangeText("    ", s, ta.selectionEnd, "end");
        ta.dispatchEvent(new Event("input"));
      } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        (e.shiftKey && onTest ? onTest : onRun)();
      }
    });
    return {
      get: function () { return ta.value; },
      set: function (v) { ta.value = v; },
      onChange: function (fn) { ta.addEventListener("input", fn); },
      refresh: function () {},
      focus: function () { ta.focus(); },
      mark: function () {},
    };
  }

  /* ---------- sidebar ---------- */
  function topics() {
    var order = [];
    EXERCISES.forEach(function (e) { if (order.indexOf(e.topic) < 0) order.push(e.topic); });
    return order;
  }

  function renderSidebar(activeId) {
    var filter = $("search").value.trim().toLowerCase();
    var html = "";
    topics().forEach(function (topic) {
      var items = EXERCISES.filter(function (e) {
        return e.topic === topic && (!filter ||
          e.title.toLowerCase().indexOf(filter) >= 0 || topic.toLowerCase().indexOf(filter) >= 0 ||
          e.difficulty.indexOf(filter) === 0);
      });
      if (!items.length) return;
      html += '<div class="topic-group"><div class="topic-name">' + esc(topic) + "</div>";
      items.forEach(function (e) {
        var n = EXERCISES.indexOf(e) + 1;
        html += '<a class="ex-link' + (e.id === activeId ? " active" : "") + (solved[e.id] ? " done" : "") +
          '" href="#/ex/' + e.id + '">' +
          '<span class="check">' + (solved[e.id] ? "✓" : n) + "</span>" +
          '<span class="ex-title">' + esc(e.title) + "</span>" +
          '<span class="dot ' + e.difficulty + '" title="' + e.difficulty + '"></span></a>';
      });
      html += "</div>";
    });
    $("exercise-list").innerHTML = html || '<p class="muted pad">No exercises match.</p>';

    var count = EXERCISES.filter(function (e) { return solved[e.id]; }).length;
    $("progress-text").textContent = count + " / " + EXERCISES.length + " solved";
    $("progress-fill").style.width = (EXERCISES.length ? (100 * count / EXERCISES.length) : 0) + "%";
  }

  /* ---------- views ---------- */
  var current = null;           // current exercise object
  var exEditor = null;
  var pgEditor = null;
  var busy = false;

  function showView(name) {
    ["home", "exercise", "playground"].forEach(function (v) {
      $("view-" + v).hidden = v !== name;
    });
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      a.classList.toggle("active",
        (name === "playground" && a.dataset.nav === "playground") ||
        (name !== "playground" && a.dataset.nav === "exercises"));
    });
    document.body.classList.remove("sidebar-open");
    $("main").scrollTop = 0;
  }

  function firstUnsolved() {
    for (var i = 0; i < EXERCISES.length; i++) if (!solved[EXERCISES[i].id]) return EXERCISES[i];
    return EXERCISES[0];
  }

  function renderHome() {
    showView("home");
    renderSidebar(null);
    var next = firstUnsolved();
    $("start-btn").href = next ? "#/ex/" + next.id : "#/";
    $("start-btn").textContent = EXERCISES.some(function (e) { return solved[e.id]; }) ? "Continue practicing" : "Start practicing";

    $("topic-grid").innerHTML = topics().map(function (topic) {
      var items = EXERCISES.filter(function (e) { return e.topic === topic; });
      var done = items.filter(function (e) { return solved[e.id]; }).length;
      var target = items.filter(function (e) { return !solved[e.id]; })[0] || items[0];
      return '<a class="topic-card" href="#/ex/' + target.id + '">' +
        "<h3>" + esc(topic) + "</h3>" +
        "<p>" + items.map(function (e) { return esc(e.title); }).join(" · ") + "</p>" +
        '<div class="topic-meta"><span>' + done + " / " + items.length + " solved</span>" +
        '<div class="mini-bar"><div style="width:' + (100 * done / items.length) + '%"></div></div></div></a>';
    }).join("");
  }

  function codeKey(ex) { return "code." + ex.id; }

  function renderExercise(id) {
    var idx = byId(id);
    if (idx < 0) { location.hash = "#/"; return; }
    var ex = EXERCISES[idx];
    current = ex;
    showView("exercise");
    renderSidebar(ex.id);

    $("ex-topic").textContent = ex.topic;
    $("ex-diff").textContent = ex.difficulty;
    $("ex-diff").className = "badge diff " + ex.difficulty;
    $("ex-title").textContent = (idx + 1) + ". " + ex.title;
    $("ex-description").innerHTML = ex.description;
    $("ex-solved").hidden = !solved[ex.id];
    $("ex-hint").innerHTML = ex.hint || "No hint for this one. You've got this!";
    $("hint-box").hidden = !ex.hint;
    $("hint-box").open = false;
    $("solution-box").open = false;
    $("ex-solution").textContent = ex.solution;
    $("prev-ex").disabled = idx === 0;
    $("next-ex").disabled = idx === EXERCISES.length - 1;
    document.title = ex.title + " · C Practice";

    if (!exEditor) {
      exEditor = createEditor($("editor-host"), runCustom, runTests);
      exEditor.onChange(function () {
        if (current) store.set(codeKey(current), exEditor.get());
      });
    }
    var saved = store.get(codeKey(ex), null);
    exEditor.set(saved !== null ? saved : ex.starter);
    exEditor.mark([]);
    exEditor.refresh();

    $("custom-stdin").value = ex.tests[0] ? ex.tests[0].stdin : "";
    $("tests-panel").innerHTML = '<p class="muted">Press <kbd>Submit</kbd> to check your code against ' +
      ex.tests.length + " test" + (ex.tests.length === 1 ? "" : "s") + ".</p>";
    $("output-panel").innerHTML = '<p class="muted">Press <kbd>Run</kbd> to compile and run your program with the custom input.</p>';
    selectTab("tests");
  }

  function renderPlayground() {
    showView("playground");
    renderSidebar(null);
    document.title = "Playground · C Practice";
    if (!pgEditor) {
      pgEditor = createEditor($("pg-editor-host"), runPlayground, null);
      pgEditor.set(store.get("playground.code", PLAYGROUND_STARTER));
      pgEditor.onChange(function () { store.set("playground.code", pgEditor.get()); });
      $("pg-stdin").value = store.get("playground.stdin", "Ada");
      $("pg-stdin").addEventListener("input", function () { store.set("playground.stdin", $("pg-stdin").value); });
    }
    pgEditor.refresh();
  }

  /* ---------- console tabs ---------- */
  function selectTab(name) {
    document.querySelectorAll("#view-exercise .tab").forEach(function (t) {
      t.classList.toggle("active", t.dataset.tab === name);
    });
    document.querySelectorAll("#view-exercise .tab-panel").forEach(function (p) {
      p.hidden = p.dataset.panel !== name;
    });
  }

  /* ---------- running code ---------- */
  function setBusy(on, label) {
    busy = on;
    ["run-btn", "test-btn", "pg-run"].forEach(function (id) { $(id).disabled = on; });
    if (label) $(label).classList.toggle("loading", on);
  }

  function spinner(text) {
    return '<div class="running"><span class="spin"></span>' + esc(text) + "</div>";
  }

  function compilerBlock(result) {
    if (!result.compilerOutput) return "";
    var isErr = !result.compiled;
    return '<div class="block ' + (isErr ? "err" : "warn") + '"><div class="block-title">' +
      (isErr ? "Compilation failed" : "Compiler warnings") + "</div><pre>" + esc(result.compilerOutput) + "</pre></div>";
  }

  function runOutputHTML(r) {
    var html = compilerBlock(r);
    if (!r.compiled) return html;
    html += '<div class="block"><div class="block-title">stdout</div><pre>' + showWhitespace(r.stdout) + "</pre></div>";
    if (r.stderr) html += '<div class="block warn"><div class="block-title">stderr</div><pre>' + esc(r.stderr) + "</pre></div>";
    var status = r.timedOut ? "Time limit exceeded" :
      r.signal ? "Terminated: " + r.signal :
      "Exit code " + (r.exitCode === null || r.exitCode === undefined ? "?" : r.exitCode);
    var bad = r.timedOut || r.signal || r.exitCode;
    html += '<div class="status-line ' + (bad ? "bad" : "") + '">' + esc(status) +
      ' <span class="muted">· via ' + esc(r.backend) + "</span></div>";
    return html;
  }

  function errorHTML(err) {
    return '<div class="block err"><div class="block-title">Could not run your code</div><pre>' + esc(err.message) + "</pre></div>";
  }

  function runCustom() {
    if (busy || !current) return;
    selectTab("output");
    setBusy(true, "run-btn");
    $("output-panel").innerHTML = spinner("Compiling and running…");
    Runner.run(exEditor.get(), $("custom-stdin").value).then(function (r) {
      exEditor.mark(Runner.diagnostics(r.compilerOutput));
      $("output-panel").innerHTML = runOutputHTML(r);
    }, function (err) {
      $("output-panel").innerHTML = errorHTML(err);
    }).finally(function () { setBusy(false, "run-btn"); });
  }

  function runTests() {
    if (busy || !current) return;
    var ex = current;
    var code = exEditor.get();
    selectTab("tests");
    setBusy(true, "test-btn");
    var panel = $("tests-panel");
    panel.innerHTML = spinner("Running " + ex.tests.length + " test" + (ex.tests.length === 1 ? "" : "s") + "…");

    // Run the first test alone: if the code doesn't compile there's no point running the rest.
    Runner.run(code, ex.tests[0].stdin).then(function (first) {
      exEditor.mark(Runner.diagnostics(first.compilerOutput));
      if (!first.compiled) {
        panel.innerHTML = compilerBlock(first);
        return;
      }
      return Promise.all(ex.tests.slice(1).map(function (t) { return Runner.run(code, t.stdin); }))
        .then(function (rest) {
          if (current !== ex) return;   // user navigated away meanwhile
          showTestResults(ex, [first].concat(rest));
        });
    }).catch(function (err) {
      panel.innerHTML = errorHTML(err);
    }).finally(function () { setBusy(false, "test-btn"); });
  }

  function showTestResults(ex, results) {
    var passedCount = 0;
    var rows = results.map(function (r, i) {
      var t = ex.tests[i];
      var ok = !r.timedOut && !r.signal && Runner.normalize(r.stdout) === Runner.normalize(t.expected);
      if (ok) passedCount++;
      var why = r.timedOut ? "time limit exceeded" : r.signal ? r.signal : ok ? "" : "wrong output";
      return '<details class="test ' + (ok ? "pass" : "fail") + '"' + (!ok && passedCount === i ? " open" : "") + ">" +
        "<summary><span class=\"test-icon\">" + (ok ? "✓" : "✗") + "</span> Test " + (i + 1) +
        (why ? ' <span class="muted">· ' + esc(why) + "</span>" : "") + "</summary>" +
        '<div class="test-grid">' +
        "<div><div class=\"block-title\">Input</div><pre>" + showWhitespace(t.stdin) + "</pre></div>" +
        "<div><div class=\"block-title\">Expected</div><pre>" + showWhitespace(t.expected) + "</pre></div>" +
        "<div><div class=\"block-title\">Your output</div><pre>" + showWhitespace(r.stdout) + "</pre></div>" +
        "</div>" + (r.stderr ? '<div class="block warn"><div class="block-title">stderr</div><pre>' + esc(r.stderr) + "</pre></div>" : "") +
        "</details>";
    }).join("");

    var all = passedCount === results.length;
    var summary = '<div class="summary ' + (all ? "pass" : "fail") + '">' +
      (all ? "🎉 All " + results.length + " tests passed!" : passedCount + " / " + results.length + " tests passed") +
      (all && byId(ex.id) < EXERCISES.length - 1 ? ' <a class="btn small primary" href="#/ex/' + EXERCISES[byId(ex.id) + 1].id + '">Next exercise →</a>' : "") +
      "</div>";

    $("tests-panel").innerHTML = summary + compilerBlock(results[0]) + rows;

    if (all && !solved[ex.id]) {
      solved[ex.id] = true;
      store.set("solved", solved);
      $("ex-solved").hidden = false;
      renderSidebar(ex.id);
      toast("Solved: " + ex.title);
    }
  }

  function runPlayground() {
    if (busy) return;
    setBusy(true, "pg-run");
    $("pg-output").innerHTML = spinner("Compiling and running…");
    Runner.run(pgEditor.get(), $("pg-stdin").value).then(function (r) {
      pgEditor.mark(Runner.diagnostics(r.compilerOutput));
      $("pg-output").innerHTML = runOutputHTML(r);
    }, function (err) {
      $("pg-output").innerHTML = errorHTML(err);
    }).finally(function () { setBusy(false, "pg-run"); });
  }

  /* ---------- routing ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, "");
    if (h.indexOf("ex/") === 0) renderExercise(decodeURIComponent(h.slice(3)));
    else if (h === "playground") renderPlayground();
    else { current = null; document.title = "C Practice: small exercises for learning C"; renderHome(); }
  }

  /* ---------- wiring ---------- */
  function init() {
    $("run-btn").addEventListener("click", runCustom);
    $("test-btn").addEventListener("click", runTests);
    $("pg-run").addEventListener("click", runPlayground);

    $("reset-code").addEventListener("click", function () {
      if (!current) return;
      if (confirm("Replace your code with the starter code?")) {
        exEditor.set(current.starter);
        exEditor.mark([]);
      }
    });
    $("pg-reset").addEventListener("click", function () {
      if (confirm("Replace the playground code with the default example?")) pgEditor.set(PLAYGROUND_STARTER);
    });
    $("load-solution").addEventListener("click", function () {
      if (current && confirm("Replace your code with the reference solution?")) {
        exEditor.set(current.solution);
        exEditor.mark([]);
      }
    });
    $("prev-ex").addEventListener("click", function () {
      var i = byId(current.id);
      if (i > 0) location.hash = "#/ex/" + EXERCISES[i - 1].id;
    });
    $("next-ex").addEventListener("click", function () {
      var i = byId(current.id);
      if (i < EXERCISES.length - 1) location.hash = "#/ex/" + EXERCISES[i + 1].id;
    });

    document.querySelectorAll("#view-exercise .tab").forEach(function (t) {
      t.addEventListener("click", function () { selectTab(t.dataset.tab); });
    });

    $("search").addEventListener("input", function () { renderSidebar(current && current.id); });

    $("reset-progress").addEventListener("click", function () {
      if (!confirm("Delete all your saved code and solved marks? This cannot be undone.")) return;
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf(KEY) === 0 && k !== KEY + "theme" && k !== KEY + "backend") localStorage.removeItem(k);
      });
      solved = {};
      if (pgEditor) pgEditor.set(PLAYGROUND_STARTER);
      route();
      toast("Progress reset");
    });

    var backendSel = $("backend");
    backendSel.value = Runner.getBackend();
    backendSel.addEventListener("change", function () {
      Runner.setBackend(backendSel.value);
      toast("Using " + Runner.backends[backendSel.value].name);
    });

    $("theme-toggle").addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem(KEY + "theme", next);
    });

    $("sidebar-toggle").addEventListener("click", function () {
      document.body.classList.toggle("sidebar-open");
    });

    // Ctrl+Enter in the custom-input / stdin boxes runs too.
    $("custom-stdin").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runCustom(); }
    });
    $("pg-stdin").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); runPlayground(); }
    });

    window.addEventListener("hashchange", route);
    route();
  }

  init();
})();
