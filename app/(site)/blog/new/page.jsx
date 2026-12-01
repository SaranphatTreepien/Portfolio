import BlogEditor from "@/components/blog/BlogEditor";
import { AdminGate } from "@/components/blog/AdminLogin";
import { isAdminSession } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";
export const metadata = { title: "New post · Blog", robots: { index: false } };

export default async function NewPostPage() {
    if (!(await isAdminSession())) return <AdminGate />;
    return <BlogEditor post={null} />;
}
