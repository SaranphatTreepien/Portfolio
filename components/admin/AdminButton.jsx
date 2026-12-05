"use client";

// The admin button at the top of the sidebar (and the phone bar): a small lock that opens the login,
// then a "+" that opens the add menu. Seeing the lock gives nothing away: every save checks the session on the server.

import { FiLock, FiPlus } from "react-icons/fi";
import { useAdmin } from "@/lib/useAdmin";
import { openAdmin } from "@/lib/adminEvents";

export default function AdminButton({ compact = false }) {
    const { isAdmin } = useAdmin();

    if (isAdmin) {
        return (
            <button
                type="button"
                onClick={() => openAdmin("chooser")}
                aria-label="เพิ่มเนื้อหา"
                title="เพิ่ม Activity / Badge / Experience"
                className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-md bg-brand-600 font-semibold text-white transition-colors hover:bg-brand-700 ${compact ? "h-8 w-8" : "h-8 px-2.5 text-[13px]"}`}
            >
                <FiPlus className="h-4 w-4" />
                {!compact && "เพิ่ม"}
            </button>
        );
    }
    return (
        <button
            type="button"
            onClick={() => openAdmin("login")}
            aria-label="เข้าสู่ระบบแอดมิน"
            title="เข้าสู่ระบบแอดมิน"
            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 ${compact ? "h-8 w-8" : "-ml-2 h-7 px-2 text-[12px] font-medium"}`}
        >
            <FiLock className={compact ? "h-4 w-4" : "h-3.5 w-3.5"} />
            {!compact && "Admin"}
        </button>
    );
}
