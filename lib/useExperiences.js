"use client";
import { useCallback, useEffect, useState } from "react";
import { liveProjects } from "@/data/liveProjects";
import { useDataChanged } from "./adminEvents";

// Every Experience card: the ones written in data/liveProjects.js, then the ones added from the site.
// The code cards show at once; the added ones join when the server answers.
export function useExperiences() {
    const [added, setAdded] = useState([]);
    const load = useCallback(() => {
        fetch("/api/experiences", { cache: "no-store" })
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => setAdded(Array.isArray(data) ? data : []))
            .catch(() => {});
    }, []);
    useEffect(load, [load]);
    useDataChanged("experiences", load);
    return [...liveProjects, ...added];
}
