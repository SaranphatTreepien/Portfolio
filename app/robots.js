const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://saranphattree-me.vercel.app";

// Search engines may read every public page; the admin and API routes are left out.
export default function robots() {
    return {
        rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
        sitemap: `${siteUrl}/sitemap.xml`,
        host: siteUrl,
    };
}
