require("./register-ts.cjs");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { products } = require("../src/lib/products.ts");
const { default: sitemap } = require("../src/app/sitemap.ts");
const { homeSchema } = require("../src/lib/seo.ts");
const { publicAgentTools, runPublicAgentTool } = require("../src/lib/agent-catalogue.ts");
const { registerPublicBrowserTools } = require("../src/lib/webmcp.ts");
const { publicPaths, publicPage } = require("../src/lib/site-paths.ts");
const { pageMarkdown, llmsText } = require("../src/lib/markdown.ts");
const { wantsMarkdown } = require("../src/lib/negotiation.ts");
const { serveMcp } = require("../src/lib/mcp-server.ts");
const { mcpServerCard, legacyMcpCard } = require("../src/lib/mcp-card.ts");

test("removed pricing routes and data stay out of public discovery", async () => {
  const config = await require("../next.config.js")(require("next/constants").PHASE_PRODUCTION_SERVER);
  const redirects = await config.redirects();
  assert(!redirects.some(({ source }) => source === "/pricing"));
  assert.equal(publicPage("/pricing"), null);
  assert.doesNotMatch(JSON.stringify(sitemap()), /\/pricing/);
  assert.doesNotMatch(llmsText(), /\/pricing|reseller prices|XAF/i);
  for (const language of ["fr", "en"]) {
    assert.equal(publicPage(`/${language}/pricing`), null);
    assert.equal(pageMarkdown(language, "/pricing"), null);
    assert.doesNotMatch(JSON.stringify(homeSchema(language, "YOLA", "")), /\/pricing/);
    const company = runPublicAgentTool("get_company_information", { language });
    assert.equal(company.links.professionals, `https://soeicam.com/${language}/professionals`);
    assert.doesNotMatch(JSON.stringify(company.links), /\/pricing/);
    const catalogue = runPublicAgentTool("search_yola_products", { language });
    assert.equal(catalogue.products.length, products.length);
    assert.doesNotMatch(JSON.stringify(catalogue), /pricing|supplyPrice|recommendedSellingPrice|XAF/);
    const pack = pageMarkdown(language, "/products/stirred-nature-10kg");
    assert(pack.includes(`/${language}/contact?product=stirred-nature-10kg&type=foodservice`));
  }
  assert.throws(() => runPublicAgentTool("get_yola_reseller_prices", {}), /Unknown public tool/);
});

test("Markdown negotiation respects q=0, preference and explicit media types", () => {
  for (const accept of [null, "*/*", "text/html", "text/markdown;q=0", "text/html,text/markdown;q=0.2", "text/markdown;q=bad"]) assert.equal(wantsMarkdown(accept), false, accept);
  for (const accept of ["text/markdown", "text/markdown; charset=utf-8", "text/html;q=0.2,text/markdown;q=0.9", "TEXT/MARKDOWN"]) assert.equal(wantsMarkdown(accept), true, accept);
});

test("every public page has bilingual Markdown with the HTML canonical and useful links", () => {
  for (const language of ["fr", "en"]) for (const path of publicPaths()) {
    const markdown = pageMarkdown(language, path);
    assert(markdown.startsWith("# "));
    assert(markdown.includes(`https://soeicam.com/${language}${path === "/" ? "" : path}`));
    assert(markdown.includes("info@soeicam.com"));
    assert(markdown.includes(`/${language}/terms`));
    assert(!markdown.includes("undefined"));
    assert.doesNotMatch(markdown, /\/pricing|XAF|FCFA/);
  }
  assert.equal(pageMarkdown("fr", "/api/enquiries"), null);
  assert.equal(pageMarkdown("fr", "/products/missing"), null);
  assert(llmsText().includes("/markdown/fr/products/stirred-nature-250g"));
});

test("public agent tools return only catalogue data and validate all inputs", () => {
  assert.deepEqual(publicAgentTools.map(({ name }) => name), ["get_company_information", "search_yola_products"]);
  assert.equal(runPublicAgentTool("search_yola_products", {}).total, 22);
  const result = runPublicAgentTool("search_yola_products", { query: "Yola Fraise", category: "stirred", size: "250g" });
  assert.equal(result.total, 1);
  assert.equal(result.products[0].name, "Yola Fraise 250g");
  for (const input of [null, [], { limit: 0 }, { limit: 500 }, { category: "private" }, { query: "a".repeat(81) }, { email: "private@example.test" }, JSON.parse('{"__proto__":{}}')]) assert.throws(() => runPublicAgentTool("search_yola_products", input));
  assert.throws(() => runPublicAgentTool("submit_order", {}));
  assert.throws(() => runPublicAgentTool("send_email", {}));
  const text = JSON.stringify(runPublicAgentTool("get_company_information", {}));
  assert(!/SMTP_PASSWORD|accessToken|customers|rccm|NIU/.test(text));
});

