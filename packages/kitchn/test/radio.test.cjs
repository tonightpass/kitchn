const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const ts = require("typescript");

// Run the TypeScript source directly so the tests exercise the component
// without depending on a prior build of the package.
const compile = (module, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filename,
  });

  module._compile(outputText, filename);
};

require.extensions[".ts"] = compile;
require.extensions[".tsx"] = compile;

const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { ServerStyleSheet, ThemeProvider } = require("styled-components");

const Radio = require("../src/components/radio").default;
const { darkTheme } = require("../src/themes/dark");
const { lightTheme } = require("../src/themes/light");
const { mainTheme } = require("../src/themes/main");

const themes = {
  dark: { ...mainTheme, ...darkTheme },
  light: { ...mainTheme, ...lightTheme },
};
const dark = themes.dark;

const renderRadio = (props = {}, theme = dark) => {
  const sheet = new ServerStyleSheet();
  const errors = [];
  const consoleError = console.error;
  console.error = (...args) => errors.push(args.join(" "));

  try {
    const html = renderToStaticMarkup(
      sheet.collectStyles(
        React.createElement(
          ThemeProvider,
          { theme },
          React.createElement(Radio, props),
        ),
      ),
    );
    assert.deepEqual(errors, [], "Radio should render without warnings");
    return { css: sheet.getStyleTags(), html };
  } finally {
    console.error = consoleError;
    sheet.seal();
  }
};

const getTag = (html, tagName) =>
  html.match(new RegExp(`<${tagName}\\b[^>]*>`))?.[0];
const getControlTag = (html) =>
  html.match(/<span[^>]*aria-hidden="true"[^>]*>/)?.[0];
const getClassNames = (tag) => {
  const match = tag?.match(/class="([^"]*)"/);
  assert.ok(match, `Expected a class attribute on ${tag}`);
  return match[1].split(/\s+/).filter(Boolean);
};
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const getDeclarations = (css, tag, pseudo = "") => {
  const declarations = {};
  const rules = css.replace(/<\/?style[^>]*>/g, "");

  for (const className of getClassNames(tag)) {
    const rule = new RegExp(
      `(?:^|[}/])\\s*\\.${escape(className)}${pseudo}\\s*\\{([^}]*)\\}`,
      "g",
    );
    for (const [, body] of rules.matchAll(rule)) {
      for (const declaration of body.split(";")) {
        const separator = declaration.indexOf(":");
        if (separator !== -1) {
          declarations[declaration.slice(0, separator).trim()] = declaration
            .slice(separator + 1)
            .trim();
        }
      }
    }
  }
  return declarations;
};
const assertRule = (css, selector, declarations) => {
  const body = declarations
    .map(([name, value]) => `${name}:${escape(value)};`)
    .join("");
  assert.match(css, new RegExp(`${escape(selector)}[^{}]*\\{${body}\\}`));
};

test("renders a labelled native radio and hides only the visual control", () => {
  const { css, html } = renderRadio({
    label: "Option A",
    name: "plan",
    value: "a",
  });
  const labelTag = getTag(html, "label");
  const inputTag = getTag(html, "input");

  assert.match(html, /^<label\b[^>]*>.*<\/label>$/s);
  assert.ok(labelTag && inputTag && getControlTag(html));
  assert.match(inputTag, /\btype="radio"/);
  assert.match(inputTag, /\bname="plan"/);
  assert.match(inputTag, /\bvalue="a"/);
  assert.doesNotMatch(inputTag, /aria-hidden|tabindex|role=/);
  assert.doesNotMatch(labelTag, /role="radio"|aria-checked/);
  assert.match(html, />Option A<\/label>$/);
  assert.ok(css.includes("input:focus-visible+"));

  const bare = renderRadio({ "aria-label": "Unlabelled option" });
  assert.match(getTag(bare.html, "input"), /aria-label="Unlabelled option"/);
  assert.equal((bare.html.match(/<span\b/g) || []).length, 1);
  const module = require("../src/components/radio");
  assert.equal(module.default, module.Radio);
  assert.match(
    fs.readFileSync(path.join(__dirname, "../src/components/index.ts"), "utf8"),
    /export \* from "\.\/radio";/,
  );
});

