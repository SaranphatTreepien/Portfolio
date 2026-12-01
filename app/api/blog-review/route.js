// app/api/blog-review/route.js
// Admin only. Sends the post's English writing to a Groq model for feedback.
//   mode "grammar": points at mistakes and explains them, never writes the corrected text.
//                   Score = sentences with no mistake / all sentences (counted here, not guessed by the model).
//   mode "vocab":   suggests stronger words to look up, with Thai meanings.
// Body: { blocks, slug?, mode? } — with a slug, a grammar review is kept in the post's history.

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { textPieces } from "@/lib/blog";
import { addReview } from "@/lib/posts";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
const BATCH = 40; // sentences per request, to stay inside the free tier's token limits
const ISSUE_TYPES = ["grammar", "spelling", "word-choice", "punctuation", "style"];
const SCORED_TYPES = new Set(["grammar", "spelling", "word-choice", "punctuation"]);

const GRAMMAR_PROMPT = `You are an English writing tutor for a Thai learner who writes blog posts about tech events and courses.
You receive numbered sentences. Find real mistakes: grammar (tense, articles, agreement, prepositions, word order, plurals), spelling, wrong word choice, punctuation.
Also note clearly unnatural phrasing as "style" (not counted as a mistake).
Rules:
- NEVER write the corrected sentence, the corrected word, or a rewritten version. The learner must fix it alone.
- "quote" must be copied EXACTLY from the sentence (the shortest span that contains the problem).
- "why" names the rule in simple Thai (1-2 sentences) WITHOUT giving the correct form.
- "hint" is a short Thai question or nudge that makes the learner think. It must not contain the answer.
- Inside "why" and "hint" never write any English word, letter or suffix that is not already in the sentence (no "went", no "a", no "-s"). Grammar terms are fine (Past Simple, article, plural, subject-verb agreement).
  BAD why: "ใช้ Past Simple (went) เพราะเกิดในอดีต"   GOOD why: "เหตุการณ์จบไปแล้วในอดีต กริยาจึงควรอยู่ในรูป Past Simple"
  BAD hint: "ใส่ a หน้า experience"                  GOOD hint: "คำนามนับได้เอกพจน์ตัวนี้ต้องมีอะไรนำหน้าไหม?"
  BAD hint: "เพิ่ม s ท้ายคำ"                          GOOD hint: "ประธานเป็นเอกพจน์ กริยาต้องเปลี่ยนรูปไหม?"
- Do not report a sentence that is correct. Proper nouns, product names and code are fine.
- "summary": 1-2 Thai sentences of overall feedback. "level": estimated CEFR level of the writing (A1-C2).
Reply with JSON only:
{"issues":[{"s":"S1","quote":"...","type":"grammar|spelling|word-choice|punctuation|style","why":"...","hint":"..."}],"summary":"...","level":"B1"}`;

const VOCAB_PROMPT = `You are an English vocabulary coach for a Thai learner who writes blog posts about tech events and courses.
You receive numbered sentences. Pick up to 12 plain or repeated words (e.g. "good", "very big", "use") where a more precise word would help.
For each: copy the word or phrase EXACTLY as "word", give 2-3 stronger alternatives in "suggestions", and explain in simple Thai in "meaning" how the alternatives differ.
Vocabulary only, never grammar: skip any word that is grammatically wrong in its sentence (wrong tense, agreement, article…) — that is the learner's own job.
Suggestions must be different words with a similar meaning in the SAME grammatical form as written (never another tense or form of the same word).
Do not rewrite any sentence.
Reply with JSON only: {"words":[{"s":"S1","word":"...","suggestions":["..."],"meaning":"..."}]}`;

