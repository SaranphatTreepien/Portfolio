// Experience entries added from the site.
//   GET            all entries (newest first), or one with ?slug=
//   POST (admin)   add, or edit when the body has originalSlug
//   DELETE (admin) ?slug=
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { cleanExperienceInput, deleteExperience, getExperience, listExperiences, saveExperience, validateExperience } from "@/lib/experiences";

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET(request) {
    const slug = new URL(request.url).searchParams.get("slug");
    try {
        if (slug) {
            const experience = await getExperience(slug);
            if (!experience) return NextResponse.json({ error: "Not found" }, { status: 404 });
            return NextResponse.json(experience, noStore);
        }
        return NextResponse.json(await listExperiences(), noStore);
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request) {
    const denied = await requireAdmin();
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const input = cleanExperienceInput(body);
    const missing = validateExperience(input);
    if (missing.length) return NextResponse.json({ error: `ยังขาด: ${missing.join(", ")}` }, { status: 400 });

    try {
        const result = await saveExperience(typeof body.originalSlug === "string" ? body.originalSlug : "", input);
        if (result.error) return NextResponse.json({ error: result.error }, { status: result.status });
        return NextResponse.json(result.experience);
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request) {
    const denied = await requireAdmin();
    if (denied) return denied;

    const slug = new URL(request.url).searchParams.get("slug");
    try {
        if (!(await deleteExperience(slug))) return NextResponse.json({ error: "ไม่พบ Experience นี้" }, { status: 404 });
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
