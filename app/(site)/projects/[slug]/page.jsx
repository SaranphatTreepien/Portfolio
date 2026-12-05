import { notFound } from "next/navigation";
import SideProjectPage from "@/components/SideProjectPage";
import { getExperience } from "@/lib/experiences";

// Detail page for an Experience added from the site. The hand-built pages (ai-governance, ava, …)
// have their own folders next to this one, and Next.js picks those first.
export const dynamic = "force-dynamic";

async function load(slug) {
    try {
        const experience = await getExperience(slug);
        return experience?.kind === "demo" ? experience : null;
    } catch {
        return null;
    }
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const experience = await load(slug);
    if (!experience) return {};
    return {
        title: `${experience.name} | Saranphat`,
        description: experience.description.en || experience.description.th,
        alternates: { canonical: `/projects/${slug}` },
    };
}

export default async function ExperiencePage({ params }) {
    const { slug } = await params;
    const experience = await load(slug);
    if (!experience) notFound();
    const { page, ...project } = experience;
    return <SideProjectPage project={project} page={page} />;
}
