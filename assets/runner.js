/*
 * Runner: compiles and runs C code using a free online compiler API.
 *
 * Two backends are supported, both of which allow cross-origin requests:
 *   - Wandbox            https://wandbox.org
 *   - Compiler Explorer  https://godbolt.org
 * If the selected backend is unreachable, the other one is tried automatically.
 *
 * Every backend returns the same shape:
 *   { compiled, compilerOutput, stdout, stderr, exitCode, signal, timedOut, backend }
 */
(function () {
  "use strict";

  var TIMEOUT_MS = 30000;
  var CFLAGS = "-std=c17 -Wall -Wextra";

  function withTimeout(promiseFactory) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS);
    return promiseFactory(ctrl.signal).finally(function () { clearTimeout(timer); });
  }

  function postJSON(url, body, signal) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(body),
      signal: signal,
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    });
  }

  var BACKENDS = {
    wandbox: {
      name: "Wandbox",
      run: function (code, stdin) {
        return withTimeout(function (signal) {
          return postJSON("https://wandbox.org/api/compile.json", {
            code: code,
            stdin: stdin,
            compiler: "gcc-head-c",
            options: "warning",
            "compiler-option-raw": "-std=c17\n-lm",
          }, signal);
        }).then(function (d) {
          // Wandbox's own sandbox sometimes fails to start the program under load: that's a
          // server problem, not the user's, so throw and let run() try the next backend.
          if (!d.program_output && /OCI runtime error|crun:|Resource temporarily unavailable/.test(d.program_error || "")) {
            throw new Error("sandbox failed to start (" + (d.program_error || "").trim().slice(0, 80) + ")");
          }
          var compErr = d.compiler_error || "";
          var failed = /(^|\n)[^\n]*(\berror\b|ld returned)/.test(compErr) && !d.program_output;
          var status = d.status === undefined || d.status === "" ? null : Number(d.status);
          return {
            compiled: !failed,
            compilerOutput: compErr,
            stdout: d.program_output || "",
            stderr: d.program_error || "",
            exitCode: failed ? null : status,
            signal: d.signal || "",
            timedOut: /time ?limit|killed/i.test(d.signal || ""),
          };
        });
      },
    },

    godbolt: {
      name: "Compiler Explorer",
      run: function (code, stdin) {
        return withTimeout(function (signal) {
          return postJSON("https://godbolt.org/api/compiler/cg142/compile", {
            source: code,
            lang: "c",
            options: {
              userArguments: CFLAGS + " -O1 -fdiagnostics-color=never -lm",
              executeParameters: { stdin: stdin, args: [] },
              compilerOptions: { executorRequest: true },
              filters: { execute: true },
            },
          }, signal);
        }).then(function (d) {
          function join(lines) {
            var text = (lines || []).map(function (l) { return l.text; }).join("\n");
            return text ? text + "\n" : "";
          }
          var build = d.buildResult || d;
          var compiled = build.code === 0;
          return {
            compiled: compiled,
            compilerOutput: join(build.stderr).replace(/<source>/g, "prog.c"),
            stdout: compiled ? join(d.stdout) : "",
            stderr: compiled ? join(d.stderr) : "",
            exitCode: compiled ? d.code : null,
            signal: "",
            timedOut: !!d.timedOut,
          };
        });
      },
    },
  };

  var preferred = localStorage.getItem("cpractice.backend") || "wandbox";
  if (!BACKENDS[preferred]) preferred = "wandbox";

  function run(code, stdin) {
    var order = [preferred].concat(Object.keys(BACKENDS).filter(function (k) { return k !== preferred; }));
    var errors = [];
    function attempt(i) {
      if (i >= order.length) {
        return Promise.reject(new Error(
          "Could not reach any online compiler (" + errors.join("; ") + "). Check your internet connection and try again."));
      }
      var key = order[i];
      return BACKENDS[key].run(code, stdin || "").then(function (result) {
        result.backend = BACKENDS[key].name;
        return result;
      }, function (err) {
        errors.push(BACKENDS[key].name + ": " + (err.name === "AbortError" ? "timed out" : err.message));
        return attempt(i + 1);
      });
    }
    return attempt(0);
  }

  /* Normalise program output for comparison: ignore CRLF and trailing whitespace. */
  function normalize(text) {
    var lines = String(text).replace(/\r\n/g, "\n").split("\n").map(function (l) { return l.replace(/\s+$/, ""); });
    while (lines.length && lines[lines.length - 1] === "") lines.pop();
    return lines.join("\n");
  }

  /* Pull "line:col: error|warning" locations out of gcc output. */
  function diagnostics(compilerOutput) {
    var re = /prog\.c:(\d+):(?:(\d+):)?\s*(fatal error|error|warning)/g;
    var out = [];
    var m;
    while ((m = re.exec(compilerOutput || ""))) {
      out.push({ line: Number(m[1]), severity: m[3] === "warning" ? "warning" : "error" });
    }
    return out;
  }

  window.Runner = {
    run: run,
    normalize: normalize,
    diagnostics: diagnostics,
    backends: BACKENDS,
    getBackend: function () { return preferred; },
    setBackend: function (key) {
      if (BACKENDS[key]) {
        preferred = key;
        localStorage.setItem("cpractice.backend", key);
      }
    },
  };
})();