// Split each block's text into sentences, numbered S1..Sn across the whole post
function sentencesOf(blocks) {
    const sentences = [];
    for (const piece of textPieces(blocks)) {
        const parts = piece.text
            .split(/\n+/)
            .flatMap((line) => line.split(/(?<=[.!?])\s+(?=["'“(]?[A-Z0-9])/))
            .map((s) => s.trim())
            .filter((s) => /[A-Za-z]{2,}/.test(s));
        for (const text of parts) {
            sentences.push({ id: `S${sentences.length + 1}`, blockId: piece.blockId, field: piece.field, text });
        }
    }
    return sentences;
}

async function askGroq(system, sentences) {
    const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
            model: MODEL,
            temperature: 0.2,
            response_format: { type: "json_object" },
            ...(MODEL.startsWith("openai/gpt-oss") ? { reasoning_effort: "medium" } : {}),
            messages: [
                { role: "system", content: system },
                { role: "user", content: sentences.map((s) => `${s.id}: ${s.text}`).join("\n") },
            ],
        }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const err = new Error(data.error?.message || `Groq error ${res.status}`);
        err.status = res.status;
        throw err;
    }
    try {
        return JSON.parse(data.choices?.[0]?.message?.content || "{}");
    } catch {
        return {};
    }
}

// Safety net for the "never give the answer" rule: inside an explanation, any English word that is not
// already in the learner's sentence (and is not a grammar term) could be the correction, so it is masked.
const GRAMMAR_TERMS = new Set(
    (
        "past present future simple perfect continuous progressive tense tenses article articles definite indefinite plural singular noun nouns verb verbs " +
        "adjective adjectives adverb adverbs subject object agreement preposition prepositions pronoun pronouns countable uncountable gerund infinitive " +
        "passive active voice clause clauses comma commas apostrophe punctuation capital capitalization conjunction modal auxiliary participle form base " +
        "irregular regular spelling word order question statement sentence phrase possessive comparative superlative relative determiner quantifier cefr " +
        "a1 a2 b1 b2 c1 c2 ai it"
    ).split(" ")
);
function maskAnswers(text, sentence) {
    const seen = new Set((sentence.toLowerCase().match(/[a-z][a-z'’-]*/g) || []).filter((w) => w.length > 2));
    return String(text || "")
        .replace(/\(([^()]*[A-Za-z][^()]*)\)/g, (m, inner) => (/[฀-๿]/.test(inner) ? m : "")) // "(went)" style asides
        .replace(/-?[A-Za-z][A-Za-z'’-]*/g, (word) => {
            const w = word.toLowerCase().replace(/^-/, "");
            if (GRAMMAR_TERMS.has(w)) return word;
            if (w.length > 2 && seen.has(w)) return word;
            return "…";
        })
        .replace(/\s{2,}/g, " ")
        .trim();
}

// "learned" for "learn" is a grammar fix, not a new word: drop suggestions that share the word's stem
const sameWord = (suggestion, word) => {
    const a = String(suggestion).toLowerCase().trim();
    const b = String(word).toLowerCase().trim();
    return a.includes(b) || b.includes(a) || (a.length > 3 && b.length > 3 && a.slice(0, 4) === b.slice(0, 4));
};

const contains = (sentence, quote) => typeof quote === "string" && quote.trim() && sentence.toLowerCase().includes(quote.trim().toLowerCase());

export async function POST(request) {
    const denied = await requireAdmin();
    if (denied) return denied;
    if (!process.env.GROQ_API_KEY) return NextResponse.json({ error: "GROQ_API_KEY is not set" }, { status: 500 });

    const { blocks, slug, mode = "grammar" } = await request.json().catch(() => ({}));
    const sentences = sentencesOf(Array.isArray(blocks) ? blocks : []);
    if (!sentences.length) return NextResponse.json({ error: "No English text to review yet" }, { status: 400 });
    const byId = Object.fromEntries(sentences.map((s) => [s.id, s]));

    try {
        if (mode === "vocab") {
            const words = [];
            for (let i = 0; i < sentences.length; i += BATCH) {
                const out = await askGroq(VOCAB_PROMPT, sentences.slice(i, i + BATCH));
                for (const w of Array.isArray(out.words) ? out.words : []) {
                    const s = byId[w.s];
                    if (!s || !contains(s.text, w.word)) continue;
                    const suggestions = (Array.isArray(w.suggestions) ? w.suggestions : []).map(String).filter((x) => !sameWord(x, w.word));
                    if (!suggestions.length) continue;
                    words.push({
                        blockId: s.blockId,
                        field: s.field,
                        sentence: s.text,
                        word: String(w.word).trim(),
                        suggestions: suggestions.slice(0, 3),
                        meaning: String(w.meaning || ""),
                    });
                }
            }
            return NextResponse.json({ mode, model: MODEL, words: words.slice(0, 15) });
        }

        const issues = [];
        let summary = "";
        let level = "";
        for (let i = 0; i < sentences.length; i += BATCH) {
            const out = await askGroq(GRAMMAR_PROMPT, sentences.slice(i, i + BATCH));
            for (const issue of Array.isArray(out.issues) ? out.issues : []) {
                const s = byId[issue.s];
                if (!s) continue;
                issues.push({
                    id: `${s.id}-${issues.length}`,
                    sentenceId: s.id,
                    blockId: s.blockId,
                    field: s.field,
                    sentence: s.text,
                    // A quote that is not really in the sentence cannot be highlighted
                    quote: contains(s.text, issue.quote) ? String(issue.quote).trim() : "",
                    type: ISSUE_TYPES.includes(issue.type) ? issue.type : "grammar",
                    why: maskAnswers(issue.why, s.text),
                    hint: maskAnswers(issue.hint, s.text),
                });
            }
            if (!summary && out.summary) summary = maskAnswers(out.summary, sentences.map((x) => x.text).join(" "));
            if (!level && out.level) level = String(out.level).slice(0, 4);
        }

        const wrong = new Set(issues.filter((i) => SCORED_TYPES.has(i.type)).map((i) => i.sentenceId));
        const total = sentences.length;
        const correct = total - wrong.size;
        const review = {
            at: new Date(),
            model: MODEL,
            score: Math.round((correct / total) * 100),
            total,
            correct,
            summary,
            level,
            issues,
        };
        if (typeof slug === "string" && slug) await addReview(slug, review);
        return NextResponse.json({ mode: "grammar", ...review });
    } catch (error) {
        console.error("blog-review:", error);
        const limited = error.status === 429;
        return NextResponse.json(
            { error: limited ? "Groq rate limit reached — wait a minute and try again" : error.message || "Review failed" },
            { status: limited ? 429 : 502 }
        );
    }
}
