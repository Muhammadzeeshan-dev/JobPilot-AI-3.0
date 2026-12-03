const appBase = process.env.JOBPILOT_APP_URL ?? "http://127.0.0.1:3010";
const mlBase = process.env.JOBPILOT_ML_ENGINE_URL ?? "http://127.0.0.1:8020";

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
  return response.json();
}

const home = await fetch(appBase, { signal: AbortSignal.timeout(10_000) });
if (!home.ok) throw new Error(`Web app returned HTTP ${home.status}`);
for (const [name, expected] of [
  ["x-content-type-options", "nosniff"],
  ["x-frame-options", "DENY"],
  ["referrer-policy", "strict-origin-when-cross-origin"],
  ["permissions-policy", "camera=(), microphone=(), geolocation=()"],
]) {
  if (home.headers.get(name) !== expected) {
    throw new Error(`Missing or incorrect security header ${name}.`);
  }
}
const jobs = await getJson(`${appBase}/api/jobs`);
if (!jobs.ok || !Array.isArray(jobs.data) || jobs.data.length === 0) {
  throw new Error("Jobs API did not return any job records.");
}

const health = await getJson(`${mlBase}/health`);
if (!health.ok || health.modelVersion !== "tfidf-cosine-v2") {
  throw new Error("Local NLP service health response is not recognized.");
}
const ranking = await fetch(`${mlBase}/rank`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    candidateText: "Frontend engineer with React TypeScript and Node.js experience",
    jobs: [
      { id: "frontend", title: "Frontend Developer", description: "Build React applications with TypeScript and Node.js APIs", requiredSkills: ["React", "TypeScript"] },
      { id: "accounting", title: "Accountant", description: "Prepare tax filings and financial reconciliations", requiredSkills: ["Accounting"] },
    ],
  }),
  signal: AbortSignal.timeout(10_000),
});
if (!ranking.ok) throw new Error(`Local ranking returned HTTP ${ranking.status}`);
const ranked = await ranking.json();
if (ranked.status !== "ok" || ranked.results[0]?.jobId !== "frontend" || ranked.results[0]?.similarity <= ranked.results[1]?.similarity) {
  throw new Error("Local ranking did not order the obvious text match first.");
}

console.log(`PASS web home: ${home.status}`);
console.log("PASS browser security headers: 4 configured");
console.log(`PASS jobs API: ${jobs.data.length} jobs returned (demo catalog)`);
console.log(`PASS local NLP service: ${health.modelVersion}`);
console.log(`PASS ranking smoke: frontend ${ranked.results[0].similarity} > accounting ${ranked.results[1].similarity}`);
