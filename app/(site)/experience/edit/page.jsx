"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import ExperienceForm from "@/components/admin/ExperienceForm";

// Admin page: /experience/edit adds an Experience, /experience/edit?slug=… edits one added from the site
function EditPage() {
    const slug = useSearchParams().get("slug") || "";
    return <ExperienceForm key={slug} slug={slug} />;
}

export default function Page() {
    return (
        <Suspense fallback={null}>
            <EditPage />
        </Suspense>
    );
}
