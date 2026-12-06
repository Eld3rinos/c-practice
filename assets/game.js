/*
 * Game: XP, levels, daily streaks and achievements.
 * Everything is stored in localStorage under "cpractice.game".
 */
(function () {
  "use strict";

  var KEY = "cpractice.game";
  var EXERCISES = window.EXERCISES || [];
  var LESSONS = window.LESSONS || [];
  var VISUALS = window.VISUALS || [];
  var LESSON_XP = 10;

  var BASE_XP = { easy: 10, medium: 25, hard: 50 };
  var FIRST_TRY_BONUS = 0.5;   // +50% of base
  var NO_HINT_BONUS = 0.25;    // +25% of base
  var SOLUTION_FACTOR = 0.25;  // revealing the solution keeps 25% of base, no bonuses
  var SPEEDRUN_MS = 3 * 60 * 1000;

  var TITLES = [
    "Hello Worlder", "Syntax Scout", "Loop Rider", "Array Wrangler",
    "String Slinger", "Pointer Tamer", "Memory Wizard", "C Legend",
  ];

  var TOPIC_ICONS = {
    Basics: "🌱", Conditionals: "🔀", Loops: "🔁", Functions: "🧩", Arrays: "📦",
    Strings: "🧵", Pointers: "👉", Structs: "🏗️", Memory: "🧠",
  };

  /* ---------- state ---------- */
  function fresh() {
    return {
      xp: 0,
      exercises: {},           // id -> { attempts, failed, hint, solution, solved, firstTry, xp, solvedAt, lastCompileFailed }
      streak: { current: 0, best: 0, last: null },
      achievements: {},        // id -> unlocked timestamp
      lessons: {},             // id -> { read, quiz: { questionIndex: firstChosenOption } }
      stats: { submits: 0, playgroundRuns: 0 },
      visuals: {},             // id -> timestamp when stepped through to the end
    };
  }

  var state = (function () {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === "object") {
        var f = fresh();
        for (var k in f) if (!(k in s)) s[k] = f[k];
        return s;
      }
    } catch (e) { /* corrupted: start over */ }
    return fresh();
  })();

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  var openedAt = {};           // per-session timestamps for the speedrun badge

  function ex(id) {
    if (!state.exercises[id]) {
      state.exercises[id] = { attempts: 0, failed: 0, hint: false, solution: false, solved: false, firstTry: false, xp: 0 };
    }
    return state.exercises[id];
  }

  function exerciseById(id) {
    for (var i = 0; i < EXERCISES.length; i++) if (EXERCISES[i].id === id) return EXERCISES[i];
    return null;
  }

  /* ---------- dates & streak ---------- */
  function dayString(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function yesterdayString() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return dayString(d);
  }
  function currentStreak() {
    var s = state.streak;
    return (s.last === dayString() || s.last === yesterdayString()) ? s.current : 0;
  }
  function bumpStreak() {
    var s = state.streak, today = dayString();
    if (s.last === today) return false;
    s.current = s.last === yesterdayString() ? s.current + 1 : 1;
    s.last = today;
    if (s.current > s.best) s.best = s.current;
    return true;
  }

  /* ---------- levels ---------- */
  // Total XP needed to reach level L: 0, 50, 150, 300, 500, 750, ...
  function threshold(level) { return 25 * level * (level - 1); }
  function levelFor(xp) {
    var L = 1;
    while (threshold(L + 1) <= xp) L++;
    return L;
  }
  function titleFor(level) { return TITLES[Math.min(level, TITLES.length) - 1]; }
  function levelInfo() {
    var L = levelFor(state.xp);
    var cur = threshold(L), next = threshold(L + 1);
    return {
      xp: state.xp, level: L, title: titleFor(L),
      current: state.xp - cur, needed: next - cur,
      progress: (state.xp - cur) / (next - cur),
    };
  }

  /* ---------- achievements ---------- */
  function solvedList() {
    return EXERCISES.filter(function (e) { return state.exercises[e.id] && state.exercises[e.id].solved; });
  }
  function count(pred) {
    return EXERCISES.filter(function (e) { var s = state.exercises[e.id]; return s && s.solved && pred(s, e); }).length;
  }

  var ACHIEVEMENTS = [
    { id: "first-solve", icon: "🎯", name: "Hello, Achievement", desc: "Solve your first exercise.", xp: 10,
      check: function () { return solvedList().length >= 1; } },
    { id: "first-try", icon: "⚡", name: "Flawless", desc: "Pass every test on your first submit.", xp: 10,
      check: function () { return count(function (s) { return s.firstTry; }) >= 1; } },
    { id: "first-try-5", icon: "🌟", name: "Sharpshooter", desc: "Solve 5 exercises on the first try.", xp: 30,
      progress: function () { return [count(function (s) { return s.firstTry; }), 5]; } },
    { id: "self-reliant", icon: "🦾", name: "Self-Reliant", desc: "Solve 10 exercises without opening a hint or the solution.", xp: 40,
      progress: function () { return [count(function (s) { return !s.hint && !s.solution; }), 10]; } },
    { id: "persistent", icon: "🧗", name: "Never Give Up", desc: "Solve an exercise after 3 or more failed submits.", xp: 15,
      check: function () { return count(function (s) { return s.failed >= 3; }) >= 1; } },
    { id: "bug-squasher", icon: "🐛", name: "Bug Squasher", desc: "Solve an exercise right after a submit that didn't compile.", xp: 10,
      check: function (ctx) { return !!(ctx && ctx.fixedCompileError); } },
    { id: "speedrun", icon: "⏱️", name: "Speedrunner", desc: "Solve a medium or hard exercise within 3 minutes of opening it.", xp: 25,
      check: function (ctx) { return !!(ctx && ctx.speedrun); } },
    { id: "night-owl", icon: "🦉", name: "Night Owl", desc: "Solve an exercise between midnight and 5 AM.", xp: 10,
      check: function (ctx) { return !!(ctx && ctx.solvedNow && new Date().getHours() < 5); } },
    { id: "challenger", icon: "💪", name: "Up for a Challenge", desc: "Solve a hard exercise.", xp: 20,
      check: function () { return count(function (s, e) { return e.difficulty === "hard"; }) >= 1; } },
    { id: "streak-3", icon: "🔥", name: "On Fire", desc: "Keep a 3-day streak.", xp: 20,
      progress: function () { return [state.streak.best, 3]; } },
    { id: "streak-7", icon: "🏆", name: "Unstoppable", desc: "Keep a 7-day streak.", xp: 50,
      progress: function () { return [state.streak.best, 7]; } },
    { id: "tinkerer", icon: "🧪", name: "Tinkerer", desc: "Run 10 programs in the Playground.", xp: 10,
      progress: function () { return [state.stats.playgroundRuns, 10]; } },
    { id: "halfway", icon: "🧭", name: "Halfway There", desc: "Solve half of all exercises.", xp: 30,
      progress: function () { return [solvedList().length, Math.ceil(EXERCISES.length / 2)]; } },
  ];

  function kindOf(e) { return e.kind || "code"; }
  function ofKind(kind) { return EXERCISES.filter(function (e) { return kindOf(e) === kind; }); }

  if (ofKind("bug").length) {
    ACHIEVEMENTS.push({ id: "bug-hunter", icon: "🔎", name: "Bug Hunter", desc: "Fix your first buggy program.", xp: 10,
      check: function () { return count(function (s, e) { return kindOf(e) === "bug"; }) >= 1; } });
    ACHIEVEMENTS.push({ id: "exterminator", icon: "🪲", name: "Exterminator", desc: "Fix every buggy program.", xp: 40,
      progress: function () { return [count(function (s, e) { return kindOf(e) === "bug"; }), ofKind("bug").length]; } });
  }
  if (ofKind("predict").length) {
    ACHIEVEMENTS.push({ id: "mind-reader", icon: "🔮", name: "Mind Reader", desc: "Predict 5 programs' output correctly on the first try.", xp: 25,
      progress: function () { return [count(function (s, e) { return kindOf(e) === "predict" && s.firstTry; }), Math.min(5, ofKind("predict").length)]; } });
    ACHIEVEMENTS.push({ id: "oracle", icon: "🧙", name: "Oracle", desc: "Predict the output of every program.", xp: 40,
      progress: function () { return [count(function (s, e) { return kindOf(e) === "predict"; }), ofKind("predict").length]; } });
  }
  function visualsDone() {
    return VISUALS.filter(function (v) { return state.visuals[v.id]; }).length;
  }
  if (VISUALS.length) {
    ACHIEVEMENTS.push({ id: "x-ray", icon: "🩻", name: "X-Ray Vision", desc: "Step through a memory visualization to the end.", xp: 10,
      check: function () { return visualsDone() >= 1; } });
    ACHIEVEMENTS.push({ id: "memory-mapper", icon: "🗺️", name: "Memory Mapper", desc: "Finish every memory visualization.", xp: 30,
      progress: function () { return [visualsDone(), VISUALS.length]; } });
  }

  // One mastery badge per topic.
  var topicOrder = [];
  EXERCISES.forEach(function (e) { if (topicOrder.indexOf(e.topic) < 0) topicOrder.push(e.topic); });
  topicOrder.forEach(function (topic) {
    var items = EXERCISES.filter(function (e) { return e.topic === topic; });
    ACHIEVEMENTS.push({
      id: "topic-" + topic.toLowerCase(), icon: TOPIC_ICONS[topic] || "🎓",
      name: topic + " Master", desc: "Solve every " + topic + " exercise.", xp: 25,
      progress: function () { return [items.filter(function (e) { return state.exercises[e.id] && state.exercises[e.id].solved; }).length, items.length]; },
    });
  });

  function lessonsRead() {
    return LESSONS.filter(function (l) { return state.lessons[l.id] && state.lessons[l.id].read; }).length;
  }
  function perfectQuiz(l) {
    var ls = state.lessons[l.id];
    return !!(ls && l.quiz.length && l.quiz.every(function (q, i) { return ls.quiz[i] === q.answer; }));
  }

  if (LESSONS.length) {
    ACHIEVEMENTS.push({ id: "first-lesson", icon: "📖", name: "Student", desc: "Read your first lesson.", xp: 5,
      check: function () { return lessonsRead() >= 1; } });
    ACHIEVEMENTS.push({ id: "quiz-whiz", icon: "🎓", name: "Quiz Whiz", desc: "Answer every quiz question of a lesson correctly on the first try.", xp: 15,
      check: function () { return LESSONS.some(perfectQuiz); } });
    ACHIEVEMENTS.push({ id: "bookworm", icon: "📚", name: "Bookworm", desc: "Read every lesson.", xp: 30,
      progress: function () { return [lessonsRead(), LESSONS.length]; } });
  }

  ACHIEVEMENTS.push({ id: "completionist", icon: "👑", name: "Completionist", desc: "Solve every exercise.", xp: 100,
    progress: function () { return [solvedList().length, EXERCISES.length]; } });

  function isMet(a, ctx) {
    if (a.check) return a.check(ctx);
    var p = a.progress();
    return p[0] >= p[1];
  }

  /* Unlock anything newly earned; returns the unlocked achievement definitions. */
  function checkAchievements(ctx) {
    var unlocked = [];
    ACHIEVEMENTS.forEach(function (a) {
      if (!state.achievements[a.id] && isMet(a, ctx)) {
        state.achievements[a.id] = Date.now();
        state.xp += a.xp;
        unlocked.push(a);
      }
    });
    return unlocked;
  }

  /* ---------- rewards ---------- */
  function reward(exercise) {
    var s = ex(exercise.id);
    var base = BASE_XP[exercise.difficulty] || 10;
    return {
      base: base,
      firstTry: Math.round(base * FIRST_TRY_BONUS),
      noHint: Math.round(base * NO_HINT_BONUS),
      reduced: Math.round(base * SOLUTION_FACTOR),
      hintUsed: s.hint,
      solutionSeen: s.solution,
      attempted: s.attempts > 0,
      solved: s.solved,
      earned: s.xp,
    };
  }

  function wrap(fn) {
    // Run a state change, then report XP / level / achievement changes.
    return function () {
      var before = levelFor(state.xp), xpBefore = state.xp;
      var out = fn.apply(null, arguments) || {};
      out.xpGained = state.xp - xpBefore;
      var after = levelFor(state.xp);
      out.levelUp = after > before ? { from: before, to: after, title: titleFor(after) } : null;
      out.achievements = out.achievements || [];
      save();
      return out;
    };
  }

  var Game = {
    BASE_XP: BASE_XP,
    reward: reward,
    level: levelInfo,
    streak: function () { return { current: currentStreak(), best: state.streak.best, activeToday: state.streak.last === dayString() }; },
    exerciseState: function (id) { return state.exercises[id] || null; },

    openExercise: function (id) { openedAt[id] = Date.now(); },

    useHint: function (id) {
      var s = ex(id);
      if (!s.solved && !s.hint) { s.hint = true; save(); }
    },

    revealSolution: function (id) {
      var s = ex(id);
      if (!s.solved && !s.solution) { s.solution = true; save(); }
    },

    /* result: { compiled: bool, passed: bool } */
    recordSubmit: wrap(function (exercise, result) {
      var s = ex(exercise.id);
      state.stats.submits++;
      var out = { alreadySolved: s.solved, breakdown: [], achievements: [] };

      if (s.solved) {
        // Re-solving still counts for the daily streak, but gives no XP.
        if (result.passed) {
          out.streakBumped = bumpStreak();
          out.achievements = checkAchievements({});
        }
        return out;
      }

      s.attempts++;
      if (!result.passed) {
        s.failed++;
        s.lastCompileFailed = !result.compiled;
        return out;
      }

      var r = reward(exercise);
      var ctx = { solvedNow: true, fixedCompileError: !!s.lastCompileFailed };
      var gained = 0;
      if (s.solution) {
        out.breakdown.push({ label: "Solved (solution revealed)", xp: r.reduced });
        gained = r.reduced;
      } else {
        out.breakdown.push({ label: "Solved " + exercise.difficulty + " exercise", xp: r.base });
        gained = r.base;
        if (s.attempts === 1) {
          s.firstTry = true;
          out.breakdown.push({ label: "First try bonus", xp: r.firstTry });
          gained += r.firstTry;
        }
        if (!s.hint) {
          out.breakdown.push({ label: "No hint bonus", xp: r.noHint });
          gained += r.noHint;
        }
        if (exercise.difficulty !== "easy" && openedAt[exercise.id] && Date.now() - openedAt[exercise.id] <= SPEEDRUN_MS) {
          ctx.speedrun = true;
        }
      }

      s.solved = true;
      s.xp = gained;
      s.solvedAt = Date.now();
      s.lastCompileFailed = false;
      state.xp += gained;
      out.streakBumped = bumpStreak();
      out.achievements = checkAchievements(ctx);
      return out;
    }),

    lessonState: function (id) {
      var ls = state.lessons[id];
      return ls ? { read: !!ls.read, quiz: ls.quiz || {} } : { read: false, quiz: {} };
    },

    LESSON_XP: LESSON_XP,

    markLessonRead: wrap(function (id) {
      var ls = state.lessons[id] || (state.lessons[id] = { read: false, quiz: {} });
      if (ls.read) return {};
      ls.read = true;
      state.xp += LESSON_XP;
      return { breakdown: [{ label: "Lesson read", xp: LESSON_XP }], achievements: checkAchievements({}) };
    }),

    /* Only the first answer to each question is recorded. */
    answerQuiz: wrap(function (id, index, choice) {
      var ls = state.lessons[id] || (state.lessons[id] = { read: false, quiz: {} });
      if (index in ls.quiz) return {};
      ls.quiz[index] = choice;
      return { achievements: checkAchievements({}) };
    }),

    visualState: function () { return state.visuals; },

    /* Called when the learner reaches the last step of a visualization. */
    recordVisual: wrap(function (id) {
      if (state.visuals[id]) return {};
      state.visuals[id] = Date.now();
      return { achievements: checkAchievements({}) };
    }),

    recordPlaygroundRun: wrap(function () {
      state.stats.playgroundRuns++;
      return { achievements: checkAchievements({}) };
    }),

    /* Give base XP for exercises solved before the game system existed. */
    migrate: function (solvedMap) {
      var changed = false;
      Object.keys(solvedMap || {}).forEach(function (id) {
        var e = exerciseById(id);
        if (!e) return;
        var s = ex(id);
        if (!s.solved) {
          s.solved = true;
          s.xp = BASE_XP[e.difficulty] || 10;
          s.solvedAt = Date.now();
          state.xp += s.xp;
          changed = true;
        }
      });
      if (changed) { checkAchievements({}); save(); }
    },

    achievements: function () {
      return ACHIEVEMENTS.map(function (a) {
        return {
          id: a.id, icon: a.icon, name: a.name, desc: a.desc, xp: a.xp,
          unlocked: !!state.achievements[a.id], at: state.achievements[a.id] || null,
          progress: a.progress ? a.progress() : null,
        };
      });
    },

    stats: function () {
      var solved = solvedList();
      return {
        solved: solved.length,
        total: EXERCISES.length,
        firstTry: count(function (s) { return s.firstTry; }),
        noHelp: count(function (s) { return !s.hint && !s.solution; }),
        submits: state.stats.submits,
        playgroundRuns: state.stats.playgroundRuns,
        visualsDone: visualsDone(),
        visualsTotal: VISUALS.length,
        lessonsRead: lessonsRead(),
        lessonsTotal: LESSONS.length,
        achievements: Object.keys(state.achievements).length,
        achievementsTotal: ACHIEVEMENTS.length,
      };
    },

    reset: function () {
      state = fresh();
      openedAt = {};
      save();
    },
  };

  window.Game = Game;
})();
