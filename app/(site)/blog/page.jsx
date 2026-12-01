import { Suspense } from "react";
import BlogIndex from "@/components/blog/BlogIndex";
import { isAdminSession } from "@/lib/adminAuth";
import { listPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

export const metadata = {
    title: "Blog · Saranphat",
    description: "Notes from tech events and courses by Saranphat Treepian.",
    alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
    const admin = await isAdminSession();
    const posts = await listPosts({ includeDrafts: admin });
    return (
        <Suspense>
            <BlogIndex posts={posts} admin={admin} />
        </Suspense>
    );
}
