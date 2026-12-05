import { NextResponse } from "next/server";
import clientPromise, { DB_NAME } from "@/lib/mongodb";
import { credlyUsername } from "@/data/credentials";
import { listCustomBadges } from "@/lib/credentialsStore";

const ONE_DAY = 60 * 60 * 24;

const normalize = (text = "") => text.toLowerCase().replace(/[^a-z0-9ก-๙]/g, "");

const dateOf = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");

// Activities can carry a badge, a certificate or both (ticked in the activity form)
const fetchActivityCredentials = async () => {
    try {
        const client = await clientPromise;
        const projects = await client
            .db(DB_NAME)
            .collection("projects")
            .find(
                {
                    $or: [
                        { isCertificate: true },
                        { specialTopics: "Certificate" },
                        { specialTopic: "Certificate" },
                        { "badge.image": { $type: "string", $ne: "" } },
                    ],
                },
                { projection: { title: 1, slug: 1, img: 1, createdAt: 1, badge: 1, certificate: 1, isCertificate: 1, specialTopics: 1, specialTopic: 1 } }
            )
            .toArray();

        const badges = [];
        const certificates = [];
        for (const project of projects) {
            const name = project.title?.trim() || project.slug;
            const url = `/work/${project.slug}`;
            const issuedAt = dateOf(project.createdAt);
            if (project.badge?.image) {
                badges.push({
                    id: `act-badge-${project.slug}`,
                    name: project.badge.name || name,
                    issuer: project.badge.issuer || "Badge",
                    issuedAt,
                    image: project.badge.image,
                    url,
                    type: "badge",
                    source: "activity",
                    slug: project.slug,
                });
            }
            const isCertificate =
                project.isCertificate === true ||
                project.specialTopic === "Certificate" ||
                (Array.isArray(project.specialTopics) && project.specialTopics.includes("Certificate"));
            if (isCertificate) {
                certificates.push({
                    id: `cert-${project.slug}`,
                    name,
                    issuer: project.certificate?.issuer || "Certificate",
                    issuedAt,
                    image: project.certificate?.image || project.img,
                    url,
                    verifyUrl: project.certificate?.verifyUrl || "",
                    type: "certificate",
                    source: "activity",
                    slug: project.slug,
                });
            }
        }
        return { badges, certificates };
    } catch {
        return { badges: [], certificates: [] };
    }
};

const shortIssuer = (name = "") => {
    if (/amazon|aws/i.test(name)) return "AWS";
    if (/google/i.test(name)) return "Google Cloud";
    return name;
};

// Credly's own list stays cached for a day, so the strip does not call Credly on every visit
const fetchCredlyBadges = async () => {
    try {
        const res = await fetch(`https://www.credly.com/users/${credlyUsername}/badges.json`, {
            headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (portfolio badge widget)" },
            next: { revalidate: ONE_DAY },
        });
        if (!res.ok) return [];
        const json = await res.json();
        return (json.data || [])
            .filter((badge) => badge.public !== false && badge.state === "accepted")
            .map((badge) => ({
                id: badge.id,
                name: badge.badge_template?.name?.replace(/\s+Skill Badge$/i, "") || "Badge",
                issuer: shortIssuer(badge.issuer?.entities?.find((e) => e.primary)?.entity?.name),
                issuedAt: badge.issued_at_date,
                image: badge.badge_template?.image_url,
                url: `https://www.credly.com/badges/${badge.id}/public_url`,
                type: "credly",
                source: "credly",
            }));
    } catch {
        return [];
    }
};

const fetchCustomBadges = async () => {
    try {
        return await listCustomBadges();
    } catch {
        return [];
    }
};

export async function GET() {
    const [credlyBadges, customBadges, activity] = await Promise.all([fetchCredlyBadges(), fetchCustomBadges(), fetchActivityCredentials()]);

    // An activity certificate already shown as a separate badge (Credly or one added on its own) is shown once,
    // as the badge. An activity's own badge does not hide its own certificate: both were ticked on purpose.
    const badgeNames = [...credlyBadges, ...customBadges].map((badge) => normalize(badge.name)).filter(Boolean);
    const certificates = activity.certificates.filter((cert) => !badgeNames.some((name) => name.includes(normalize(cert.name))));

    const badges = [...credlyBadges, ...customBadges, ...activity.badges, ...certificates].sort((a, b) =>
        String(b.issuedAt).localeCompare(String(a.issuedAt))
    );

    // Not cached by the CDN: a badge added on the site shows up on the next visit
    return NextResponse.json(badges, { headers: { "Cache-Control": "no-store" } });
}
