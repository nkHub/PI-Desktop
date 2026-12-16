import assert from "node:assert/strict";
import { register } from "node:module";
import test from "node:test";

register(new URL("./helpers/ts-import-hooks.mjs", import.meta.url));
const {
  clampProjectName,
  defaultProjectName,
  folderNameFromPath,
  projectGroupSaveRenames,
  resolveProjectName,
} = await import("../src/lib/project-name.ts");

test("folderNameFromPath reads the last segment in either slash direction", () => {
  assert.equal(folderNameFromPath("/Users/dev/work/api-server"), "api-server");
  assert.equal(folderNameFromPath("/Users/dev/work/api-server/"), "api-server");
  assert.equal(folderNameFromPath("C:\\work\\api-server"), "api-server");
  assert.equal(folderNameFromPath("api-server"), "api-server");
});

test("defaultProjectName names a local pick after its first folder", () => {
  assert.equal(
    defaultProjectName({
      source: "local",
      folders: ["/Users/dev/work/api-server", "/Users/dev/work/web"],
    }),
    "api-server",
  );
  assert.equal(defaultProjectName({ source: "local", folders: [] }), "");
});

test("defaultProjectName names a git source after its repository", () => {
  assert.equal(
    defaultProjectName({ source: "git", folders: [], repositoryName: "PI-Desktop" }),
    "PI-Desktop",
  );
  assert.equal(
    defaultProjectName({ source: "git", folders: ["/Users/dev/work/api-server"] }),
    "",
  );
});

test("derived names stay inside the name field budget", () => {
  const long = "a".repeat(120);
  assert.equal(clampProjectName(long).length, 80);
  assert.equal(
    defaultProjectName({ source: "local", folders: [`/Users/dev/work/${long}`] }).length,
    80,
  );
  assert.equal(clampProjectName("  spaced  "), "spaced");
  // The name field counts UTF-16 units, so a derived name has to fit that
  // budget too and never end on half a surrogate pair.
  const emoji = clampProjectName("😀".repeat(100));
  assert.equal(emoji.length, 80);
  assert.equal(Array.from(emoji).length, 40);
  assert.equal(clampProjectName(`${"a".repeat(79)}😀`), "a".repeat(79));
});

test("resolveProjectName keeps a typed name and falls back when the field is empty", () => {
  assert.equal(resolveProjectName("My project", "api-server"), "My project");
  assert.equal(resolveProjectName("  api-server  ", "ignored"), "api-server");
  assert.equal(resolveProjectName("", "api-server"), "api-server");
  assert.equal(resolveProjectName("   ", "api-server"), "api-server");
  assert.equal(resolveProjectName("", ""), "");
});

test("saving a group keeps its title on members and gives a detached folder its own name", () => {
  const renames = projectGroupSaveRenames({
    previous: { path: "/w/arg-theme", roots: [{ path: "/w/arg-theme" }] },
    next: {
      name: "shopify",
      primaryPath: "/w/remote-arg-theme",
      roots: [{ path: "/w/remote-arg-theme" }, { path: "/w/remote-arg-assets" }],
    },
    projectMeta: { "/w/arg-theme": { name: "shopify" } },
  });
  assert.deepEqual(renames, [
    // The promoted primary carries the group title in the sidebar.
    { path: "/w/remote-arg-theme", name: "shopify" },
    // The detached folder is its own project again: it must not keep the group name.
    { path: "/w/arg-theme", name: "arg-theme" },
  ]);
});

test("group members follow a rename while an unnamed detached folder is left alone", () => {
  const renames = projectGroupSaveRenames({
    previous: {
      path: "/w/a/",
      roots: [{ path: "/w/a/" }, { path: "/w/b" }, { path: "/w/c" }],
    },
    next: {
      name: "Renamed",
      primaryPath: "/w/b",
      roots: [{ path: "/w/b" }, { path: "/w/a" }],
    },
    projectMeta: { "/w/a": { name: "Old" }, "/w/c": {} },
  });
  assert.deepEqual(renames, [
    { path: "/w/b", name: "Renamed" },
    { path: "/w/a", name: "Renamed" },
  ]);
});

test("a detached folder with a custom name falls back to its folder name", () => {
  const renames = projectGroupSaveRenames({
    previous: {
      path: "/w/old",
      roots: [{ path: "/w/old" }, { path: "/w/extra" }],
    },
    next: { name: "Group", primaryPath: "/w/new", roots: [{ path: "/w/new" }] },
    projectMeta: { "/w/old": { name: "Group" }, "/w/extra": { name: "Side quest" } },
  });
  assert.deepEqual(renames, [
    { path: "/w/new", name: "Group" },
    { path: "/w/old", name: "old" },
    { path: "/w/extra", name: "extra" },
  ]);
});

test("a host-relocated primary is not kept as a detached project name", () => {
  const renames = projectGroupSaveRenames({
    previous: { path: "/w/old", roots: [{ path: "/w/old" }] },
    next: {
      name: "arg-theme",
      primaryPath: "/w/remote-arg-theme",
      roots: [{ path: "/w/remote-arg-theme" }, { path: "/w/assets" }],
    },
    projectMeta: { "/w/old": { name: "arg-theme" } },
    relocatedFrom: "/w/old",
  });
  assert.deepEqual(renames, [{ path: "/w/remote-arg-theme", name: "arg-theme" }]);
});
