import assert from "node:assert";
process.env.VOICE_WEBHOOK_SECRET = "s3cret";
const { server, authorized } = await import("./server.js");
await new Promise((r) => server.listen(0, r));
const base = `http://localhost:${server.address().port}`;
const post = (body, headers = { "x-vapi-secret": "s3cret" }) =>
  fetch(`${base}/tools`, { method: "POST", body: JSON.stringify(body), headers });

const call = { message: { type: "tool-calls", toolCallList: [
  { id: "c1", function: { name: "check_availability", arguments: { date: "Monday" } } },
  { id: "c2", function: { name: "nope", arguments: "{}" } },
] } };
const r = await post(call);
assert.equal(r.status, 200);
const { results } = await r.json();
assert.equal(results[0].toolCallId, "c1");
assert.match(results[0].result, /Monday/);
assert.match(results[1].result, /Unknown tool/);
assert.equal((await post(call, { "x-vapi-secret": "wrong" })).status, 401);
assert.equal((await post(call, {})).status, 401);
assert.equal(authorized({ "x-vapi-secret": "x" }, undefined), false);
assert.equal((await post({ message: { type: "status-update" } })).status, 200);
server.close();
console.log("voice-webhook: all tests passed");
