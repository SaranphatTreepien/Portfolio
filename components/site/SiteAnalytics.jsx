"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { useAdmin } from "@/lib/useAdmin";
import { isNoTrack, markNoTrack } from "@/lib/noTrack";

// Visitor statistics, on every page:
//   Vercel Analytics: how many people, which pages, countries, devices (in the Vercel dashboard)
//   Microsoft Clarity: where people click, how far they scroll, and recordings of visits (clarity.microsoft.com)
// Clarity runs on the live site only, never on localhost or Vercel preview deployments.
// Browsers marked "don't count" (lib/noTrack: signed in as admin once, or opened with ?notrack=1) are left out of both.

const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID || "zpwtxluyll";
const LIVE = process.env.NODE_ENV === "production" && (process.env.NEXT_PUBLIC_VERCEL_ENV ?? "production") === "production";

const CLARITY_SNIPPET = `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(CLARITY_ID)});`;

export default function SiteAnalytics() {
    const { isAdmin } = useAdmin();
    const [clarity, setClarity] = useState(false);

    useEffect(() => {
        if (new URLSearchParams(window.location.search).get("notrack") === "1") markNoTrack();
        setClarity(!isNoTrack());
    }, []);

    // Signing in as admin marks this browser for good, and stops a recording already under way
    useEffect(() => {
        if (!isAdmin) return;
        markNoTrack();
        setClarity(false);
    }, [isAdmin]);

    return (
        <>
            <Analytics beforeSend={(event) => (isNoTrack() ? null : event)} />
            <SpeedInsights />
            {LIVE && clarity && CLARITY_ID && (
                <Script id="ms-clarity" strategy="afterInteractive">
                    {CLARITY_SNIPPET}
                </Script>
            )}
        </>
    );
}
