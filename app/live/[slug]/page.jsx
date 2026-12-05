import { notFound } from "next/navigation";
import LiveButtons from "@/components/LiveButtons";
import { getLiveProject, livePages } from "@/data/liveProjects";
import { getExperience } from "@/lib/experiences";

// Pages for live sites added from the site are built on request and refreshed at most once a minute
export const revalidate = 60;

export function generateStaticParams() {
    return livePages.map((project) => ({ slug: project.slug }));
}

// Live sites written in code, or ones added from the site (looked up in the database on request)
async function findProject(slug) {
    const project = getLiveProject(slug);
    if (project) return project;
    try {
        const experience = await getExperience(slug);
        return experience?.kind === "live" && experience.url ? experience : null;
    } catch {
        return null;
    }
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const project = await findProject(slug);
    if (!project) return {};
    return {
        title: `${project.name} — Live | Saranphat`,
        description: project.description.en,
    };
}

export default async function LiveProjectPage({ params }) {
    const { slug } = await params;
    const project = await findProject(slug);
    if (!project) notFound();

    return (
        <main className="fixed inset-0 bg-[#0b0a12]">
            <iframe
                src={project.url}
                title={`${project.name} live demo`}
                allow="geolocation; clipboard-write"
                className="block h-full w-full border-0"
            />

            <LiveButtons url={project.url} />
        </main>
    );
}
