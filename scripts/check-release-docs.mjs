#!/usr/bin/env node
/**
 * Release preflight: every version surface and release document must describe
 * the same app version before a stable tag is cut.
 *
 * Usage:
 *   node scripts/check-release-docs.mjs             # check against package.json
 *   node scripts/check-release-docs.mjs <version>   # check against an explicit version
 *
 * Checks (D260, docs/spec/06-delivery/06-release-runbook.md section 4.1):
 *   1. Workspace version surfaces agree: every workspace package.json,
 *      [workspace.package] in Cargo.toml, the host-core Cargo.lock entry, and
 *      APP_VERSION in packages/shared/src/protocol.ts.
 *   2. apps/desktop/resources/models.dev/api.json parses as a provider catalog.
 *   3. README.md and README.zh-CN.md declare the current release line
 *      (`<major>.<minor>.x`) in their status section.
 * For a prerelease preview, pass the stable version being previewed so the
 * README check runs against that release line rather than x.y.z-beta.*.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import path from "node:path";
import {
  isModelsDevProviderCatalog,
  resolveReleaseDocumentCheck,
} from "./release-version-check.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (relPath) => readFileSync(path.join(root, relPath), "utf8");
const failures = [];
const fail = (relPath, message) => failures.push(`${relPath}: ${message}`);

const requested = process.argv[2];
if (requested && !/^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/.test(requested)) {
  console.error("Usage: node scripts/check-release-docs.mjs [version]   e.g. 0.11.0");
  process.exit(1);
}

const currentVersion = JSON.parse(read("package.json")).version;
const { documentVersion, surfaceVersion, isPrereleasePreview } = resolveReleaseDocumentCheck(
  currentVersion,
  requested,
);
const releaseLine = `${documentVersion.split(".").slice(0, 2).join(".")}.x`;

if (requested && !isPrereleasePreview && currentVersion !== requested) {
  fail("package.json", `version is ${currentVersion}, expected ${requested}`);
}

// 1. Version surfaces.
const packageFiles = ["package.json", "docs/package.json"];
for (const group of ["apps", "packages"]) {
  for (const dir of readdirSync(path.join(root, group), { withFileTypes: true })) {
    const relPath = path.join(group, dir.name, "package.json");
    if (dir.isDirectory() && existsSync(path.join(root, relPath))) packageFiles.push(relPath);
  }
}
for (const relPath of packageFiles) {
  const found = JSON.parse(read(relPath)).version;
  if (found !== surfaceVersion) fail(relPath, `version is ${found}, expected ${surfaceVersion}`);
}

for (const [relPath, pattern, label] of [
  ["Cargo.toml", /\[workspace\.package\][\s\S]*?\bversion = "([^"]+)"/, "[workspace.package] version"],
  ["Cargo.lock", /name = "host-core"\nversion = "([^"]+)"/, "host-core version"],
  ["packages/shared/src/protocol.ts", /export const APP_VERSION = "([^"]+)"/, "APP_VERSION"],
]) {
  const found = read(relPath).match(pattern)?.[1];
  if (found !== surfaceVersion) {
    fail(relPath, `${label} is ${found ?? "missing"}, expected ${surfaceVersion}`);
  }
}

// 2. Bundled model catalog used by packaged builds.
const modelsCatalogPath = "apps/desktop/resources/models.dev/api.json";
try {
  const catalog = JSON.parse(read(modelsCatalogPath));
  if (!isModelsDevProviderCatalog(catalog)) {
    fail(modelsCatalogPath, "contains no provider model records");
  }
} catch (error) {
  fail(modelsCatalogPath, `could not parse model catalog: ${error.message}`);
}

// 3. Settings-only operation metadata. Runtime chat metadata is supplied by Pi.
const operationMetadataPath = "apps/desktop/electron/main/settings-operation-metadata.json";
try {
  const catalog = JSON.parse(read(operationMetadataPath));
  if (!Array.isArray(catalog) || catalog.length === 0 || catalog.some(model =>
    !model.vendor || !model.id || !model.modalities?.output?.length ||
    (model.modalities.input?.includes("text") && model.modalities.output.every(value => value === "text")) || model.cost || model.api || model.baseUrl || model.auth
  )) fail(operationMetadataPath, "expected display-only non-chat metadata");
} catch (error) {
  fail(operationMetadataPath, `could not parse settings metadata: ${error.message}`);
}

// 4. READMEs declare the current release line.
for (const relPath of ["README.md", "README.zh-CN.md"]) {
  if (!read(relPath).includes(releaseLine)) {
    fail(relPath, `status section does not mention the ${releaseLine} release line`);
  }
}

if (failures.length > 0) {
  console.error(`Release documentation is not aligned with ${documentVersion}:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  console.error("\nSee docs/spec/06-delivery/06-release-runbook.md section 4.1.");
  process.exit(1);
}
const previewNote = isPrereleasePreview ? ` for ${surfaceVersion}` : "";
console.log(`Release documentation is aligned with ${documentVersion}${previewNote} (${releaseLine} line).`);