test("supports controlled and uncontrolled checked state", () => {
  const checked = renderRadio({ checked: true, label: "A" });
  const unchecked = renderRadio({ checked: false, label: "A" });
  const defaultChecked = renderRadio({ defaultChecked: true, label: "A" });
  const defaultUnchecked = renderRadio({ defaultChecked: false, label: "A" });

  assert.match(getTag(checked.html, "input"), /\bchecked=""/);
  assert.doesNotMatch(getTag(unchecked.html, "input"), /\bchecked=/);
  assert.match(getTag(defaultChecked.html, "input"), /\bchecked=""/);
  assert.doesNotMatch(getTag(defaultUnchecked.html, "input"), /\bchecked=/);
  assert.doesNotMatch(checked.html, /defaultchecked/i);
  assert.match(checked.css, /input:checked\+[^{}]+\{transform:scale\(1\);\}/);
});

test("forwards native attributes and exposes the disabled state", () => {
  const { css, html } = renderRadio(
    {
      "aria-describedby": "plan-hint",
      "data-testid": "plan-pro",
      disabled: true,
      id: "plan-pro",
      label: "Pro",
      name: "plan",
      required: true,
      value: "pro",
    },
    themes.light,
  );
  const inputTag = getTag(html, "input");

  assert.match(inputTag, /\bdisabled=""/);
  assert.match(inputTag, /\brequired=""/);
  assert.match(inputTag, /\bid="plan-pro"/);
  assert.match(inputTag, /aria-describedby="plan-hint"/);
  assert.match(inputTag, /data-testid="plan-pro"/);
  assert.doesNotMatch(inputTag, /\b(?:label|size|checked|defaultchecked)=/);
  assert.equal(
    getDeclarations(css, getTag(html, "label")).cursor,
    "not-allowed",
  );
  assert.ok(css.includes("input:disabled+"));
  assert.ok(css.includes("border-color:" + themes.light.colors.layout.dark));
  assert.ok(css.includes("color:" + themes.light.colors.text.light));
});

test("derives control, dot and label sizes from the theme", () => {
  const cases = [
    ["small", 16, 6, "14px", "5px"],
    ["normal", 20, 8, "16px", "10px"],
    ["large", 24, 10, "18px", "10px"],
  ];

  for (const [size, controlSize, dotSize, fontSize, gap] of cases) {
    const { css, html } = renderRadio({ label: "Option", size });
    const controlTag = getControlTag(html);
    const control = getDeclarations(css, controlTag);
    const dot = getDeclarations(css, controlTag, "::after");
    const label = getDeclarations(css, getTag(html, "label"));

    assert.equal(control.width, `${controlSize}px`);
    assert.equal(control.height, `${controlSize}px`);
    assert.equal(dot.width, `${dotSize}px`);
    assert.equal(dot.height, `${dotSize}px`);
    assert.equal(label["font-size"], fontSize);
    assert.equal(label.gap, gap);
  }
});

test("uses theme colors for checked, focus and disabled styles", () => {
  for (const theme of Object.values(themes)) {
    const { css, html } = renderRadio(
      { checked: true, label: "Option" },
      theme,
    );
    const control = getDeclarations(css, getControlTag(html));
    const label = getDeclarations(css, getTag(html, "label"));

    assert.equal(label.color, theme.colors.text.lightest);
    assert.equal(
      label["font-family"],
      theme.family.primary.replace(/\s*,\s*/g, ","),
    );
    assert.equal(control.border, `1px solid ${theme.colors.layout.light}`);
    assertRule(css, "input:checked+", [
      ["border-color", theme.colors.layout.lightest],
    ]);
    assertRule(css, "input:checked+", [["transform", "scale(1)"]]);
    assertRule(css, "input:focus-visible+", [
      ["outline", `2px solid ${theme.colors.accent.primary}`],
      ["outline-offset", "2px"],
    ]);
    assertRule(css, "input:disabled+", [
      ["border-color", theme.colors.layout.dark],
    ]);
    assertRule(css, "input:disabled+", [
      ["background-color", theme.colors.text.light],
    ]);
  }
});
