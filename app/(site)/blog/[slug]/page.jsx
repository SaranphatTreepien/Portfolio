import { notFound } from "next/navigation";
import BlogPost from "@/components/blog/BlogPost";
import { isAdminSession } from "@/lib/adminAuth";
import { coverOf, excerptOf } from "@/lib/blog";
import { getPost, neighbours } from "@/lib/posts";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const post = await getPost(slug);
    if (!post) return { title: "Blog · Saranphat" };
    const cover = coverOf(post);
    return {
        title: `${post.title} · Saranphat`,
        description: excerptOf(post, 160),
        alternates: { canonical: `/blog/${post.slug}` },
        openGraph: { title: post.title, description: excerptOf(post, 160), type: "article", ...(cover ? { images: [{ url: cover }] } : {}) },
    };
}

export default async function BlogPostPage({ params }) {
    const { slug } = await params;
    const admin = await isAdminSession();
    const post = await getPost(slug, { includeDrafts: admin });
    if (!post) notFound();
    const { newer, older } = post.status === "published" ? await neighbours(post) : {};
    return <BlogPost post={post} admin={admin} newer={newer} older={older} />;
}
