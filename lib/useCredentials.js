"use client";
import { useEffect, useState } from "react";
import { useDataChanged } from "./adminEvents";

// One fetch of /api/credentials shared by every badge strip on the page; loads again after an admin edit
let cache = null;
let pending = null;
const subscribers = new Set();

function load() {
    pending ??= fetch("/api/credentials", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : []))
        .catch(() => [])
        .then((result) => {
            cache = result;
            pending = null;
            subscribers.forEach((fn) => fn(result));
            return result;
        });
    return pending;
}

export function useCredentials() {
    const [data, setData] = useState(cache);
    useEffect(() => {
        subscribers.add(setData);
        if (!cache) load();
        return () => {
            subscribers.delete(setData);
        };
    }, []);
    useDataChanged("credentials", load);
    return data;
}
