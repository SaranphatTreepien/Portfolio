import { notFound } from "next/navigation";
import BlogEditor from "@/components/blog/BlogEditor";
import { AdminGate } from "@/components/blog/AdminLogin";
import { isAdminSession } from "@/lib/adminAuth";
import { getPost } from "@/lib/posts";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit post · Blog", robots: { index: false } };

export default async function EditPostPage({ params }) {
    if (!(await isAdminSession())) return <AdminGate />;
    const { slug } = await params;
    const post = await getPost(slug, { includeDrafts: true });
    if (!post) notFound();
    // key: a different post (or a renamed slug) starts a fresh editor
    return <BlogEditor key={post.slug} post={post} />;
}
