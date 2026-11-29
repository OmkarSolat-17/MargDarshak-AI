import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile } from "@/lib/db";
import { applyEvidence, emptyProfile } from "@/lib/profile";
import { extractProfileHints, extractSkills } from "@/lib/ai/extract";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Pull text out of an uploaded file. PDFs go through unpdf (pdf.js). */
async function textFromFile(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const name = file.name.toLowerCase();

  if (name.endsWith(".pdf") || file.type === "application/pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(buf);
    const { text } = await extractText(pdf, { mergePages: true });
    return Array.isArray(text) ? text.join("\n") : text;
  }

  return new TextDecoder().decode(buf);
}

export async function POST(req: NextRequest) {
  const contentType = req.headers.get("content-type") ?? "";
  let text = "";
  let sourceLabel = "pasted text";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    if (file instanceof File) {
      text = await textFromFile(file);
      sourceLabel = file.name;
    }
    const pasted = form.get("text");
    if (typeof pasted === "string" && pasted.trim()) text = `${text}\n${pasted}`;
  } else {
    const body = (await req.json()) as { text?: string };
    text = body.text ?? "";
  }

  text = text.replace(/\u0000/g, "").trim();

  return withSession(req, ({ userId }) => {
    if (text.length < 40) {
      return {
        ok: false,
        error: "That's too short to analyse. Paste at least a few lines of your resume, or upload the file.",
      };
    }

    const report = extractSkills(text, { semantic: true });
    const hints = extractProfileHints(text);

    let profile = getProfile(userId) ?? emptyProfile(userId);
    profile = applyEvidence(
      profile,
      report.evidence.map((e) => ({
        skillId: e.skillId,
        level: e.level,
        confidence: e.confidence,
        source: "resume" as const,
        snippet: e.snippet,
      })),
    );

    profile = {
      ...profile,
      name: profile.name || hints.name || "",
      email: profile.email || hints.email,
      githubUsername: profile.githubUsername || hints.github,
      resumeText: text.slice(0, 20_000),
      education: {
        ...profile.education,
        degree: hints.degree ?? profile.education.degree,
        branch: hints.branch ?? profile.education.branch,
        gradYear: hints.gradYear ?? profile.education.gradYear,
        institute: hints.institute ?? profile.education.institute,
        cgpa: hints.cgpa ?? profile.education.cgpa,
      },
    };

    saveProfile(profile);

    return {
      ok: true,
      source: sourceLabel,
      chars: text.length,
      stats: {
        sentences: report.sentences,
        lexicalHits: report.lexicalHits,
        semanticHits: report.semanticHits,
      },
      hints,
      evidence: report.evidence.slice(0, 40),
      unmatched: report.unmatchedHighlights,
      profile,
    };
  });
}
