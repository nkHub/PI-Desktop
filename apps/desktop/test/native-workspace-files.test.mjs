import assert from "node:assert/strict";
import test from "node:test";
import { register } from "node:module";
register(new URL("./helpers/ts-import-hooks.mjs", import.meta.url));
const { sessionForFiles } = await import("../electron/main/ipc/workspace-file-scope.ts");

test("native file views resolve the sidecar session instead of the selected Desktop workspace", async () => {
  const host = { call: () => assert.fail("native identity reached Desktop storage") };
  const sidecar = { async call(method, input) {
    assert.equal(method, "native.session.get");
    assert.equal(input.id, "native-pi:fixture");
    return { session: { projectPath: "C:/fixture/native-project" } };
  } };
  assert.deepEqual(
    await sessionForFiles(() => host, "native-pi:fixture", () => sidecar),
    { projectPath: "C:/fixture/native-project" },
  );
});

test("unavailable native sources fail closed without Desktop workspace fallback", async () => {
  const host = { call: () => assert.fail("native identity reached Desktop storage") };
  await assert.rejects(sessionForFiles(() => host, "native-pi:missing", () => null), { errorCode: "HOST_UNAVAILABLE" });
  const sidecar = { call: async () => ({ session: null }) };
  await assert.rejects(sessionForFiles(() => host, "native-pi:missing", () => sidecar), { errorCode: "NOT_FOUND" });
});

test("a replaced sidecar cannot publish a stale native file root", async () => {
  let finish;
  const host = { call: () => assert.fail("native identity reached Desktop storage") };
  let sidecar = { call: () => new Promise(resolve => { finish = resolve; }) };
  const pending = sessionForFiles(() => host, "native-pi:fixture", () => sidecar);
  sidecar = null;
  finish({ session: { projectPath: "C:/fixture" } });
  await assert.rejects(pending, { errorCode: "HOST_UNAVAILABLE", message: "session source replaced" });
});
