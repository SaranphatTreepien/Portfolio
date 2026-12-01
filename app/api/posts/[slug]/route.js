// app/api/posts/[slug]/route.js
// GET (drafts for admin only), PUT update (admin), DELETE (admin)

import { NextResponse } from "next/server";
import { isAdminSession, requireAdmin } from "@/lib/adminAuth";
import { cleanPostInput, getPost, postsCollection, slugTaken } from "@/lib/posts";

export async function GET(_request, { params }) {
    const { slug } = await params;
    const post = await getPost(slug, { includeDrafts: await isAdminSession() });
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(post);
}

export async function PUT(request, { params }) {
    const denied = await requireAdmin();
    if (denied) return denied;
    try {
        const { slug } = await params;
        const posts = await postsCollection();
        const existing = await posts.findOne({ slug });
        if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

        const post = cleanPostInput(await request.json());
        if (!post.title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
        if (!post.slug) return NextResponse.json({ error: "Slug needs English letters or numbers" }, { status: 400 });
        if (await slugTaken(post.slug, existing._id)) return NextResponse.json({ error: "This slug is already used" }, { status: 409 });

        await posts.updateOne({ _id: existing._id }, { $set: { ...post, updatedAt: new Date() } });
        return NextResponse.json(await getPost(post.slug, { includeDrafts: true }));
    } catch (error) {
        console.error("posts PUT:", error);
        return NextResponse.json({ error: "Could not save the post" }, { status: 500 });
    }
}

export async function DELETE(_request, { params }) {
    const denied = await requireAdmin();
    if (denied) return denied;
    const { slug } = await params;
    const posts = await postsCollection();
    const result = await posts.deleteOne({ slug });
    if (!result.deletedCount) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true });
}
