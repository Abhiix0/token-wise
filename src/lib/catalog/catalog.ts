import openai from "./data/openai.json";
import anthropic from "./data/anthropic.json";
import google from "./data/google.json";
import mistral from "./data/mistral.json";
import deepseek from "./data/deepseek.json";
import groq from "./data/groq.json";
import sources from "./data/sources.json";
import { catalogSchema } from "./schema";

export const catalog = catalogSchema.parse({
  version: "2026-12-19.3",
  models: [...openai, ...anthropic, ...google, ...mistral, ...deepseek, ...groq],
  sources,
});
