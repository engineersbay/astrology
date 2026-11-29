import assert from "node:assert/strict";
import test from "node:test";
import {
  maskSecret,
  mergeConfigWithSettings,
  publicSettingsView,
  sanitizeSettingsInput,
} from "../../src/settings.js";

const base = {
  astrologyProvider: "mock",
  prokeralaClientId: "env-id",
  prokeralaClientSecret: "env-secret-1234",
  llmProvider: "mock",
  azureOpenAiEndpoint: "https://env.example",
  azureOpenAiApiKey: "env-key-9999",
  azureOpenAiDeployment: "gpt-env",
  azureOpenAiApiVersion: "2024-10-21",
};

test("mergeConfigWithSettings prefers non-empty DB overrides", () => {
  const merged = mergeConfigWithSettings(base, {
    ASTROLOGY_PROVIDER: "prokerala",
    PROKERALA_CLIENT_ID: "db-id",
    PROKERALA_CLIENT_SECRET: "db-secret",
    LLM_PROVIDER: "azure",
  });
  assert.equal(merged.astrologyProvider, "prokerala");
  assert.equal(merged.prokeralaClientId, "db-id");
  assert.equal(merged.prokeralaClientSecret, "db-secret");
  assert.equal(merged.llmProvider, "azure");
  assert.equal(merged.azureOpenAiEndpoint, "https://env.example");
});

test("empty override falls back to env", () => {
  const merged = mergeConfigWithSettings(base, {
    ASTROLOGY_PROVIDER: "  ",
    PROKERALA_CLIENT_ID: "",
  });
  assert.equal(merged.astrologyProvider, "mock");
  assert.equal(merged.prokeralaClientId, "env-id");
});

test("maskSecret and publicSettingsView hide secrets", () => {
  assert.deepEqual(maskSecret(""), { set: false, masked: "", last4: "" });
  assert.equal(maskSecret("abcd").masked, "••••");
  assert.equal(maskSecret("secret9999").masked, "••••9999");

  const view = publicSettingsView(base, {
    PROKERALA_CLIENT_SECRET: "override-secret",
  });
  const secret = view.items.find((i) => i.key === "PROKERALA_CLIENT_SECRET");
  assert.equal(secret.secret, true);
  assert.equal(secret.value, "");
  assert.equal(secret.hasOverride, true);
  assert.match(secret.masked, /••••/);
});

test("sanitizeSettingsInput only keeps known keys", () => {
  const updates = sanitizeSettingsInput({
    ASTROLOGY_PROVIDER: " Prokerala ",
    UNKNOWN: "x",
    AZURE_OPENAI_API_KEY: null,
  });
  assert.equal(updates.ASTROLOGY_PROVIDER, "Prokerala");
  assert.equal(updates.AZURE_OPENAI_API_KEY, "");
  assert.equal(updates.UNKNOWN, undefined);
});
