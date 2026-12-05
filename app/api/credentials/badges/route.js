// Admin only. Badges that are not tied to an activity: add or edit (POST), remove (DELETE ?id=).
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { cleanBadgeInput, deleteCustomBadge, saveCustomBadge } from "@/lib/credentialsStore";

export async function POST(request) {
    const denied = await requireAdmin();
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const input = cleanBadgeInput(body);
    if (!input.name) return NextResponse.json({ error: "กรุณาใส่ชื่อ Badge" }, { status: 400 });
    if (!input.issuer) return NextResponse.json({ error: "กรุณาใส่ผู้ออก Badge" }, { status: 400 });
    if (!input.issuedAt) return NextResponse.json({ error: "กรุณาใส่วันที่ได้รับ" }, { status: 400 });

    try {
        const badge = await saveCustomBadge(body.id, input);
        if (!badge) return NextResponse.json({ error: "ไม่พบ Badge นี้" }, { status: 404 });
        return NextResponse.json(badge);
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(request) {
    const denied = await requireAdmin();
    if (denied) return denied;

    const id = new URL(request.url).searchParams.get("id");
    try {
        const deleted = await deleteCustomBadge(id);
        if (!deleted) return NextResponse.json({ error: "ไม่พบ Badge นี้" }, { status: 404 });
        return NextResponse.json({ success: true });
    } catch (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
