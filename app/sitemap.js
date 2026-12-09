const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://saranphattree-me.vercel.app";

// The public pages, for search engines. Blog posts and side projects live in the database and are found through links.
const pages = [
    { path: "/", priority: 1 },
    { path: "/cv", priority: 0.9 },
    { path: "/experience", priority: 0.8 },
    { path: "/activities", priority: 0.7 },
    { path: "/journey", priority: 0.7 },
    { path: "/blog", priority: 0.6 },
    { path: "/projects/ai-governance", priority: 0.8 },
    { path: "/projects/travel-plan-booking", priority: 0.8 },
    { path: "/projects/ava", priority: 0.6 },
    { path: "/projects/fruit-defect", priority: 0.6 },
    { path: "/projects/scene-english", priority: 0.6 },
    { path: "/projects/smart-classroom", priority: 0.6 },
];

export default function sitemap() {
    const lastModified = new Date();
    return pages.map(({ path, priority }) => ({
        url: `${siteUrl}${path === "/" ? "" : path}`,
        lastModified,
        changeFrequency: "monthly",
        priority,
    }));
}
