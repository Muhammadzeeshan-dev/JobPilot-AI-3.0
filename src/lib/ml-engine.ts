import { z } from "zod";

const responseSchema = z.object({
  modelVersion: z.string(),
  corpusFingerprint: z.string(),
  status: z.enum(["ok", "no_jobs", "insufficient_text", "no_job_text", "no_vocabulary_overlap"]),
  results: z.array(z.object({ jobId: z.string(), similarity: z.number().min(0).max(1), sharedTerms: z.array(z.string()).max(5) })).max(100),
});

export type TfidfJobInput = {
  id: string;
  title: string;
  description: string | null;
  requiredSkills: string[];
  preferredSkills: string[];
};

export type TfidfJobResult = { similarityPercent: number; sharedTerms: string[]; modelVersion: string };

function configuredLocalUrl(): string | null {
  const configured = process.env.JOBPILOT_ML_ENGINE_URL;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    if (url.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** Calls only a loopback engine. Candidate text is never sent to a remote host. */
export async function rankWithLocalTfidf(candidateText: string, jobs: TfidfJobInput[]) {
  const baseUrl = configuredLocalUrl();
  if (!baseUrl || !candidateText.trim() || jobs.length === 0) return null;
  try {
    const response = await fetch(`${baseUrl}/rank`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ candidateText: candidateText.slice(0, 30_000), jobs: jobs.slice(0, 100) }),
      cache: "no-store",
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) return null;
    const parsed = responseSchema.safeParse(await response.json());
    if (!parsed.success || parsed.data.status !== "ok") return null;
    return new Map<string, TfidfJobResult>(parsed.data.results.map((result) => [result.jobId, {
      similarityPercent: Math.round(result.similarity * 100),
      sharedTerms: result.sharedTerms,
      modelVersion: parsed.data.modelVersion,
    }]));
  } catch {
    return null;
  }
}
