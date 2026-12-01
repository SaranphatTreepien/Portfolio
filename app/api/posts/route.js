// app/api/posts/route.js
// GET  ?cat=event|course|practice -> published posts (drafts too for admin)
// POST -> create a post (admin)

import { NextResponse } from "next/server";
import { isAdminSession, requireAdmin } from "@/lib/adminAuth";
import { cleanPostInput, getPost, listPosts, postsCollection, slugTaken } from "@/lib/posts";

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const posts = await listPosts({ includeDrafts: await isAdminSession(), category: searchParams.get("cat") });
        return NextResponse.json(posts);
    } catch (error) {
        console.error("posts GET:", error);
        return NextResponse.json({ error: "Could not load posts" }, { status: 500 });
    }
}

export async function POST(request) {
    const denied = await requireAdmin();
    if (denied) return denied;
    try {
        const post = cleanPostInput(await request.json());
        if (!post.title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
        if (!post.slug) return NextResponse.json({ error: "Slug needs English letters or numbers" }, { status: 400 });
        if (await slugTaken(post.slug)) return NextResponse.json({ error: "This slug is already used" }, { status: 409 });

        const now = new Date();
        const posts = await postsCollection();
        await posts.insertOne({ ...post, reviews: [], createdAt: now, updatedAt: now });
        return NextResponse.json(await getPost(post.slug, { includeDrafts: true }), { status: 201 });
    } catch (error) {
        console.error("posts POST:", error);
        return NextResponse.json({ error: "Could not save the post" }, { status: 500 });
    }
}
