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
// Regression: a request target like "//" must not crash the process.
const net = await import("node:net");
const rawStatus = await new Promise((resolve) => {
  const s = net.connect(server.address().port, "localhost", () => s.write("GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n"));
  let d = ""; s.on("data", (c) => (d += c)); s.on("end", () => resolve(d.split(" ")[1]));
});
assert.equal(rawStatus, "400");

const odd = await post({ message: { type: "tool-calls", toolCallList: [
  { id: "f1", name: "business_hours", arguments: {} },
  { id: "f2", function: { name: "check_availability", arguments: "{bad" } },
  { id: "f3", name: "constructor", arguments: {} },
] } });
const oddResults = (await odd.json()).results;
assert.match(oddResults[0].result, /Monday to Friday/);
assert.match(oddResults[1].result, /failed/);
assert.match(oddResults[2].result, /Unknown tool/);
assert.equal((await post(null)).status, 200);
assert.equal((await post({ message: { type: "tool-calls", toolCallList: "x" } })).status, 200);
server.close();
console.log("voice-webhook: all tests passed");
