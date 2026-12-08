// "Don't count this browser" for the site's own statistics (Vercel Analytics and Microsoft Clarity).
// Set for good on any browser that has been signed in as admin, or opened once with ?notrack=1 (handy for my phone),
// so my own visits stay out of the numbers. Kept in localStorage, so clearing site data undoes it.

const KEY = "portfolio-no-track";

export function isNoTrack() {
    try {
        return localStorage.getItem(KEY) === "1";
    } catch {
        return false;
    }
}

export function markNoTrack() {
    try {
        localStorage.setItem(KEY, "1");
    } catch {
        /* storage blocked: nothing to remember it in */
    }
    // Clarity may already be recording this visit: stop it
    window.clarity?.("stop");
}
