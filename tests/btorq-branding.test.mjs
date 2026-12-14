import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import ts from "typescript";

// Exercise the same TypeScript helpers used by both client cart views.
function loadHelper(filename, dependencies = {}) {
  const source = readFileSync(new URL(filename, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const compiledModule = { exports: {} };
  const require = (name) => {
    if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
    return dependencies[name];
  };
  new Function("exports", "require", "module", outputText)(compiledModule.exports, require, compiledModule);
  return compiledModule.exports;
}

const names = loadHelper("../lib/battery-product-names.ts");
const { normalizeBatteryProductName } = names;
const { normalizeStoredQuoteItems } = loadHelper("../lib/quote-items.ts", {
  "./battery-product-names": names,
});
const catalog = JSON.parse(readFileSync(new URL("../public/catalog.json", import.meta.url)));
const battery = catalog.products.find((family) => family.id === "battery-torque-guns");

const aliases = [
  ["BT05-350", "BTORQ350"],
  ["BT10-700", "BTORQ700"],
  ["BT15-1000", "BTORQ1100"],
  ["BT15-1100", "BTORQ1100"],
  ["BT20-1500", "BTORQ1500"],
  ["BT30-2200", "BTORQ2200"],
  ["BT40-2900", "BTORQ3000"],
  ["BT40-3000", "BTORQ3000"],
  ["BT50-3600", "BTORQ3600"],
  ["BT60-4400", "BTORQ5000"],
  ["BT60-4500", "BTORQ5000"],
  ["BT80-6000", "BTORQ6000"],
];

test("all published battery models use the approved BTORQ size names", () => {
  assert.deepEqual(battery.models.map(({ model }) => model), [
    "BTORQ350", "BTORQ700", "BTORQ1100", "BTORQ1500", "BTORQ2200",
    "BTORQ3000", "BTORQ3600", "BTORQ5000", "BTORQ6000",
  ]);
  for (const model of battery.models) {
    assert.equal(model.id, model.model.toLowerCase());
    assert.ok(model.displayName.startsWith(`${model.model} `));
  }
  assert.equal(battery.downloads[0].href, "/BTORQ-Series-Cut-Sheet.pdf");
  assert.equal(battery.images[0].src, "/toughtorq-btorq-battery-torque-gun.png");
});

test("bookmarked and earlier cutsheet model names resolve to the same renamed model", () => {
  for (const [oldName, newName] of aliases) {
    assert.equal(normalizeBatteryProductName(oldName), newName);
    assert.equal(normalizeBatteryProductName(oldName.toLowerCase()), newName);
    assert.equal(normalizeBatteryProductName(`ToughTorq ${oldName} tool`), `ToughTorq ${newName} tool`);
  }
  assert.equal(normalizeBatteryProductName("BT Series Digital Battery Torque Gun"), "BTORQ Series Digital Battery Torque Gun");
  assert.equal(normalizeBatteryProductName("BT350"), "BTORQ350");
});

test("normalization preserves current names, other products, and unrecognized model codes", () => {
  for (const name of ["BTORQ350", "BTORQ500", "PT10-700SS", "KAT-3000", "BT500", "BT10-350", "XBT05-350", "BT05-350X", "Hydraulic Hose"]) {
    assert.equal(normalizeBatteryProductName(name), name);
  }
});

test("saved carts retain quantities and custom details while renamed duplicates combine", () => {
  const items = normalizeStoredQuoteItems([
    { product: "Digital Battery Torque Gun", model: "BT15-1100", quantity: 2 },
    { id: "old-id", kind: "Product", name: "Digital Battery Torque Gun", model: "BTORQ1100", quantity: 3 },
    { kind: "Product", name: "BT Series", model: "BT40-3000", details: "Use BT40-3000 with custom arm", quantity: 4 },
    { kind: "Accessory", name: "Hydraulic Hose", details: "20 ft Twin-Line Hose", quantity: 2 },
  ]);
  assert.equal(items.length, 3);
  assert.equal(items[0].model, "BTORQ1100");
  assert.equal(items[0].quantity, 5);
  assert.equal(items[1].name, "BTORQ Series");
  assert.equal(items[1].model, "BTORQ3000");
  assert.equal(items[1].details, "Use BTORQ3000 with custom arm");
  assert.equal(items[1].quantity, 4);
  assert.equal(items[2].details, "20 ft Twin-Line Hose");
  assert.equal(items[2].quantity, 2);
  assert.deepEqual(normalizeStoredQuoteItems(items), items);
});

test("invalid saved entries do not destroy the remaining cart", () => {
  assert.deepEqual(normalizeStoredQuoteItems(null), []);
  const items = normalizeStoredQuoteItems([null, [], "invalid", {}, { model: "BT05-350", quantity: 0 }]);
  assert.equal(items.length, 1);
  assert.equal(items[0].name, "BTORQ350");
  assert.equal(items[0].quantity, 1);
});

test("redundant legacy model fields combine with the equivalent quote URL item", () => {
  const items = normalizeStoredQuoteItems([
    { product: "BT05-350", model: "BT05-350", quantity: 2 },
    { kind: "Product", name: "BTORQ350", quantity: 1 },
  ]);
  assert.equal(items.length, 1);
  assert.equal(items[0].name, "BTORQ350");
  assert.equal(items[0].model, undefined);
  assert.equal(items[0].quantity, 3);
});

test("public catalog excludes supplier provenance and obsolete battery branding", () => {
  const published = JSON.stringify(catalog);
  assert.doesNotMatch(published, /sourceReference|sourceModel|lastVerifiedAt|kashon|ksbew|\bchina\b|\bchinese\b/i);
  assert.doesNotMatch(published, /\bBT[ -]Series\b|\bBT\d{2}-\d+\b|BT-Series-Cut-Sheet|TOUGH-TORQ-BT-GUN/i);
});

test("retired supplier photo files and references are absent from the public catalog", () => {
  const retired = [
    "bolt-tensioner-spring-return.webp", "bolt-tensioner-load-return.webp", "bolt-tensioner-multistage.webp",
    "hydraulic-cylinder-pancake-lock.webp", "hydraulic-cylinder-rsm-low-height.webp",
    "hydraulic-cylinder-ultra-low-height.webp", "hydraulic-cylinder-rcs-low-height.webp",
    "hydraulic-torque-pump-electric.webp", "hydraulic-torque-pump-pneumatic.webp",
    "nut-splitter-heavy-duty.webp", "puller-cross-bearing-set.webp",
    "puller-grip-set.webp", "puller-master-set.webp",
  ];
  const published = JSON.stringify(catalog);
  for (const filename of retired) {
    assert.ok(!published.includes(filename), filename);
    assert.ok(!existsSync(path.join(process.cwd(), "public", filename)), filename);
  }
});
