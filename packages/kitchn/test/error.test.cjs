const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");

const ts = require("typescript");

// Run the TypeScript source directly so the tests exercise the components
// without depending on a prior build of the package.
const compile = (module, filename) => {
  const source = fs.readFileSync(filename, "utf8");
  const { outputText } = ts.transpileModule(source, {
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

const Error = require("../src/components/error").default;
const { darkTheme } = require("../src/themes/dark");
const { mainTheme } = require("../src/themes/main");

const theme = { ...mainTheme, ...darkTheme };

const renderError = (props = {}) => {
  const sheet = new ServerStyleSheet();

  try {
    const html = renderToStaticMarkup(
      sheet.collectStyles(
        React.createElement(
          ThemeProvider,
          { theme },
          React.createElement(Error, props),
        ),
      ),
    );

    return { css: sheet.getStyleTags(), html };
  } finally {
    sheet.seal();
  }
};

const getClassNames = (tag) => {
  const match = tag.match(/class="([^"]*)"/);
  assert.ok(match, `Expected a class attribute on ${tag}`);

  return match[1].split(/\s+/).filter(Boolean);
};

const getDeclarations = (css, classNames) => {
  const declarations = {};

  for (const className of classNames) {
    const escaped = className.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rule = new RegExp(`\\.${escaped}\\s*\\{([^}]*)\\}`, "g");

    for (const match of css.matchAll(rule)) {
      for (const declaration of match[1].split(";")) {
        const separator = declaration.indexOf(":");

        if (separator === -1) {
          continue;
        }

        declarations[declaration.slice(0, separator).trim()] = declaration
          .slice(separator + 1)
          .trim();
      }
    }
  }

  return declarations;
};

const getParts = (html) => {
  const rootTag = html.match(/<div[^>]*role="alert"[^>]*>/)[0];
  const children = html.slice(
    html.indexOf(rootTag) + rootTag.length,
    html.lastIndexOf("</div>"),
  );
  const iconContainerTag = children.match(/^<div[^>]*>/)[0];
  const iconContainerEnd = children.indexOf("</div>") + "</div>".length;
  const iconContainer = children.slice(0, iconContainerEnd);
  const textContainer = children.slice(iconContainerEnd);
  const iconTag = iconContainer.match(/<svg[^>]*>/)[0];
  const textTag = html.match(/<p[^>]*role="text"[^>]*>/)[0];

  return {
    iconContainer,
    iconContainerTag,
    iconTag,
    rootTag,
    textContainer,
    textTag,
  };
};

const CASES = [
  { fontSize: 11, iconSize: 15, size: "small" },
  { fontSize: 13, iconSize: 18, size: "normal" },
  { fontSize: 13, iconSize: 18, size: undefined },
  { fontSize: 16, iconSize: 20, size: "large" },
];

for (const { fontSize, iconSize, size } of CASES) {
  test(`${size ?? "default"} error centers its icon on the first text line`, () => {
    const { css, html } = renderError({
      children: "This email address is already in use.",
      size,
    });
    const parts = getParts(html);
    const rootStyle = getDeclarations(css, getClassNames(parts.rootTag));
    const iconContainerStyle = getDeclarations(
      css,
      getClassNames(parts.iconContainerTag),
    );
    const textStyle = getDeclarations(css, getClassNames(parts.textTag));
    const lineHeight = parseFloat(textStyle["line-height"]);
    const iconContainerHeight =
      parseFloat(iconContainerStyle.height) * fontSize;
    const firstLineHeight = lineHeight * fontSize;

    assert.match(html, /^<div[^>]*role="alert"[^>]*aria-live="assertive"/);
    assert.match(parts.iconTag, new RegExp(`width="${iconSize}"`));
    assert.match(parts.iconTag, new RegExp(`height="${iconSize}"`));
    assert.ok(parts.textContainer.startsWith("<div"));
    assert.ok(parts.textContainer.includes("<p"));
    assert.ok(
      parts.textContainer.includes("This email address is already in use."),
    );

    // The root keeps both columns top-aligned so wrapped text never pushes
    // the icon away from the first line.
    assert.equal(rootStyle.display, "flex");
    assert.equal(rootStyle["align-items"], "flex-start");

    // The icon is centered inside a box exactly as tall as one text line.
    assert.equal(iconContainerStyle.display, "flex");
    assert.equal(iconContainerStyle["align-items"], "center");
    assert.equal(iconContainerStyle["flex-shrink"], "0");
    assert.equal(iconContainerStyle.height, "1.25em");
    assert.equal(iconContainerStyle["font-size"], `${fontSize}px`);
    assert.equal(textStyle["font-size"], `${fontSize}px`);
    assert.equal(lineHeight, 1.25);
    assert.equal(iconContainerHeight, firstLineHeight);
    assert.equal(iconContainerHeight, fontSize * 1.25);
  });
}

test("renders the default, custom and hidden labels", () => {
  const withDefaultLabel = renderError({ children: "Invalid value" });
  const withCustomLabel = renderError({
    children: "Invalid value",
    label: "Email Error",
  });
  const withoutLabel = renderError({
    children: "Invalid value",
    label: false,
  });

  assert.match(withDefaultLabel.html, /<b[^>]*>Error: <\/b>/);
  assert.match(withCustomLabel.html, /<b[^>]*>Email Error: <\/b>/);
  assert.ok(withoutLabel.html.includes("Invalid value"));
  assert.doesNotMatch(withoutLabel.html, /<b[^>]*>/);
});

test("renders an error object with its message and action link", () => {
  const { html } = renderError({
    error: {
      action: "Contact Us",
      link: "https://tonightpass.com/contact",
      message: "The request failed.",
    },
  });

  assert.ok(html.includes("The request failed."));
  assert.ok(html.includes("Contact Us"));
  assert.ok(html.includes('href="https://tonightpass.com/contact"'));
  assert.ok(html.includes('target="_blank"'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
});

test("keeps long and multiline text inside the wrapping text column", () => {
  const longText =
    "A valid email address is required so that we can verify your GitHub installation. In the event that you cannot provide a valid email address, please contact support.";
  const { css, html } = renderError({ children: longText, size: "small" });
  const parts = getParts(html);
  const rootStyle = getDeclarations(css, getClassNames(parts.rootTag));
  const iconContainerStyle = getDeclarations(
    css,
    getClassNames(parts.iconContainerTag),
  );
  const textStyle = getDeclarations(css, getClassNames(parts.textTag));

  assert.ok(parts.iconContainer.includes("<svg"));
  assert.ok(parts.textContainer.includes(longText));
  assert.equal(textStyle["word-break"], "break-word");
  assert.equal(rootStyle["align-items"], "flex-start");
  assert.equal(iconContainerStyle.height, "1.25em");
});
