import OceanBackground from "@/components/site/OceanBackground";
import { DesktopSidebar, MobileBar } from "@/components/site/Sidebar";
import { DayFavicon } from "@/components/site/DayAvatar";
import AdminHost from "@/components/admin/AdminHost";

// Every visitor-facing page: the sea behind, then one centred row of sidebar + page, like a notebook.
// /live (full-screen demos) and /admin stay outside this group.
export default function SiteLayout({ children }) {
    return (
        <>
            <OceanBackground />
            <DayFavicon />
            <MobileBar />
            <div className="mx-auto lg:flex lg:max-w-[1340px]">
                <DesktopSidebar />
                {/* The page itself sits on a solid panel so the sea never runs under the text; the sea shows around it */}
                <div className="mx-3 min-h-screen min-w-0 flex-1 border-x border-gray-200 bg-[rgb(var(--page))] sm:mx-6 lg:mx-0 lg:border-l-0 lg:pl-4">{children}</div>
            </div>
            <AdminHost />
        </>
    );
}