test("WebMCP registration supplies real read-only callbacks and cleans up", async () => {
  const calls = [];
  const removed = [];
  const cleanup = registerPublicBrowserTools({ registerTool: (tool, options) => calls.push({ tool, options }), unregisterTool: (name) => removed.push(name) }, "en");
  assert.equal(calls.length, publicAgentTools.length);
  assert(calls.every(({ tool }) => tool.annotations.readOnlyHint && tool.inputSchema.additionalProperties === false));
  const reply = await calls.find(({ tool }) => tool.name === "search_yola_products").tool.execute({ category: "stirred", size: "250g" });
  assert.equal(reply.structuredContent.products.length, 3);
  assert.equal(reply.structuredContent.products[0].name, "Yola Natural 250g");
  cleanup();
  assert.deepEqual(removed, publicAgentTools.map(({ name }) => name));
  assert(calls.every(({ options }) => options.signal.aborted));
});

async function rpc(method, params = {}, { modern = false, host = "localhost:3010", origin, textBody } = {}) {
  const headers = { host, "content-type": "application/json", accept: "application/json, text/event-stream" };
  if (origin) headers.origin = origin;
  if (modern) {
    headers["MCP-Protocol-Version"] = "2026-07-28";
    headers["Mcp-Method"] = method;
    if (params.name || params.uri) headers["Mcp-Name"] = params.name || params.uri;
    params = { ...params, _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientInfo": { name: "soeicam-test", version: "1.0.0" }, "io.modelcontextprotocol/clientCapabilities": {} } };
  }
  const response = await serveMcp(new Request("http://localhost:3010/mcp", { method: "POST", headers, body: textBody || JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }));
  const text = await response.text();
  const data = text.startsWith("event:") ? JSON.parse(text.split("\n").find((line) => line.startsWith("data: ")).slice(6)) : JSON.parse(text);
  return { response, data };
}

test("MCP discovery is backed by a working legacy and modern SDK endpoint", async () => {
  const init = await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "test", version: "1.0.0" } });
  assert.equal(init.response.status, 200);
  assert.equal(init.data.result.serverInfo.name, mcpServerCard.name);
  assert(init.data.result.capabilities.tools && init.data.result.capabilities.resources);
  assert.equal(legacyMcpCard.transport.endpoint, "https://soeicam.com/mcp");
  for (const modern of [false, true]) {
    const listed = await rpc("tools/list", {}, { modern });
    assert.equal(listed.response.status, 200, JSON.stringify(listed.data));
    assert.deepEqual(listed.data.result.tools.map(({ name }) => name).sort(), ["get_company_information", "search_yola_products"]);
    const removed = await rpc("tools/call", { name: "get_yola_reseller_prices", arguments: {} }, { modern });
    assert(removed.data.error || removed.data.result.isError);
    const called = await rpc("tools/call", { name: "search_yola_products", arguments: { category: "stirred", size: "250g" } }, { modern });
    assert.equal(called.response.status, 200, JSON.stringify(called.data));
    const result = called.data.result.structuredContent || JSON.parse(called.data.result.content[0].text);
    assert.equal(result.products.length, 3);
    assert.doesNotMatch(JSON.stringify(result), /pricing|supplyPrice|recommendedSellingPrice|XAF/);
    const resources = await rpc("resources/list", {}, { modern });
    assert.equal(resources.response.status, 200);
    assert.equal(resources.data.result.resources.length, 2);
    const guide = await rpc("resources/read", { uri: "https://soeicam.com/llms.txt" }, { modern });
    assert.equal(guide.response.status, 200, JSON.stringify(guide.data));
    assert(guide.data.result.contents[0].text.includes("/fr/professionals"));
    assert(!guide.data.result.contents[0].text.includes("/pricing"));
    const card = await rpc("resources/read", { uri: "mcp://server-card.json" }, { modern });
    assert.equal(JSON.parse(card.data.result.contents[0].text).remotes[0].url, "https://soeicam.com/mcp");
  }
  for (const version of ["2025-03-26", "2025-06-18"]) {
    const initialized = await rpc("initialize", { protocolVersion: version, capabilities: {}, clientInfo: { name: "compatibility-test", version: "1.0.0" } });
    assert.equal(initialized.data.result.protocolVersion, version);
  }
});

test("MCP denies hostile origins, DNS rebinding hosts, oversized and invalid tool input", async () => {
  assert.equal((await rpc("tools/list", {}, { host: "attacker.example" })).response.status, 403);
  assert.equal((await rpc("tools/list", {}, { origin: "https://attacker.example" })).response.status, 403);
  assert.equal((await rpc("tools/list", {}, { origin: "https://soeicam.com" })).response.status, 200);
  assert.equal((await rpc("tools/list", {}, { textBody: "a".repeat(33000) })).response.status, 413);
  const invalid = await rpc("tools/call", { name: "search_yola_products", arguments: { limit: 9999 } });
  assert(invalid.data.error || invalid.data.result.isError);
  const unknown = await rpc("tools/call", { name: "submit_order", arguments: {} });
  assert(unknown.data.error || unknown.data.result.isError);
});
