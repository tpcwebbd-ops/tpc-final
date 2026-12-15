// Keep the supplied standalone design CSS from styling the site's shared layout.
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import selectors from "postcss-selector-parser";

const directory = path.join(process.cwd(), "public", "homepage-redesign");
for (const name of ["style", "brand", "hero", "deck", "teaching", "journey"]) {
  const root = postcss.parse(fs.readFileSync(path.join(directory, `${name}.css`), "utf8"));
  root.walkRules((rule) => {
    if (rule.parent.type === "atrule" && /keyframes$/i.test(rule.parent.name)) return;
    rule.selector = selectors((list) => {
      list.each((selector) => {
        const first = selector.first;
        // Document-level scrolling belongs to the shared layout.
        if (first?.type === "tag" && first.value === "html") {
          selector.remove();
          return;
        }
        if ((first?.type === "pseudo" && first.value === ":root") ||
            (first?.type === "tag" && first.value === "body") ||
            (first?.type === "class" && first.value === "front")) {
          first.replaceWith(selectors.className({ value: "home-redesign" }));
          return;
        }
        selector.prepend(selectors.combinator({ value: " " }));
        selector.prepend(selectors.pseudo({ value: ":where", nodes: [selectors.selector({ nodes: [selectors.className({ value: "home-redesign" })] })] }));
      });
    }).processSync(rule.selector);
    if (!rule.selector.trim()) rule.remove();
  });
  fs.writeFileSync(path.join(directory, `${name}.scoped.css`), root.toString());
}
