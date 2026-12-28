import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const source = await readFile(new URL("../../app/www/ai/hasale-ai-core.js", import.meta.url), "utf8");
const sandbox = { window: {}, Intl, Date };
vm.runInNewContext(source, sandbox, { filename: "hasale-ai-core.js" });
const core = sandbox.window.HASALE_AI_CORE;
const today = new Date();
const date = [today.getFullYear(), String(today.getMonth()+1).padStart(2,"0"), String(today.getDate()).padStart(2,"0")].join("-");

test("analytics uses HASALE stock function and subtracts returns by processing date", () => {
  const data = {
    products: [{ id: "p1", name: "Laptop", cost: 100, price: 200, unit: "Cái" }, { id: "p2", name: "Mouse", cost: 10, price: 20, unit: "Cái" }],
    sales: [{ id: "s1", date, total: 400, items: [{ pid: "p1", qty: 2, price: 200 }] }],
    returns: [{ id: "r1", saleId: "s1", date, decision: "accepted", total: 50 }],
    purchases: [], customers: []
  };
  const result = core.analyze(data, id => id === "p1" ? 5 : 0);
  assert.equal(result.summary.sales.currentRevenue, 350);
  assert.equal(result.summary.sales.estimatedGrossProfit, 150);
  assert.equal(result.inventory.find(x => x.id === "p1").stock, 5);
  assert.equal(result.summary.inventory.outOfStock, 1);
  assert.ok(result.risks.some(x => x.code === "out_of_stock"));
});

test("local assistant provides a useful offline inventory answer", () => {
  const result = core.analyze({ products: [{ id: "p1", name: "Laptop", unit: "Cái" }], sales: [], purchases: [], returns: [], customers: [] }, () => 0);
  assert.match(core.localAnswer("Kiểm tra tồn kho", result), /Laptop/);
});

test("local analytics never mutates the input database", () => {
  const data = { products: [{ id: "p1", name: "Laptop" }], sales: [], purchases: [], returns: [], customers: [] };
  const before = JSON.stringify(data);
  core.analyze(data, () => 2);
  assert.equal(JSON.stringify(data), before);
});
