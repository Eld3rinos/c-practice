/* C Practice: main application logic. */
(function () {
  "use strict";

  var EXERCISES = window.EXERCISES || [];
  var LESSONS = window.LESSONS || [];
  var VISUALS = window.VISUALS || [];
  var Runner = window.Runner;
  var Game = window.Game;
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
  function lessonFor(topic) {
    for (var i = 0; i < LESSONS.length; i++) if (LESSONS[i].topic === topic) return LESSONS[i];
    return null;
  }
  function kindOf(e) { return e.kind || "code"; }
  var KIND_LABEL = { bug: "🐞 Find the bug", predict: "🔮 Predict the output" };
  var KIND_ICON = { bug: "🐞", predict: "🔮" };
  function visualById(id) {
    for (var i = 0; i < VISUALS.length; i++) if (VISUALS[i].id === id) return VISUALS[i];
    return null;
  }
  /* Mount every <div class="memviz" data-viz="..."> inside root. */
  function mountVisuals(root) {
    if (!window.MemViz) return;
    root.querySelectorAll(".memviz[data-viz]").forEach(function (el) {
      var v = visualById(el.dataset.viz);
      if (v) window.MemViz.mount(el, v, { onFinish: finishVisual });
    });
  }
  function finishVisual(id) {
    var events = Game.recordVisual(id);
    if (events.achievements.length) celebrate(events);
  }
  function lessonIndex(id) {
    for (var i = 0; i < LESSONS.length; i++) if (LESSONS[i].id === id) return i;
    return -1;
  }
  /* Syntax-highlight a static <pre> with CodeMirror's runMode, if available. */
  function highlight(pre, code) {
    if (window.CodeMirror && window.CodeMirror.runMode) {
      pre.textContent = "";
      window.CodeMirror.runMode(code, "text/x-csrc", pre);
    } else {
      pre.textContent = code;
    }
  }
  function openInPlayground(code, stdin) {
    var existing = pgEditor ? pgEditor.get() : store.get("playground.code", PLAYGROUND_STARTER);
    if (existing.trim() && existing !== PLAYGROUND_STARTER && existing !== code &&
        !confirm("Replace the code currently in the Playground with this example?")) return;
    store.set("playground.code", code);
    store.set("playground.stdin", stdin || "");
    if (pgEditor) { pgEditor.set(code); $("pg-stdin").value = stdin || ""; }
    location.hash = "#/playground";
  }
  function showWhitespace(s) {
    return s === "" ? '<span class="muted">(empty)</span>' : esc(s);
  }
  /* toast(msg) or toast({ icon, title, text, kind, duration }) */
  function toast(opts) {
    if (typeof opts === "string") opts = { title: opts };
    var el = document.createElement("div");
    el.className = "toast " + (opts.kind || "");
    el.innerHTML = (opts.icon ? '<span class="toast-icon">' + esc(opts.icon) + "</span>" : "") +
      '<div><div class="toast-title">' + esc(opts.title) + "</div>" +
      (opts.text ? '<div class="toast-text">' + esc(opts.text) + "</div>" : "") + "</div>";
    $("toasts").appendChild(el);
    setTimeout(function () {
      el.classList.add("leaving");
      setTimeout(function () { el.remove(); }, 300);
    }, opts.duration || 3200);
  }

  /* A short burst of confetti (skipped if the user prefers reduced motion). */
  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var canvas = $("confetti");
    var ctx = canvas.getContext("2d");
    var dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    var colors = ["#3949ab", "#43a047", "#f9a825", "#e53935", "#8e24aa", "#00acc1"];
    var parts = [];
    for (var i = 0; i < 140; i++) {
      parts.push({
        x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight / 3,
        vx: (Math.random() - .5) * 14, vy: Math.random() * -12 - 4,
        r: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 4,
        c: colors[i % colors.length],
      });
    }
    var start = performance.now();
    canvas.style.display = "block";
    (function frame(now) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      parts.forEach(function (p) {
        p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (now - start < 2600) requestAnimationFrame(frame);
      else { ctx.clearRect(0, 0, innerWidth, innerHeight); canvas.style.display = "none"; }
    })(start);
  }

  /* ---------- game UI ---------- */
  function renderChip() {
    var L = Game.level(), st = Game.streak();
    $("chip-level").textContent = "Lv " + L.level;
    $("chip-fill").style.width = (100 * L.progress) + "%";
    $("chip-xp").textContent = L.xp + " XP";
    $("chip-streak").textContent = "🔥 " + st.current;
    $("chip-streak").classList.toggle("cold", !st.activeToday);
    $("player-chip").title = "Level " + L.level + " · " + L.title + " · " + L.current + " / " + L.needed + " XP to next level";
  }

  /* Show toasts / confetti for whatever a Game call reported. */
  function celebrate(events) {
    if (!events) return;
    events.achievements.forEach(function (a, i) {
      setTimeout(function () {
        toast({ icon: a.icon, title: "Achievement unlocked: " + a.name, text: a.desc + " (+" + a.xp + " XP)", kind: "gold", duration: 4500 });
      }, 400 + i * 700);
    });
    if (events.levelUp) {
      confetti();
      toast({ icon: "⬆️", title: "Level up! You're level " + events.levelUp.to, text: events.levelUp.title, kind: "level", duration: 5000 });
    }
    if (events.streakBumped && Game.streak().current > 1) {
      toast({ icon: "🔥", title: Game.streak().current + "-day streak!", text: "Come back tomorrow to keep it going." });
    }
    renderChip();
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
        setReadOnly: function (on) { cm.setOption("readOnly", on); },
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
      setReadOnly: function (on) { ta.readOnly = on; },
      mark: function () {},
    };
  }

  /* ---------- sidebar ---------- */
  function topics() {
    var order = [];
    EXERCISES.forEach(function (e) { if (order.indexOf(e.topic) < 0) order.push(e.topic); });
    return order;
  }

  var kindFilter = "all";

  function renderSidebar(activeId) {
    var filter = $("search").value.trim().toLowerCase();
    var html = "";
    topics().forEach(function (topic) {
      var items = EXERCISES.filter(function (e) {
        return e.topic === topic && (kindFilter === "all" || kindOf(e) === kindFilter) && (!filter ||
          e.title.toLowerCase().indexOf(filter) >= 0 || topic.toLowerCase().indexOf(filter) >= 0 ||
          e.difficulty.indexOf(filter) === 0);
      });
      if (!items.length) return;
      var lesson = lessonFor(topic);
      var lessonLink = lesson
        ? '<a class="topic-lesson' + (Game.lessonState(lesson.id).read ? " read" : "") + (activeId === "lesson:" + lesson.id ? " active" : "") +
          '" href="#/learn/' + lesson.id + '" title="Read the ' + esc(topic) + ' lesson">' +
          (Game.lessonState(lesson.id).read ? "✓ Lesson" : "📖 Lesson") + "</a>"
        : "";
      html += '<div class="topic-group"><div class="topic-name"><span>' + esc(topic) + "</span>" + lessonLink + "</div>";
      items.forEach(function (e) {
        var n = EXERCISES.indexOf(e) + 1;
        var gs = Game.exerciseState(e.id);
        var xpTag = solved[e.id] && gs ? gs.xp + " XP" : "+" + Game.BASE_XP[e.difficulty];
        html += '<a class="ex-link' + (e.id === activeId ? " active" : "") + (solved[e.id] ? " done" : "") +
          '" href="#/ex/' + e.id + '">' +
          '<span class="check">' + (solved[e.id] ? "✓" : n) + "</span>" +
          '<span class="ex-title">' + (KIND_ICON[kindOf(e)] ? '<span class="kind-icon" title="' + KIND_LABEL[kindOf(e)] + '">' + KIND_ICON[kindOf(e)] + "</span>" : "") + esc(e.title) + "</span>" +
          '<span class="xp-tag ' + e.difficulty + '" title="' + e.difficulty + (solved[e.id] ? ", XP earned" : ", base XP") + '">' + xpTag + "</span></a>";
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
    ["home", "exercise", "playground", "profile", "lesson", "visualize"].forEach(function (v) {
      $("view-" + v).hidden = v !== name;
    });
    var navName = name === "playground" || name === "profile" || name === "visualize" ? name : "exercises";
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      a.classList.toggle("active", a.dataset.nav === navName);
    });
    document.body.classList.remove("sidebar-open");
    $("main").scrollTop = 0;
  }

  function firstUnsolved() {
    for (var i = 0; i < EXERCISES.length; i++) if (!solved[EXERCISES[i].id]) return EXERCISES[i];
    return EXERCISES[0];
  }

  /* The next thing to do: the first unread lesson or unsolved exercise, in course order. */
  function nextStep() {
    var ts = topics();
    for (var i = 0; i < ts.length; i++) {
      var lesson = lessonFor(ts[i]);
      if (lesson && !Game.lessonState(lesson.id).read) return { href: "#/learn/" + lesson.id, label: "Read: " + lesson.title };
      var ex = EXERCISES.filter(function (e) { return e.topic === ts[i] && !solved[e.id]; })[0];
      if (ex) return { href: "#/ex/" + ex.id, label: "Practice: " + ex.title };
    }
    return null;
  }

  function renderHome() {
    showView("home");
    renderSidebar(null);
    var next = nextStep();
    var started = EXERCISES.some(function (e) { return solved[e.id]; }) ||
      LESSONS.some(function (l) { return Game.lessonState(l.id).read; });
    $("start-btn").href = next ? next.href : "#/profile";
    $("start-btn").textContent = !next ? "🎉 Course complete: see your profile" : started ? "Continue → " + next.label : "Start learning";

    $("topic-grid").innerHTML = topics().map(function (topic, i) {
      var items = EXERCISES.filter(function (e) { return e.topic === topic; });
      var done = items.filter(function (e) { return solved[e.id]; }).length;
      var target = items.filter(function (e) { return !solved[e.id]; })[0] || items[0];
      var lesson = lessonFor(topic);
      var read = lesson && Game.lessonState(lesson.id).read;
      var complete = done === items.length && (!lesson || read);
      return '<li class="path-step' + (complete ? " complete" : "") + '">' +
        '<div class="path-marker">' + (complete ? "✓" : i + 1) + "</div>" +
        '<div class="path-card">' +
          '<div class="path-head"><h3>' + esc(topic) + "</h3>" +
          (lesson ? '<span class="muted">' + esc(lesson.title) + "</span>" : "") + "</div>" +
          (lesson ? "<p>" + esc(lesson.summary) + "</p>" : "") +
          '<div class="path-progress">' +
            (lesson ? '<span class="pill' + (read ? " done" : "") + '">' + (read ? "✓ Lesson read" : "📖 " + lesson.minutes + " min read") + "</span>" : "") +
            '<span class="pill' + (done === items.length ? " done" : "") + '">🏋️ ' + done + " / " + items.length + " exercises</span>" +
            '<div class="mini-bar"><div style="width:' + (100 * done / items.length) + '%"></div></div>' +
          "</div>" +
          '<div class="path-actions">' +
            (lesson ? '<a class="btn small' + (read ? " ghost" : " primary") + '" href="#/learn/' + lesson.id + '">' + (read ? "Review lesson" : "Read lesson") + "</a>" : "") +
            '<a class="btn small' + (read || !lesson ? " primary" : " ghost") + '" href="#/ex/' + target.id + '">' + (done === items.length ? "Review exercises" : "Practice →") + "</a>" +
          "</div>" +
        "</div></li>";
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
    var exLesson = lessonFor(ex.topic);
    if (exLesson) { $("ex-topic").href = "#/learn/" + exLesson.id; $("ex-topic").textContent = "📖 " + ex.topic; }
    else $("ex-topic").removeAttribute("href");
    $("ex-diff").textContent = ex.difficulty;
    $("ex-diff").className = "badge diff " + ex.difficulty;
    var kind = kindOf(ex), predict = kind === "predict";
    $("ex-kind").hidden = kind === "code";
    $("ex-kind").textContent = KIND_LABEL[kind] || "";
    $("ex-kind").className = "badge kind " + kind;
    $("view-exercise").classList.toggle("predict-mode", predict);
    $("ex-file").textContent = predict ? "program.c · read only" : "main.c";
    $("solution-label").textContent = predict ? "🔑 Show the answer" : "🔑 Show solution";
    $("load-solution").hidden = predict;
    $("reset-code").title = kind === "bug" ? "Restore the original buggy program" : "Restore the starter code";
    $("ex-explain").hidden = !ex.explain;
    $("ex-explain").innerHTML = ex.explain ? '<div class="explain-title">' + (kind === "bug" ? "🐞 What was wrong" : "💡 Why") + "</div>" + ex.explain : "";
    $("ex-title").textContent = (idx + 1) + ". " + ex.title;
    $("ex-description").innerHTML = ex.description;
    $("ex-solved").hidden = !solved[ex.id];
    $("ex-hint").innerHTML = ex.hint || "No hint for this one. You've got this!";
    $("hint-box").hidden = !ex.hint;
    $("hint-box").open = false;
    $("solution-box").open = false;
    if (predict) {
      $("ex-solution").classList.add("output");
      $("ex-solution").textContent = ex.expected;
    } else {
      $("ex-solution").classList.remove("output");
      highlight($("ex-solution"), ex.solution);
    }
    Game.openExercise(ex.id);
    renderReward(ex);
    $("prev-ex").disabled = idx === 0;
    $("next-ex").disabled = idx === EXERCISES.length - 1;
    document.title = ex.title + " · C Practice";

    if (!exEditor) {
      exEditor = createEditor($("editor-host"), runCustom, runTests);
      exEditor.onChange(function () {
        if (current && kindOf(current) !== "predict") store.set(codeKey(current), exEditor.get());
      });
    }
    exEditor.setReadOnly(predict);
    if (predict) {
      exEditor.set(ex.code.replace(/\n$/, ""));
    } else {
      var saved = store.get(codeKey(ex), null);
      exEditor.set(saved !== null ? saved : ex.starter);
    }
    exEditor.mark([]);
    exEditor.refresh();

    if (predict) {
      $("predict-input").value = store.get("predict." + ex.id, "");
      $("predict-stdin").innerHTML = ex.stdin ? "Input given to the program: <code>" + esc(ex.stdin.replace(/\n/g, " ⏎ ")) + "</code>" : "";
      $("predict-feedback").innerHTML = solved[ex.id] ? predictSolvedHTML(ex) : "";
      return;
    }

    $("custom-stdin").value = ex.tests[0] ? ex.tests[0].stdin : "";
    $("tests-panel").innerHTML = '<p class="muted">Press <kbd>Submit</kbd> to check your code against ' +
      ex.tests.length + " test" + (ex.tests.length === 1 ? "" : "s") + ".</p>";
    $("output-panel").innerHTML = '<p class="muted">Press <kbd>Run</kbd> to compile and run your program with the custom input.</p>';
    selectTab("tests");
  }

  /* The "Reward" line under the exercise title, plus what hint/solution cost. */
  function renderReward(ex) {
    var r = Game.reward(ex);
    var parts;
    if (r.solved) {
      parts = '<span class="reward-earned">✓ Earned ' + r.earned + " XP</span>";
    } else if (r.solutionSeen) {
      parts = '<span class="reward-xp">' + r.reduced + ' XP</span> <span class="muted">(solution revealed)</span>';
    } else {
      parts = '<span class="reward-xp">' + r.base + " XP</span>" +
        '<span class="bonus' + (r.attempted ? " lost" : "") + '" title="Pass every test on your first submit">⚡ +' + r.firstTry + " first try</span>" +
        '<span class="bonus' + (r.hintUsed ? " lost" : "") + '" title="Solve without opening the hint">🦾 +' + r.noHint + " no hint</span>";
    }
    $("ex-reward").innerHTML = '<span class="muted">Reward</span> ' + parts;
    $("hint-cost").textContent = !r.solved && !r.solutionSeen && !r.hintUsed ? "(costs the no-hint bonus)" : "";
    $("solution-cost").textContent = !r.solved && !r.solutionSeen ? "(keeps only " + r.reduced + " XP)" : "";
  }

  function renderProfile() {
    showView("profile");
    renderSidebar(null);
    document.title = "Profile · C Practice";
    var L = Game.level(), st = Game.stats(), streak = Game.streak();
    $("pf-level").textContent = L.level;
    $("pf-ring").style.setProperty("--p", (L.progress * 360) + "deg");
    $("pf-title").textContent = L.title;
    $("pf-bar").style.width = (100 * L.progress) + "%";
    $("pf-next").textContent = L.xp + " XP total · " + (L.needed - L.current) + " XP to level " + (L.level + 1);

    var stats = [
      ["✅", st.solved + " / " + st.total, "Exercises solved"],
      ["📖", st.lessonsRead + " / " + st.lessonsTotal, "Lessons read"],
      ["🔬", st.visualsDone + " / " + st.visualsTotal, "Visualizations finished"],
      ["⭐", L.xp, "Total XP"],
      ["🔥", streak.current, "Current streak (days)"],
      ["🏆", streak.best, "Best streak (days)"],
      ["⚡", st.firstTry, "Solved on first try"],
      ["🦾", st.noHelp, "Solved without help"],
      ["📨", st.submits, "Submits"],
      ["🧪", st.playgroundRuns, "Playground runs"],
    ];
    $("pf-stats").innerHTML = stats.map(function (s) {
      return '<div class="stat"><div class="stat-icon">' + s[0] + '</div><div class="stat-value">' + esc(s[1]) +
        '</div><div class="stat-label">' + esc(s[2]) + "</div></div>";
    }).join("");

    var list = Game.achievements();
    $("pf-ach-count").textContent = st.achievements + " / " + st.achievementsTotal;
    list.sort(function (a, b) { return (b.unlocked - a.unlocked) || ((a.at || 0) - (b.at || 0)); });
    $("pf-achievements").innerHTML = list.map(function (a) {
      var prog = "";
      if (!a.unlocked && a.progress) {
        var done = Math.min(a.progress[0], a.progress[1]);
        prog = '<div class="ach-progress"><div style="width:' + (100 * done / a.progress[1]) + '%"></div></div>' +
          '<div class="ach-count">' + done + " / " + a.progress[1] + "</div>";
      }
      return '<div class="ach' + (a.unlocked ? " unlocked" : "") + '" title="' +
        (a.unlocked ? "Unlocked " + new Date(a.at).toLocaleDateString() : "Locked") + '">' +
        '<div class="ach-icon">' + a.icon + "</div>" +
        '<div class="ach-body"><div class="ach-name">' + esc(a.name) + '<span class="ach-xp">+' + a.xp + " XP</span></div>" +
        '<div class="ach-desc">' + esc(a.desc) + "</div>" + prog + "</div></div>";
    }).join("");
  }

  /* ---------- lessons ---------- */
  var currentLesson = null;
  var quizUI = {};               // question index -> chosen option (what's shown on screen)

  function renderLesson(id) {
    var idx = lessonIndex(id);
    if (idx < 0) { location.hash = "#/"; return; }
    var lesson = LESSONS[idx];
    currentLesson = lesson;
    showView("lesson");
    renderSidebar("lesson:" + lesson.id);
    document.title = lesson.title + " · C Practice";

    $("ls-crumb").textContent = lesson.topic;
    $("ls-step").textContent = "Lesson " + (idx + 1) + " of " + LESSONS.length;
    $("ls-time").textContent = "⏱ " + lesson.minutes + " min read";
    $("ls-title").textContent = lesson.title;
    $("ls-summary").textContent = lesson.summary;

    var body = $("ls-body");
    body.innerHTML = lesson.html;

    // Table of contents from the section headings.
    var heads = body.querySelectorAll("h2");
    $("ls-toc").innerHTML = heads.length ? '<div class="toc-title">In this lesson</div><ol>' +
      Array.prototype.map.call(heads, function (h, i) {
        return '<li><a href="#" data-sec="' + i + '">' + esc(h.textContent) + "</a></li>";
      }).join("") + "</ol>" : "";
    $("ls-toc").onclick = function (e) {
      var a = e.target.closest("a[data-sec]");
      if (!a) return;
      e.preventDefault();
      heads[Number(a.dataset.sec)].scrollIntoView({ behavior: "smooth", block: "start" });
    };

    // Highlight code; turn runnable examples into mini editors.
    body.querySelectorAll("pre.code").forEach(function (pre) {
      var code = pre.textContent;
      if (!pre.classList.contains("run")) { highlight(pre, code); return; }
      var stdin = pre.dataset.stdin || "";
      var box = document.createElement("div");
      box.className = "example";
      pre.parentNode.insertBefore(box, pre);
      var bar = document.createElement("div");
      bar.className = "example-bar";
      bar.innerHTML = '<span class="example-label">Example' +
        (stdin ? ' · input: <code>' + esc(stdin.replace(/\n/g, " ⏎ ")) + "</code>" : "") + "</span>" +
        '<span class="example-actions"><button class="btn ghost small" data-act="pg">Open in Playground</button>' +
        '<button class="btn small" data-act="run">▶ Run</button></span>';
      box.appendChild(bar);
      box.appendChild(pre);
      highlight(pre, code);
      var out = document.createElement("div");
      out.className = "example-out";
      out.hidden = true;
      box.appendChild(out);
      bar.addEventListener("click", function (e) {
        var btn = e.target.closest("button[data-act]");
        if (!btn) return;
        if (btn.dataset.act === "pg") { openInPlayground(code + "\n", stdin); return; }
        btn.disabled = true;
        out.hidden = false;
        out.innerHTML = spinner("Compiling and running…");
        Runner.run(code, stdin).then(function (r) {
          out.innerHTML = runOutputHTML(r);
        }, function (err) {
          out.innerHTML = errorHTML(err);
        }).finally(function () { btn.disabled = false; });
      });
    });

    mountVisuals(body);
    renderQuiz(lesson, false);
    renderLessonFooter(lesson);

    var prev = LESSONS[idx - 1], next = LESSONS[idx + 1];
    $("ls-prev").style.visibility = prev ? "" : "hidden";
    $("ls-next").style.visibility = next ? "" : "hidden";
    if (prev) { $("ls-prev").href = "#/learn/" + prev.id; $("ls-prev").textContent = "← " + prev.topic; }
    if (next) { $("ls-next").href = "#/learn/" + next.id; $("ls-next").textContent = next.topic + " →"; }
  }

  function renderLessonFooter(lesson) {
    var read = Game.lessonState(lesson.id).read;
    $("ls-read").hidden = !read;
    var mark = $("ls-mark");
    mark.disabled = read;
    mark.className = "btn " + (read ? "ghost" : "primary");
    mark.textContent = read ? "✓ Lesson read" : "✓ Mark lesson as read (+" + Game.LESSON_XP + " XP)";

    var items = EXERCISES.filter(function (e) { return e.topic === lesson.topic; });
    $("ls-exercises").innerHTML = items.map(function (e) {
      var gs = Game.exerciseState(e.id);
      return '<a class="practice-item' + (solved[e.id] ? " done" : "") + '" href="#/ex/' + e.id + '">' +
        '<span class="check">' + (solved[e.id] ? "✓" : EXERCISES.indexOf(e) + 1) + "</span>" +
        '<span class="ex-title">' + esc(e.title) + "</span>" +
        '<span class="badge diff ' + e.difficulty + '">' + e.difficulty + "</span>" +
        '<span class="xp-tag ' + e.difficulty + '">' + (solved[e.id] && gs ? gs.xp + " XP" : "+" + Game.BASE_XP[e.difficulty]) + "</span></a>";
    }).join("");
  }

  function renderQuiz(lesson, retry) {
    var wrap = $("ls-quiz-wrap");
    wrap.hidden = !lesson.quiz.length;
    if (!lesson.quiz.length) return;
    var saved = Game.lessonState(lesson.id).quiz;
    quizUI = {};
    if (!retry) for (var k in saved) quizUI[k] = saved[k];

    $("ls-quiz").innerHTML = lesson.quiz.map(function (q, i) {
      return '<div class="q" data-q="' + i + '">' +
        '<div class="q-text"><span class="q-num">' + (i + 1) + ".</span><div>" + q.q + "</div></div>" +
        '<div class="q-opts">' + q.options.map(function (o, j) {
          return '<button class="q-opt" data-opt="' + j + '">' + o + "</button>";
        }).join("") + "</div>" +
        '<div class="q-explain" hidden></div></div>';
    }).join("");
    lesson.quiz.forEach(function (q, i) { if (i in quizUI) showAnswer(lesson, i); });
    updateQuizScore(lesson);
  }

  function showAnswer(lesson, i) {
    var q = lesson.quiz[i], chosen = quizUI[i];
    var box = $("ls-quiz").querySelector('.q[data-q="' + i + '"]');
    box.querySelectorAll(".q-opt").forEach(function (b) {
      var j = Number(b.dataset.opt);
      b.disabled = true;
      b.classList.toggle("correct", j === q.answer);
      b.classList.toggle("wrong", j === chosen && j !== q.answer);
    });
    var ex = box.querySelector(".q-explain");
    ex.hidden = false;
    ex.className = "q-explain " + (chosen === q.answer ? "ok" : "bad");
    ex.innerHTML = "<b>" + (chosen === q.answer ? "✓ Correct." : "✗ Not quite.") + "</b> " + (q.explain || "");
  }

  function updateQuizScore(lesson) {
    var answered = Object.keys(quizUI).length, total = lesson.quiz.length;
    var correct = lesson.quiz.filter(function (q, i) { return quizUI[i] === q.answer; }).length;
    $("ls-quiz-score").textContent = answered ? correct + " / " + total + " correct" + (answered < total ? " so far" : "") : "";
    $("ls-quiz-retry").hidden = answered < total;
  }

  function renderVisualize(id) {
    showView("visualize");
    renderSidebar(null);
    document.title = "Memory visualizer · C Practice";
    if (!VISUALS.length) { $("vz-host").innerHTML = '<p class="muted">No visualizations yet.</p>'; return; }
    var v = visualById(id) || VISUALS[0];
    var order = topics();
    var groups = {};
    VISUALS.forEach(function (x) { (groups[x.topic] = groups[x.topic] || []).push(x); });
    var done = Game.visualState();
    $("vz-picker").innerHTML = Object.keys(groups).sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); }).map(function (t) {
      return '<div class="vz-group"><div class="vz-group-name">' + esc(t) + "</div>" + groups[t].map(function (x) {
        return '<a class="vz-chip' + (x === v ? " active" : "") + (done[x.id] ? " done" : "") + '" href="#/visualize/' + x.id + '">' +
          (done[x.id] ? "✓ " : "") + esc(x.title) + "</a>";
      }).join("") + "</div>";
    }).join("");
    $("vz-summary").textContent = v.summary;
    window.MemViz.mount($("vz-host"), v, {
      onFinish: function (vid) {
        finishVisual(vid);
        var chip = $("vz-picker").querySelector('.vz-chip.active');
        if (chip && !chip.classList.contains("done")) { chip.classList.add("done"); chip.textContent = "✓ " + chip.textContent; }
      },
    });
    var lesson = LESSONS.filter(function (l) { return l.html.indexOf('data-viz="' + v.id + '"') >= 0; })[0];
    $("vz-lesson").innerHTML = lesson ? 'This visualization is part of the lesson <a href="#/learn/' + lesson.id + '">' + esc(lesson.title) + "</a>." : "";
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
    if (busy || !current || kindOf(current) === "predict") return;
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
    if (busy || !current || kindOf(current) === "predict") return;
    var ex = current;
    var code = exEditor.get();
    selectTab("tests");
    setBusy(true, "test-btn");
    var panel = $("tests-panel");
    panel.innerHTML = spinner("Running " + ex.tests.length + " test" + (ex.tests.length === 1 ? "" : "s") + "…");

    // Run the first test alone: if the code doesn't compile there's no point running the rest.
    Runner.run(code, ex.tests[0].stdin).then(function (first) {
      if (current === ex) exEditor.mark(Runner.diagnostics(first.compilerOutput));
      if (!first.compiled) {
        celebrate(Game.recordSubmit(ex, { compiled: false, passed: false }));
        if (current === ex) { panel.innerHTML = compilerBlock(first); renderReward(ex); }
        renderSidebar(current && current.id);
        return;
      }
      return Promise.all(ex.tests.slice(1).map(function (t) { return Runner.run(code, t.stdin); }))
        .then(function (rest) {
          showTestResults(ex, [first].concat(rest));
        });
    }).catch(function (err) {
      if (current === ex) panel.innerHTML = errorHTML(err);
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
    var events = Game.recordSubmit(ex, { compiled: true, passed: all });

    var summary = '<div class="summary ' + (all ? "pass" : "fail") + '">' +
      (all ? "🎉 All " + results.length + " tests passed!" : passedCount + " / " + results.length + " tests passed") +
      (all ? nextExerciseButton(ex) : "") +
      "</div>";
    summary += xpCard(events);
    if (all && ex.explain) {
      summary += '<div class="explain"><div class="explain-title">' + (kindOf(ex) === "bug" ? "🐞 What was wrong" : "💡 Notes") + "</div>" + ex.explain + "</div>";
    }

    if (all && !solved[ex.id]) {
      solved[ex.id] = true;
      store.set("solved", solved);
    }
    // The user may have switched exercise while the tests ran: the result
    // still counts, but only redraw the exercise view if it's still open.
    if (current === ex) {
      $("tests-panel").innerHTML = summary + compilerBlock(results[0]) + rows;
      $("ex-solved").hidden = !solved[ex.id];
      renderReward(ex);
    }
    renderSidebar(current && current.id);
    celebrate(events);
  }

  /* ---------- predict-the-output exercises ---------- */
  function nextExerciseButton(ex) {
    var i = byId(ex.id);
    return i < EXERCISES.length - 1 ? ' <a class="btn small primary" href="#/ex/' + EXERCISES[i + 1].id + '">Next exercise →</a>' : "";
  }

  function predictSolvedHTML(ex) {
    return (ex.explain ? '<div class="explain"><div class="explain-title">💡 Why</div>' + ex.explain + "</div>" : "") +
      '<div class="predict-actions"><button class="btn small" data-act="real-run">▶ Run it for real</button>' +
      '<button class="btn ghost small" data-act="pg">Open in Playground</button></div>' +
      '<div class="predict-real" hidden></div>';
  }

  function checkPrediction() {
    if (!current || kindOf(current) !== "predict") return;
    var ex = current, guess = $("predict-input").value;
    if (!guess.trim()) { toast({ icon: "✍️", title: "Type your prediction first" }); return; }
    store.set("predict." + ex.id, guess);
    var want = Runner.normalize(ex.expected).split("\n"), got = Runner.normalize(guess).split("\n");
    var ok = want.join("\n") === got.join("\n");
    var wasSolved = !!solved[ex.id];
    var events = Game.recordSubmit(ex, { compiled: true, passed: ok });
    if (ok && !wasSolved) { solved[ex.id] = true; store.set("solved", solved); }

    var html;
    if (ok) {
      html = '<div class="summary pass">🎯 Exactly right!' + nextExerciseButton(ex) + "</div>" + xpCard(events) + predictSolvedHTML(ex);
    } else {
      var rows = got.map(function (line, i) {
        var good = line === want[i];
        return '<div class="pline ' + (good ? "ok" : "bad") + '"><span class="pmark">' + (good ? "✓" : "✗") + "</span><code>" +
          showWhitespace(line) + "</code></div>";
      }).join("");
      var note = got.length < want.length ? "The program prints " + (want.length - got.length) + " more line" + (want.length - got.length === 1 ? "" : "s") + " than that." :
        got.length > want.length ? "The program prints fewer lines than that." : "";
      html = '<div class="summary fail">Not quite. Lines marked ✗ are different from the real output.</div>' +
        '<div class="plines">' + rows + "</div>" + (note ? '<p class="muted">' + note + "</p>" : "") +
        '<p class="muted">Trace it again line by line, or open the 💡 hint.</p>';
    }
    $("predict-feedback").innerHTML = html;
    $("ex-solved").hidden = !solved[ex.id];
    renderReward(ex);
    renderSidebar(ex.id);
    celebrate(events);
  }

  function runPredictForReal(btn) {
    var ex = current, box = $("predict-feedback").querySelector(".predict-real");
    if (!ex || !box) return;
    btn.disabled = true;
    box.hidden = false;
    box.innerHTML = spinner("Compiling and running…");
    Runner.run(ex.code, ex.stdin).then(function (r) {
      if (current === ex) box.innerHTML = runOutputHTML(r);
    }, function (err) {
      if (current === ex) box.innerHTML = errorHTML(err);
    }).finally(function () { btn.disabled = false; });
  }

  /* XP breakdown shown after a successful first solve. */
  function xpCard(events) {
    if (!events.breakdown.length && !events.achievements.length) return "";
    var L = Game.level();
    var rows = events.breakdown.map(function (b) {
      return '<div class="xp-row"><span>' + esc(b.label) + "</span><b>+" + b.xp + "</b></div>";
    }).concat(events.achievements.map(function (a) {
      return '<div class="xp-row"><span>' + a.icon + " " + esc(a.name) + "</span><b>+" + a.xp + "</b></div>";
    })).join("");
    return '<div class="xp-card">' +
      '<div class="xp-total">+' + events.xpGained + " XP</div>" + rows +
      '<div class="xp-level"><span>Level ' + L.level + " · " + esc(L.title) + "</span><span>" + L.current + " / " + L.needed + "</span></div>" +
      '<div class="level-bar"><div style="width:' + (100 * L.progress) + '%"></div></div></div>';
  }

  function runPlayground() {
    if (busy) return;
    setBusy(true, "pg-run");
    $("pg-output").innerHTML = spinner("Compiling and running…");
    Runner.run(pgEditor.get(), $("pg-stdin").value).then(function (r) {
      pgEditor.mark(Runner.diagnostics(r.compilerOutput));
      $("pg-output").innerHTML = runOutputHTML(r);
      celebrate(Game.recordPlaygroundRun());
    }, function (err) {
      $("pg-output").innerHTML = errorHTML(err);
    }).finally(function () { setBusy(false, "pg-run"); });
  }

  /* ---------- routing ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, "");
    if (h.indexOf("ex/") === 0) renderExercise(decodeURIComponent(h.slice(3)));
    else if (h === "playground") renderPlayground();
    else if (h === "profile") { current = null; renderProfile(); }
    else if (h === "visualize" || h.indexOf("visualize/") === 0) { current = null; renderVisualize(decodeURIComponent(h.slice(10))); }
    else if (h.indexOf("learn/") === 0) { current = null; renderLesson(decodeURIComponent(h.slice(6))); }
    else { current = null; document.title = "C Practice: small exercises for learning C"; renderHome(); }
  }

  /* ---------- wiring ---------- */
  function init() {
    Game.migrate(solved);
    renderChip();

    $("hint-box").addEventListener("toggle", function () {
      if ($("hint-box").open && current) {
        Game.useHint(current.id);
        renderReward(current);
      }
    });
    $("solution-box").addEventListener("toggle", function () {
      var box = $("solution-box");
      if (!box.open || !current) return;
      var r = Game.reward(current);
      if (!r.solved && !r.solutionSeen &&
          !confirm("Revealing the " + (kindOf(current) === "predict" ? "answer" : "solution") + " before solving keeps only " + r.reduced +
                   " XP for this exercise (instead of up to " + (r.base + r.firstTry + r.noHint) + "). Show it anyway?")) {
        box.open = false;
        return;
      }
      Game.revealSolution(current.id);
      renderReward(current);
    });

    $("ls-quiz").addEventListener("click", function (e) {
      var btn = e.target.closest(".q-opt");
      if (!btn || !currentLesson) return;
      var i = Number(btn.closest(".q").dataset.q), choice = Number(btn.dataset.opt);
      if (i in quizUI) return;
      quizUI[i] = choice;
      showAnswer(currentLesson, i);
      updateQuizScore(currentLesson);
      celebrate(Game.answerQuiz(currentLesson.id, i, choice));
    });
    $("ls-quiz-retry").addEventListener("click", function () {
      if (currentLesson) renderQuiz(currentLesson, true);
    });
    $("ls-mark").addEventListener("click", function () {
      if (!currentLesson) return;
      var events = Game.markLessonRead(currentLesson.id);
      if (events.xpGained) toast({ icon: "📖", title: "Lesson complete: +" + Game.LESSON_XP + " XP", text: "Now try the exercises below." });
      celebrate(events);
      renderLessonFooter(currentLesson);
      renderSidebar("lesson:" + currentLesson.id);
    });

    $("predict-check").addEventListener("click", checkPrediction);
    $("predict-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); checkPrediction(); }
    });
    $("predict-input").addEventListener("input", function () {
      if (current && kindOf(current) === "predict") store.set("predict." + current.id, $("predict-input").value);
    });
    $("predict-feedback").addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-act]");
      if (!btn || !current) return;
      if (btn.dataset.act === "real-run") runPredictForReal(btn);
      else if (btn.dataset.act === "pg") openInPlayground(current.code, current.stdin);
    });
    $("kind-filter").addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-kind]");
      if (!btn) return;
      kindFilter = btn.dataset.kind;
      $("kind-filter").querySelectorAll("button").forEach(function (b) { b.classList.toggle("active", b === btn); });
      renderSidebar(current && current.id);
    });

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
      Game.reset();
      renderChip();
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
