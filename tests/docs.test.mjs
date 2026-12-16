import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import navigation from "../docs/navigation.json" with { type: "json" };
import sources from "../docs/diagram-sources.json" with { type: "json" };
import recipes from "../docs/recipes.json" with { type: "json" };
import variants from "../docs/looks.json" with { type: "json" };
import { choices, resolveOptions } from "../scripts/diagram-options.mjs";
import { sourceError } from "../src/plantuml/source.ts";

const read = (file) => readFileSync(file, "utf8").replaceAll("\r", "");
const docs = new Map(
  navigation.pages.map(({ file }) => [file, read("docs/" + file)]),
);
const cli = (...args) =>
  execFileSync(process.execPath, ["scripts/render-diagram.mjs", ...args], {
    encoding: "utf8",
  });
test("published pages have metadata, local targets and valid examples", () => {
  assert.equal(docs.size, navigation.pages.length);
  assert.equal(new Set(navigation.pages.map((p) => p.slug)).size, docs.size);
  for (const { file, slug, group, title } of navigation.pages) {
    assert.ok(group);
    assert.equal(file, slug + ".md");
    const text = docs.get(file);
    assert.ok(text.includes("# " + title + "\n"), file);
    assert.match(text, /^updated: \d{4}-\d{2}-\d{2}$/m);
    assert.match(text, /^status: published$/m);
    for (const [, target] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (target.startsWith("https://") || target === "/") continue;
      if (target.startsWith("/"))
        assert.ok(existsSync("web/public" + target), file + " → " + target);
      else {
        const [path, id] = target.split("#");
        const page = docs.get(path || file);
        assert.ok(page, file + " → " + target);
        if (id)
          assert.ok(
            [...page.matchAll(/^#{2,3} (.+)$/gm)].some(
              (m) =>
                m[1]
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "") === id,
            ),
            target,
          );
      }
    }
    for (const [, source] of text.matchAll(/```plantuml\n([\s\S]*?)\n```/g))
      assert.equal(sourceError(source), undefined, file);
    for (const [, json] of text.matchAll(/```json\n([\s\S]*?)\n```/g))
      JSON.parse(json);
  }
});
test("all documented flag headings and allowed values track CLI discovery", () => {
  const text = docs.get("cli.md");
  const flags = new Set(cli("--help").match(/--[a-z][a-z-]*/g));
  assert.deepEqual(
    new Set([...text.matchAll(/^### (--[a-z-]+)$/gm)].map((m) => m[1])),
    flags,
  );
  const catalog = JSON.parse(cli("--list-options", "--json")).options;
  assert.deepEqual(catalog, choices);
  for (const [key, values] of Object.entries(catalog)) {
    if (!Array.isArray(values) || ["colors", "roles"].includes(key)) continue;
    const flag = key === "presets" ? "preset" : key;
    const section = text.split("### --" + flag + "\n")[1].split("\n##")[0];
    for (const value of values)
      assert.ok(section.includes("`" + value + "`"), flag + " " + value);
  }
});
test("published samples match checked-in UML, style options and PNG assets", () => {
  const check = (name) =>
    assert.equal(
      readFileSync("web/public/diagrams/" + name + ".png").toString(
        "ascii",
        1,
        4,
      ),
      "PNG",
      name,
    );
  for (const [name, path] of Object.entries({ ...sources, ...recipes })) {
    const recipe = Object.hasOwn(recipes, name);
    const source = read(path + (recipe ? "" : ".puml")).trim();
    const page = docs.get(name.replace(/-detail$/, "") + ".md");
    assert.ok(page.includes(source), path);
    check((recipe ? "recipe-" : "") + name);
  }
  for (const look of choices.visual) check(look);
  for (const scheme of choices.scheme) check("palette-" + scheme);
  for (const [id, args] of Object.entries(variants)) {
    check("orders-" + id);
    const values = {};
    for (let i = 0; i < args.length; i++) {
      const key = args[i].slice(2);
      const value =
        args[i + 1] && !args[i + 1].startsWith("--") ? args[++i] : true;
      values[key] = key.startsWith("role-") ? [value] : value;
    }
    resolveOptions(values);
  }
});
test("agent client detects stale files and cache walkthrough reproduces counts", () => {
  const run = (file) =>
    execFileSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        docs.get(file).split("```js\n")[1].split("```")[0],
      ],
      { encoding: "utf8", timeout: 45000 },
    ).trim();
  assert.match(run("automation.md"), /orders\.png$/);
  assert.deepEqual(run("caching.md").split(/\r?\n/), [
    "false 1 1",
    "true 1 1",
    "true 1 2",
    "false 2 3",
    "false 3 4",
  ]);
});
