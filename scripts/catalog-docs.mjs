import { readFileSync, writeFileSync } from "node:fs";
import { catalogSchema, providerIds } from "../src/lib/catalog/schema.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const data = (file) => JSON.parse(read(`../src/lib/catalog/data/${file}.json`));
const models = providerIds.flatMap(data);
const catalog = catalogSchema.parse({ version: models[0].version, models, sources: data("sources") });
const names = ["OpenAI", "Anthropic", "Google Gemini", "Mistral", "DeepSeek", "Groq (hosted open-weight)"];
const tasks = {
  chat: "Chat", extraction: "Classification and extraction", summarization: "Summarization",
  code: "Code generation", rag: "RAG and question answering", agentic: "Agentic and multi-step",
};

const cite = (ids) => ids.map((id) => {
  const source = catalog.sources.find((entry) => entry.id === id);
  return `[${id}](${source.url})`;
}).join(", ");

function describeCondition(condition) {
  if (condition.kind === "all") return "standard";
  if (condition.kind === "schedule") return `${condition.period} hours`;
  return `input ${condition.kind === "input-at-most" ? "≤" : ">"} ${condition.tokens.toLocaleString("en-US")} tokens`;
}

const dollars = (value) => "$" + value;
const pair = ({ input, output }) => `input ${dollars(input)} / output ${dollars(output)}`;
const writes = (rates = []) => rates.map(({ ttlMinutes, price }) => `, ${ttlMinutes}-minute write ${dollars(price)}`).join("");
const storage = (rate) => rate === undefined ? "" : `, storage ${dollars(rate)} per million token-hours`;

function rateLine({ condition, input, output, cache, batch }) {
  const parts = [`Standard ${pair({ input, output })}`];
  if (cache) parts.push(`cached input ${dollars(cache.read)}${writes(cache.writes)}${storage(cache.storagePerMillionTokenHours)}`);
  if (batch) {
    const cached = batch.cachedInput === undefined ? "" : `, cached input ${dollars(batch.cachedInput)}`;
    parts.push(`batch ${pair(batch)}${cached}${writes(batch.cacheWrites)}${storage(batch.storagePerMillionTokenHours)}`);
  }
  return `- ${describeCondition(condition)} — ${parts.join(". ")}.`;
}

const limit = (value) => value === null ? "unverified" : value.toLocaleString("en-US");
const support = (value) => value === null ? "unverified" : value ? "supported" : "unsupported";
const pricing = [
  `Catalog **${catalog.version}**. All token prices below use **USD per million tokens**, except where storage explicitly uses million token-hours.`,
  ...providerIds.map((provider, index) => [
    `## ${names[index]}`,
    ...catalog.models.filter((model) => model.provider === provider).map((model) => [
      `### ${model.name}`,
      `Catalog ID \`${model.id}\` · API ID \`${model.apiId}\` · Developer ${model.developer} · ${model.availability} · Product tier ${model.productTier} · Checked ${model.checkedAt}`,
      `Token limits — context ${limit(model.capabilities.context)} (${model.capabilities.contextKind}), input ${limit(model.capabilities.maxInput)}, output ${limit(model.capabilities.maxOutput)}. Vision ${support(model.capabilities.vision)}, tools ${support(model.capabilities.tools)}, structured output ${support(model.capabilities.structuredOutput)}. Reasoning billing: ${model.capabilities.reasoningBilling}. ${model.capabilities.restrictions}`,
      model.pricing.mode === "unknown" ? model.pricing.reason : [
        model.pricing.conditions,
        ...model.pricing.bands.map(rateLine),
      ].join("\n\n"),
      `Price sources — ${cite(model.pricing.sources)}. Limits and capabilities — ${cite(model.capabilities.sources)}.`,
      model.caching.status === "supported"
        ? `Cache — ${model.caching.minimumPrefix === null ? "Exact minimum unverified." : `Minimum ${model.caching.minimumPrefix.toLocaleString("en-US")} tokens.`} ${model.caching.retention} ${model.caching.restrictions} ${cite(model.caching.sources)}.`
        : `Cache ${model.caching.status} — ${model.caching.reason} ${cite(model.caching.sources)}.`,
      model.batch.status === "supported"
        ? `Batch — ${model.batch.windowHours ?? "Unverified"}-hour window. Cache compatibility ${model.batch.cacheCompatibility}. ${model.batch.restrictions} ${cite(model.batch.sources)}.`
        : `Batch ${model.batch.status} — ${model.batch.reason} ${cite(model.batch.sources)}.`,
      ...model.caveats,
    ].join("\n\n")),
  ].join("\n\n")),
  "## Source register",
  ...catalog.sources.map((source) => [
    `- \`${source.id}\` · ${names[providerIds.indexOf(source.provider)]} · [${source.title}](${source.url}) · Checked ${source.checkedAt}.`,
    `  Models: ${source.models.map((model) => "\`" + model + "\`").join(", ")}.`,
    `  Claims: ${source.claims} Limitations: ${source.limitations}`,
  ].join("\n")),
].join("\n\n");

const tiers = [`Catalog **${catalog.version}**.`, ...Object.entries(tasks).map(([task, label]) => {
  const rows = catalog.models.filter((model) => model.quality[task].tier !== "unknown");
  return [
    `## ${label}`,
    ...rows.map((model) => {
      const quality = model.quality[task];
      return `- **${model.name}** (\`${model.id}\`) — **${quality.tier}**. ${quality.rationale} Evidence type: ${quality.evidence}. ${quality.limitations} ${cite(quality.sources)}.`;
    }),
    rows.length ? "Other models have unknown quality for this task." : "All current catalog entries have unknown quality for this task.",
  ].join("\n\n");
})].join("\n\n");

for (const [name, generated] of [["PRICING_SOURCES.md", pricing], ["MODEL_TIERS.md", tiers]]) {
  const file = `../${name}`;
  const document = read(file);
  const marker = "<!-- Generated from validated catalog data -->";
  const end = "<!-- End generated catalog data -->";
  const startIndex = document.indexOf(marker);
  const endIndex = document.indexOf(end);
  if (startIndex < 0 || endIndex <= startIndex) throw new Error(`Missing generated markers in ${name}`);
  const expected = document.slice(0, startIndex) + marker + "\n\n" + generated + "\n\n" + document.slice(endIndex);
  if (process.argv.includes("--check")) {
    if (expected !== document) throw new Error(`${name} is out of date. Run node --experimental-strip-types scripts/catalog-docs.mjs.`);
  } else {
    writeFileSync(new URL(file, import.meta.url), expected);
  }
}
