const assert = require("node:assert/strict");
const fs = require("node:fs");
const { test } = require("node:test");

const ts = require("typescript");

// Run the TypeScript source directly so the tests exercise the component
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

const Image = require("../src/components/image").default;
const { darkTheme } = require("../src/themes/dark");
const { lightTheme } = require("../src/themes/light");
const { mainTheme } = require("../src/themes/main");

const themes = {
  dark: { ...mainTheme, ...darkTheme },
  light: { ...mainTheme, ...lightTheme },
};

const renderImage = (props = {}, theme = themes.dark) => {
  const sheet = new ServerStyleSheet();

  try {
    const html = renderToStaticMarkup(
      sheet.collectStyles(
        React.createElement(
          ThemeProvider,
          { theme },
          React.createElement(Image, props),
        ),
      ),
    );

    return { css: sheet.getStyleTags(), html };
  } finally {
    sheet.seal();
  }
};

const getTag = (html, tagName) =>
  html.match(new RegExp(`<${tagName}\\b[^>]*>`))?.[0];

const getClassNames = (tag) => {
  assert.ok(tag, "Expected an opening tag");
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

const renderParts = (props, theme) => {
  const { css, html } = renderImage(props, theme);
  const figureTag = getTag(html, "figure");
  const imgTag = getTag(html, "img");
  const captionTag = getTag(html, "figcaption");

  return {
    captionStyle: captionTag
      ? getDeclarations(css, getClassNames(captionTag))
      : undefined,
    css,
    figureStyle: figureTag
      ? getDeclarations(css, getClassNames(figureTag))
      : undefined,
    figureTag,
    html,
    imgStyle: getDeclarations(css, getClassNames(imgTag)),
    imgTag,
    captionTag,
  };
};

const baseProps = {
  alt: "A triangle",
  htmlHeight: 180,
  htmlWidth: 320,
  src: "/image.png",
};

const IMAGE_STYLES = [
  "border-radius",
  "border-style",
  "border-width",
  "height",
  "object-fit",
  "width",
];

test("keeps the original image markup when no caption is provided", () => {
  const props = {
    ...baseProps,
    "data-testid": "image",
    style: { maxWidth: "100%" },
  };
  const reference = renderImage(props);

  assert.match(reference.html, /^<img\b/);
  assert.ok(reference.html.includes('src="/image.png"'));
  assert.ok(reference.html.includes('alt="A triangle"'));
  assert.ok(reference.html.includes('width="320"'));
  assert.ok(reference.html.includes('height="180"'));
  assert.ok(reference.html.includes('draggable="false"'));
  assert.ok(reference.html.includes('data-testid="image"'));
  assert.ok(reference.html.includes('style="max-width:100%"'));
  assert.doesNotMatch(reference.html, /<(figure|figcaption)\b/);

  // Falsy and missing captions must not add a wrapper or extra styles.
  for (const caption of [undefined, null, false, ""]) {
    const output = renderImage({ ...props, caption, captionSpacing: 20 });
    assert.equal(output.html, reference.html);
    assert.equal(output.css, reference.css);
  }
});

test("renders an accessible figure with a figcaption for captions", () => {
  const { html } = renderImage({ ...baseProps, caption: "Source: giphy.com" });

  assert.match(
    html,
    /^<figure\b[^>]*><img\b[^>]*\/><figcaption\b[^>]*>Source: giphy\.com<\/figcaption><\/figure>$/,
  );
  assert.ok(html.includes('alt="A triangle"'));
  assert.ok(html.includes('draggable="false"'));
  assert.ok(html.includes('width="320"'));
  assert.ok(html.includes('height="180"'));
  assert.doesNotMatch(html, /caption(Spacing)?=/);
});

test("styles captions with the theme and centers them under the image", () => {
  for (const [name, theme] of Object.entries(themes)) {
    const { captionStyle, figureStyle } = renderParts(
      {
        ...baseProps,
        caption: "Source: giphy.com",
      },
      theme,
    );

    assert.equal(figureStyle.display, "inline-flex", name);
    assert.equal(figureStyle["flex-direction"], "column", name);
    assert.equal(figureStyle["align-items"], "center", name);
    assert.equal(figureStyle["max-width"], "100%", name);
    assert.equal(figureStyle.margin, "0", name);
    assert.equal(captionStyle["margin-top"], theme.gap.small, name);
    assert.equal(captionStyle.color, theme.colors.text.light, name);
    assert.equal(
      captionStyle["font-family"].replace(/\s+/g, ""),
      theme.family.primary.replace(/\s+/g, ""),
      name,
    );
    assert.equal(captionStyle["font-size"], theme.size.small, name);
    assert.equal(captionStyle["line-height"], "1.25", name);
    assert.equal(captionStyle["text-align"], "center", name);
  }

  assert.notEqual(
    themes.dark.colors.text.light,
    themes.light.colors.text.light,
  );
});

test("supports numeric, string, zero and default caption spacing", () => {
  const cases = [
    { captionSpacing: 20, expected: "20px" },
    { captionSpacing: "1.5rem", expected: "1.5rem" },
    { captionSpacing: 0, expected: "0px" },
    { expected: themes.dark.gap.small },
  ];

  for (const { captionSpacing, expected } of cases) {
    const { captionStyle, html } = renderParts({
      ...baseProps,
      caption: "Spaced caption",
      captionSpacing,
    });

    assert.equal(captionStyle["margin-top"], expected);
    assert.doesNotMatch(html, /captionSpacing/);
  }
});

test("renders custom caption content without dropping its props", () => {
  const caption = React.createElement(
    "a",
    {
      "data-caption-link": "true",
      href: "https://giphy.com",
      style: { color: "rgb(10, 20, 30)" },
    },
    "Source: giphy.com",
  );
  const { html } = renderImage({ ...baseProps, caption });

  assert.match(html, /<figcaption\b[^>]*><a\b/);
  assert.ok(html.includes('href="https://giphy.com"'));
  assert.ok(html.includes('data-caption-link="true"'));
  assert.match(html, /style="color:rgb\(10, 20, 30\)"/);
  assert.ok(html.includes(">Source: giphy.com</a></figcaption></figure>"));
});

test("keeps borders, sizing and object-fit on the image, not the caption", () => {
  const { captionStyle, figureStyle, imgStyle } = renderParts({
    ...baseProps,
    bc: "dark",
    br: "square",
    bw: 2,
    caption: "Captioned",
    height: 309,
    objectFit: "cover",
    width: 540,
  });

  assert.equal(imgStyle.width, "540px");
  assert.equal(imgStyle.height, "309px");
  assert.equal(imgStyle["object-fit"], "cover");
  assert.equal(imgStyle["border-width"], "2px");
  assert.equal(imgStyle["border-style"], "solid");
  assert.equal(imgStyle["border-color"], themes.dark.colors.layout.dark);
  assert.equal(imgStyle["border-radius"], themes.dark.radius.square);

  for (const style of [figureStyle, captionStyle]) {
    for (const property of IMAGE_STYLES) {
      assert.equal(style[property], undefined, property);
    }
  }
});

test("keeps responsive image props working with captions", () => {
  const { figureStyle, imgStyle } = renderParts({
    ...baseProps,
    caption: "Responsive",
    height: "auto",
    maxW: "100%",
    objectFit: "cover",
    width: "100%",
  });

  assert.equal(imgStyle.width, "100%");
  assert.equal(imgStyle.height, "auto");
  assert.equal(imgStyle["max-width"], "100%");
  assert.equal(imgStyle["object-fit"], "cover");
  assert.equal(figureStyle["max-width"], "100%");
  assert.equal(figureStyle.display, "inline-flex");
});
