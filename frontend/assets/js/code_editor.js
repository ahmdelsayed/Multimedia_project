/**
 * A small Visual Studio Code style code editor for the lab panels.
 *
 * It renders a title bar, an active file tab, breadcrumbs, a line-number gutter,
 * Python syntax highlighting, a status bar and a run/reset toolbar. Editing is
 * done through a transparent textarea layered over the highlighted code, which
 * keeps the widget dependency-free while behaving like a real editor.
 */

const KEYWORDS_CONTROL = new Set([
  "if", "elif", "else", "for", "while", "in", "not", "and", "or", "return", "with",
  "try", "except", "finally", "raise", "pass", "break", "continue", "lambda", "is",
  "assert", "del", "async", "await", "yield", "global", "nonlocal",
]);
const KEYWORDS_DECL = new Set(["def", "class", "import", "from", "as"]);
const CONSTANTS = new Set(["None", "True", "False"]);
const BUILTINS = new Set([
  "print", "len", "range", "int", "float", "str", "list", "dict", "tuple", "set",
  "abs", "min", "max", "sum", "round", "sorted", "enumerate", "zip", "type",
  "isinstance", "reversed", "map", "filter", "any", "all", "pow", "divmod",
]);
const MODULES = new Set(["cv2", "np", "plt", "numpy", "matplotlib", "os", "math", "random", "statistics"]);

const TOKEN_PATTERN = new RegExp(
  [
    "(#[^\\n]*)", // 1 comment
    "('''[\\s\\S]*?'''|\"\"\"[\\s\\S]*?\"\"\")", // 2 triple strings
    "('(?:\\\\.|[^'\\\\\\n])*'|\"(?:\\\\.|[^\"\\\\\\n])*\")", // 3 strings
    "\\b(\\d+\\.?\\d*)\\b", // 4 numbers
    "\\b([A-Za-z_][A-Za-z0-9_]*)\\b", // 5 identifiers
  ].join("|"),
  "g",
);

