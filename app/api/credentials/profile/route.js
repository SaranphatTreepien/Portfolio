// Google Skills league and points shown above the badge strip. Anyone can read; only the admin can change.
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { getSkillsProfile, saveSkillsProfile } from "@/lib/credentialsStore";
import { googleSkillsProfile } from "@/data/credentials";

export async function GET() {
    try {
        return NextResponse.json(await getSkillsProfile(), { headers: { "Cache-Control": "no-store" } });
    } catch {
        return NextResponse.json(googleSkillsProfile);
    }
}

export async function PUT(request) {
    const denied = await requireAdmin();
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    try {
        return NextResponse.json(await saveSkillsProfile(body));
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
