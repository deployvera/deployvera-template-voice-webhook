// Tool-call server for Vapi voice agents. No dependencies: Node 20+.
// Vapi POSTs { message: { type: "tool-calls", toolCallList: [...] } } and waits for
// { results: [{ toolCallId, result }] } while the caller is on the line, so answer fast.
import http from "node:http";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT || 3000);
const SECRET = process.env.VOICE_WEBHOOK_SECRET;
const MAX_BODY = 1_000_000;

/** Your tools. Each gets the parsed arguments and returns a short string the agent reads out. */
export const tools = {
  async check_availability({ date }) {
    return date ? `We have openings on ${date} at 10:00 and 15:30.` : "Which day would you like?";
  },
  async business_hours() {
    return "We are open Monday to Friday, 9:00 to 18:00.";
  },
};

export function authorized(headers, secret) {
  if (!secret) return false;
  const given = headers["x-vapi-secret"] ?? (headers.authorization ?? "").replace(/^Bearer /, "");
  const a = Buffer.from(String(given));
  const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function runCall(call) {
  const fn = call.function ?? {};
  const tool = tools[fn.name];
  if (!tool) return { toolCallId: call.id, result: `Unknown tool: ${fn.name}` };
  const args = typeof fn.arguments === "string" ? JSON.parse(fn.arguments || "{}") : fn.arguments ?? {};
  try {
    return { toolCallId: call.id, result: await tool(args) };
  } catch (err) {
    console.error("tool failed", fn.name, err);
    return { toolCallId: call.id, result: "Sorry, that lookup failed. Please try again." };
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > MAX_BODY) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function json(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

export const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  if (pathname === "/health") return res.end("ok");
  if (pathname !== "/tools" || req.method !== "POST") return json(res, 404, { error: "not found" });
  if (!authorized(req.headers, SECRET)) return json(res, 401, { error: "unauthorized" });

  let payload;
  try { payload = JSON.parse(await readBody(req)); } catch { return json(res, 400, { error: "invalid JSON" }); }
  const message = payload.message ?? {};
  if (message.type !== "tool-calls") return json(res, 200, {}); // other server events: acknowledge
  const results = await Promise.all((message.toolCallList ?? []).map(runCall));
  json(res, 200, { results });
});

if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (!SECRET) console.warn("VOICE_WEBHOOK_SECRET is not set: every /tools request will be refused.");
  server.listen(PORT, () => console.log(`Voice tool server listening on ${PORT}`));
}