export function escapeCodeHTML(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function highlightPython(source) {
  const text = String(source ?? "");
  let html = "";
  let lastIndex = 0;
  let match;
  TOKEN_PATTERN.lastIndex = 0;
  while ((match = TOKEN_PATTERN.exec(text)) !== null) {
    html += escapeCodeHTML(text.slice(lastIndex, match.index));
    const [full, comment, triple, string, number, identifier] = match;
    if (comment) {
      html += `<span class="vs-tok-comment">${escapeCodeHTML(comment)}</span>`;
    } else if (triple || string) {
      html += `<span class="vs-tok-string">${escapeCodeHTML(full)}</span>`;
    } else if (number) {
      html += `<span class="vs-tok-number">${escapeCodeHTML(number)}</span>`;
    } else if (identifier) {
      let cls = "";
      if (KEYWORDS_CONTROL.has(identifier)) cls = "vs-tok-control";
      else if (KEYWORDS_DECL.has(identifier)) cls = "vs-tok-keyword";
      else if (CONSTANTS.has(identifier)) cls = "vs-tok-constant";
      else if (BUILTINS.has(identifier)) cls = "vs-tok-builtin";
      else if (MODULES.has(identifier)) cls = "vs-tok-module";
      const nextChar = text[match.index + full.length];
      if (!cls && nextChar === "(") cls = "vs-tok-function";
      html += cls ? `<span class="${cls}">${escapeCodeHTML(identifier)}</span>` : escapeCodeHTML(identifier);
    }
    lastIndex = match.index + full.length;
  }
  html += escapeCodeHTML(text.slice(lastIndex));
  // A trailing newline keeps the highlighted layer the same height as the textarea.
  return html.endsWith("\n") ? `${html} ` : html;
}

function countLines(text) {
  return String(text ?? "").split("\n").length;
}

export function createCodeEditor(options = {}) {
  const {
    mount,
    filename = "sec4.py",
    workspace = "Multimedia Lab",
    onChange = null,
    onRun = null,
    onReset = null,
    labels = {},
  } = options;
  if (!mount) throw new Error("createCodeEditor needs a mount element.");

  const text = {
    run: "Run code",
    reset: "Reset",
    modified: "Modified",
    noteClean: "Instructor source excerpt",
    noteDirty: "Edited copy, the instructor file is unchanged",
    problems: (count) => `${count} error${count === 1 ? "" : "s"}`,
    cursor: (line, column) => `Ln ${line}, Col ${column}`,
    terminal: "Output",
    resizeOutput: "Resize the output",
    ...labels
  };

  mount.innerHTML = `
    <div class="vs-editor" data-editor-root>
      <div class="vs-titlebar">
        <span class="vs-titlebar-title">${escapeCodeHTML(filename)} — ${escapeCodeHTML(workspace)}</span>
        <span class="vs-titlebar-actions" aria-hidden="true">
          <span class="vs-window-dot"></span><span class="vs-window-dot"></span><span class="vs-window-dot"></span>
        </span>
      </div>
      <div class="vs-tabs" role="tablist">
        <div class="vs-tab is-active" role="tab" aria-selected="true">
          <span class="vs-tab-icon" aria-hidden="true">Py</span>
          <span class="vs-tab-name" data-tab-name>${escapeCodeHTML(filename)}</span>
          <span class="vs-tab-dirty" data-dirty-dot aria-hidden="true"></span>
          <span class="vs-tab-close" aria-hidden="true">×</span>
        </div>
      </div>
      <div class="vs-breadcrumbs">
        <span>${escapeCodeHTML(workspace)}</span>
        <span class="vs-breadcrumb-sep">›</span>
        <span data-breadcrumb-session>Session</span>
        <span class="vs-breadcrumb-sep">›</span>
        <span>${escapeCodeHTML(filename)}</span>
        <span class="vs-breadcrumb-sep">›</span>
        <span class="vs-breadcrumb-symbol" data-breadcrumb-symbol>selection</span>
      </div>
      <div class="vs-editor-body">
        <div class="vs-gutter" data-gutter aria-hidden="true"></div>
        <div class="vs-code-area">
          <div class="vs-active-line" data-active-line aria-hidden="true"></div>
          <pre class="vs-highlight" data-highlight aria-hidden="true"></pre>
          <textarea class="vs-input" data-input spellcheck="false" autocapitalize="off"
            autocomplete="off" autocorrect="off" wrap="off"
            aria-label="Code editor"></textarea>
        </div>
      </div>
      <div class="vs-toolbar">
        <button type="button" class="vs-btn vs-btn-primary" data-run>
          <span aria-hidden="true">▶</span> <span data-run-label>${text.run}</span>
        </button>
        <button type="button" class="vs-btn" data-reset disabled>
          <span aria-hidden="true">⟲</span> <span data-reset-label>${text.reset}</span>
        </button>
        <span class="vs-modified" data-modified hidden>${text.modified}</span>
        <span class="vs-toolbar-note" data-note>${text.noteClean}</span>
      </div>
      <div class="vs-statusbar">
        <div class="vs-status-left">
          <span class="vs-status-item" data-branch>⑂ main</span>
          <span class="vs-status-item" data-problems>${text.problems(0)}</span>
          <span class="vs-status-item">Python 3.12</span>
        </div>
        <div class="vs-status-right">
          <span class="vs-status-item" data-cursor>${text.cursor(1, 1)}</span>
          <span class="vs-status-item">Spaces: 4</span>
          <span class="vs-status-item">UTF-8</span>
          <span class="vs-status-item">LF</span>
        </div>
      </div>
      <div class="vs-split" data-split role="separator" aria-orientation="horizontal" tabindex="0" aria-label="${text.resizeOutput}"><span></span></div>
      <div class="vs-terminal" data-terminal hidden>
        <div class="vs-terminal-header"><span data-terminal-title>${text.terminal}</span></div>
        <div class="vs-terminal-body" data-terminal-body></div>
      </div>
    </div>
  `;

  const root = mount.querySelector("[data-editor-root]");
  const input = mount.querySelector("[data-input]");
  const highlight = mount.querySelector("[data-highlight]");
  const gutter = mount.querySelector("[data-gutter]");
  const activeLine = mount.querySelector("[data-active-line]");
  const cursorLabel = mount.querySelector("[data-cursor]");
  const dirtyDot = mount.querySelector("[data-dirty-dot]");
  const modifiedLabel = mount.querySelector("[data-modified]");
  const noteLabel = mount.querySelector("[data-note]");
  const resetButton = mount.querySelector("[data-reset]");
  const runButton = mount.querySelector("[data-run]");
  const runLabel = mount.querySelector("[data-run-label]");
  const breadcrumbSymbol = mount.querySelector("[data-breadcrumb-symbol]");
  const breadcrumbSession = mount.querySelector("[data-breadcrumb-session]");
  const splitHandle = mount.querySelector("[data-split]");
  const terminal = mount.querySelector("[data-terminal]");
  const terminalBody = mount.querySelector("[data-terminal-body]");
  const terminalTitle = mount.querySelector("[data-terminal-title]");
  const problems = mount.querySelector("[data-problems]");

  let original = "";
  let dirty = false;
  let busy = false;

  const OUTPUT_HEIGHT_KEY = "mm-lab-output-height";
  const outputBounds = () => {
    const editorHeight = root.clientHeight || 520;
    return { min: 140, max: Math.max(180, editorHeight - 190) };
  };
  const applyOutputHeight = (value, persist) => {
    const { min, max } = outputBounds();
    const height = Math.round(Math.min(Math.max(value, min), max));
    terminal.style.height = `${height}px`;
    if (persist) {
      try { localStorage.setItem(OUTPUT_HEIGHT_KEY, String(height)); } catch (error) { /* storage may be unavailable */ }
    }
    return height;
  };
  const restoreOutputHeight = () => {
    let saved = 0;
    try { saved = Number(localStorage.getItem(OUTPUT_HEIGHT_KEY)) || 0; } catch (error) { saved = 0; }
    if (saved) applyOutputHeight(saved, false);
  };
  const setTerminalVisible = (visible) => {
    terminal.hidden = !visible;
    if (splitHandle) splitHandle.classList.toggle("is-visible", visible);
    if (visible) restoreOutputHeight();
  };

  if (splitHandle) {
    let drag = null;
    splitHandle.addEventListener("pointerdown", (event) => {
      if (terminal.hidden) return;
      drag = { y: event.clientY, height: terminal.getBoundingClientRect().height };
      splitHandle.classList.add("is-dragging");
      splitHandle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    splitHandle.addEventListener("pointermove", (event) => {
      if (!drag) return;
      applyOutputHeight(drag.height - (event.clientY - drag.y), false);
    });
    const endDrag = (event) => {
      if (!drag) return;
      drag = null;
      splitHandle.classList.remove("is-dragging");
      if (splitHandle.hasPointerCapture?.(event.pointerId)) splitHandle.releasePointerCapture(event.pointerId);
      applyOutputHeight(terminal.getBoundingClientRect().height, true);
    };
    splitHandle.addEventListener("pointerup", endDrag);
    splitHandle.addEventListener("pointercancel", endDrag);
    splitHandle.addEventListener("keydown", (event) => {
      if (terminal.hidden) return;
      const step = event.key === "ArrowUp" ? 24 : event.key === "ArrowDown" ? -24 : 0;
      if (!step) return;
      event.preventDefault();
      applyOutputHeight(terminal.getBoundingClientRect().height + step, true);
    });
  }

  const renderGutter = () => {
    const total = countLines(input.value);
    let html = "";
    for (let line = 1; line <= total; line += 1) html += `<span>${line}</span>`;
    gutter.innerHTML = html;
  };

  const syncScroll = () => {
    highlight.scrollTop = input.scrollTop;
    highlight.scrollLeft = input.scrollLeft;
    gutter.scrollTop = input.scrollTop;
    const lineHeight = parseFloat(getComputedStyle(input).lineHeight) || 20;
    activeLine.style.transform = `translateY(${Math.round((currentLine() - 1) * lineHeight - input.scrollTop)}px)`;
  };

  const currentLine = () => input.value.slice(0, input.selectionStart).split("\n").length;

  const updateCursor = () => {
    const before = input.value.slice(0, input.selectionStart);
    const lines = before.split("\n");
    const line = lines.length;
    const column = lines[lines.length - 1].length + 1;
    cursorLabel.textContent = text.cursor(line, column);
    syncScroll();
  };

  const updateDirty = () => {
    dirty = input.value !== original;
    root.classList.toggle("is-dirty", dirty);
    dirtyDot.classList.toggle("is-visible", dirty);
    modifiedLabel.hidden = !dirty;
    resetButton.disabled = !dirty || busy;
    noteLabel.textContent = dirty ? text.noteDirty : text.noteClean;
    if (onChange) onChange({ value: input.value, dirty });
  };

  const refresh = () => {
    highlight.innerHTML = highlightPython(input.value);
    renderGutter();
    updateCursor();
    updateDirty();
  };

  const insertText = (text) => {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.value = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`;
    input.selectionStart = input.selectionEnd = start + text.length;
    refresh();
  };

  input.addEventListener("input", refresh);
  input.addEventListener("scroll", syncScroll);
  input.addEventListener("click", updateCursor);
  input.addEventListener("keyup", updateCursor);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      if (event.shiftKey) {
        const start = input.selectionStart;
        const lineStart = input.value.lastIndexOf("\n", start - 1) + 1;
        const slice = input.value.slice(lineStart, lineStart + 4);
        const remove = slice.match(/^ {1,4}/)?.[0]?.length || 0;
        if (remove) {
          input.value = input.value.slice(0, lineStart) + input.value.slice(lineStart + remove);
          input.selectionStart = input.selectionEnd = Math.max(lineStart, start - remove);
        }
        refresh();
        return;
      }
      insertText("    ");
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const start = input.selectionStart;
      const lineStart = input.value.lastIndexOf("\n", start - 1) + 1;
      const currentLineText = input.value.slice(lineStart, start);
      const indent = currentLineText.match(/^[ \t]*/)?.[0] || "";
      const extra = currentLineText.trimEnd().endsWith(":") ? "    " : "";
      insertText(`\n${indent}${extra}`);
    }
  });

  resetButton.addEventListener("click", () => {
    if (busy) return;
    input.value = original;
    refresh();
    if (onReset) onReset();
  });

  runButton.addEventListener("click", () => {
    if (busy || !onRun) return;
    onRun();
  });

  const api = {
    getValue: () => input.value,
    isDirty: () => dirty,
    getOriginal: () => original,
    setValue(value, { makeOriginal = true, symbol = "", sessionLabel = "" } = {}) {
      input.value = String(value ?? "");
      if (makeOriginal) original = input.value;
      if (symbol) breadcrumbSymbol.textContent = symbol;
      if (sessionLabel) breadcrumbSession.textContent = sessionLabel;
      refresh();
    },
    setOriginal(value) {
      original = String(value ?? "");
      refresh();
    },
    setSymbol(symbol) {
      if (symbol) breadcrumbSymbol.textContent = symbol;
    },
    setBusy(value, label) {
      busy = Boolean(value);
      runButton.disabled = busy;
      resetButton.disabled = busy || !dirty;
      root.classList.toggle("is-busy", busy);
      if (label) runLabel.textContent = label;
    },
    setRunLabel(label) {
      runLabel.textContent = label;
    },
    setEnabled(enabled) {
      runButton.disabled = !enabled || busy;
    },
    setProblemCount(count) {
      problems.textContent = text.problems(count);
      root.classList.toggle("has-problems", count > 0);
    },
    showTerminal(title) {
      setTerminalVisible(true);
      terminalTitle.textContent = title || text.terminal;
      terminalBody.innerHTML = "";
    },
    hideTerminal() {
      setTerminalVisible(false);
      terminalBody.innerHTML = "";
    },
    setTerminalHTML(html) {
      setTerminalVisible(true);
      terminalBody.innerHTML = html;
    },
    focus: () => input.focus(),
    destroy() {
      mount.innerHTML = "";
    },
  };

  refresh();
  return api;
}
