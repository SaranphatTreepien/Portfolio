import CV from "@/components/CV";

export const metadata = {
    title: "CV · Saranphat",
    description: "CV of Saranphat Treepian: preview, download or share the PDF.",
    alternates: { canonical: "/cv" },
};

export default function CVPage() {
    return <CV />;
}
