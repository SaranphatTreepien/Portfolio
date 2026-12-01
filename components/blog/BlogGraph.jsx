"use client";

// Knowledge map of the blog, drawn like the Experience map: years on a dashed timeline,
// categories as hubs above, shared tags as small hubs, and one dot per post.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from "d3-force";
import { FiMaximize, FiMinus, FiPlus, FiRotateCcw } from "react-icons/fi";
import { useLang } from "../LanguageProvider";
import { THEME_EVENT } from "../site/ThemeToggle";
import { BLOG_CATEGORIES, CATEGORY_KEYS, formatDate } from "@/lib/blog";

const YEAR_COLOR = "#64748b";
const TAG_COLOR = "#94a3b8";
const YEAR_SPACING = 240;
const CATEGORY_SPACING = 220;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 4;
const LABEL_ZOOM = 1.4;

export const yearOf = (post) => {
    const d = new Date(post.date);
    return Number.isNaN(d.getTime()) ? "—" : String(d.getFullYear());
};

function buildGraph(posts) {
    const nodes = [];
    const links = [];
    const years = new Set();
    const tagCount = new Map();
    for (const post of posts) for (const tag of post.tags || []) tagCount.set(tag, (tagCount.get(tag) || 0) + 1);
    // Only tags that tie two or more posts together are worth a hub
    const sharedTags = [...tagCount].filter(([, n]) => n > 1).map(([tag]) => tag);

    for (const post of posts) {
        const id = `p:${post.slug}`;
        const year = yearOf(post);
        nodes.push({ id, kind: "post", post, label: post.title, color: BLOG_CATEGORIES[post.category]?.color || TAG_COLOR, r: 6 });
        years.add(year);
        links.push({ source: id, target: `y:${year}`, kind: "year" });
        if (BLOG_CATEGORIES[post.category]) links.push({ source: id, target: `c:${post.category}`, kind: "category" });
        for (const tag of post.tags || []) if (sharedTags.includes(tag)) links.push({ source: id, target: `t:${tag}`, kind: "tag" });
    }

    const sortedYears = [...years].sort();
    sortedYears.forEach((year, i) => {
        nodes.push({ id: `y:${year}`, kind: "year", value: year, label: year, color: YEAR_COLOR, r: 14, order: i - (sortedYears.length - 1) / 2 });
        if (i > 0) links.push({ source: `y:${sortedYears[i - 1]}`, target: `y:${year}`, kind: "timeline" });
    });
    const usedCategories = CATEGORY_KEYS.filter((key) => posts.some((p) => p.category === key));
    usedCategories.forEach((key, i) => {
        nodes.push({ id: `c:${key}`, kind: "category", value: key, label: key, color: BLOG_CATEGORIES[key].color, r: 11, order: i - (usedCategories.length - 1) / 2 });
    });
    sharedTags.forEach((tag, i) => {
        nodes.push({ id: `t:${tag}`, kind: "tag", value: tag, label: `#${tag}`, color: TAG_COLOR, r: 7, order: i - (sharedTags.length - 1) / 2 });
    });
    return { nodes, links };
}

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export default function BlogGraph({ posts, focus = "all", peekYear = null, onSelectCategory, onSelectYear, className = "h-[460px]" }) {
    const { t, tx, lang } = useLang();
    const router = useRouter();
    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    const viewRef = useRef({ x: 0, y: 0, k: 1 });
    const sizeRef = useRef({ width: 0, height: 0 });
    const hoverRef = useRef(null);
    const pointerRef = useRef(null);
    const frameRef = useRef(0);
    const [tooltip, setTooltip] = useState(null);

    const graph = useMemo(() => buildGraph(posts), [posts]);
    const labelOf = useCallback((node) => (node.kind === "category" ? tx(BLOG_CATEGORIES[node.value].label) : node.label), [tx]);

    const neighbors = useMemo(() => {
        const map = new Map(graph.nodes.map((node) => [node.id, new Set()]));
        for (const link of graph.links) {
            const source = typeof link.source === "object" ? link.source.id : link.source;
            const target = typeof link.target === "object" ? link.target.id : link.target;
            map.get(source)?.add(target);
            map.get(target)?.add(source);
        }
        return map;
    }, [graph]);

    const isFocused = useCallback(
        (node) => {
            if (focus === "all") return true;
            if (node.kind === "post") return node.post.category === focus;
            if (node.kind === "category") return node.value === focus;
            return true;
        },
        [focus]
    );

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        const { width, height } = sizeRef.current;
        const dpr = window.devicePixelRatio || 1;
        const { x, y, k } = viewRef.current;
        const hovered = hoverRef.current;
        const hoveredNeighbors = hovered ? neighbors.get(hovered.id) : null;
        const isLit = (node) => !hovered || node === hovered || hoveredNeighbors.has(node.id);
        const css = getComputedStyle(document.documentElement);
        const token = (name, alpha = 1) => `rgb(${css.getPropertyValue(name).trim() || "16 21 31"} / ${alpha})`;
        const ink = token("--ink");

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);
        ctx.translate(x, y);
        ctx.scale(k, k);

        for (const link of graph.links) {
            const { source, target } = link;
            const touchesHover = hovered && (source === hovered || target === hovered);
            const focused = isFocused(source) && isFocused(target);
            ctx.globalAlpha = touchesHover ? 0.85 : hovered ? 0.04 : focused ? (link.kind === "timeline" ? 0.55 : 0.18) : 0.05;
            ctx.strokeStyle = touchesHover ? hovered.color : link.kind === "timeline" ? YEAR_COLOR : token("--g500");
            ctx.lineWidth = (touchesHover ? 1.6 : link.kind === "timeline" ? 2 : 0.8) / k;
            ctx.setLineDash(link.kind === "timeline" ? [6 / k, 6 / k] : link.kind === "tag" ? [2 / k, 3 / k] : []);
            ctx.beginPath();
            ctx.moveTo(source.x, source.y);
            ctx.lineTo(target.x, target.y);
            ctx.stroke();
        }
        ctx.setLineDash([]);

        for (const node of graph.nodes) {
            const lit = isLit(node);
            const isHub = node.kind !== "post";
            ctx.globalAlpha = !lit ? 0.12 : isFocused(node) ? 1 : 0.18;
            ctx.fillStyle = node.color;
            ctx.beginPath();
            ctx.arc(node.x, node.y, node === hovered ? node.r + 2 : node.r, 0, Math.PI * 2);
            ctx.fill();

            // Drafts (admin only) are hollow
            if (node.kind === "post" && node.post.status !== "published") {
                ctx.fillStyle = token("--surface");
                ctx.beginPath();
                ctx.arc(node.x, node.y, node.r - 2.5, 0, Math.PI * 2);
                ctx.fill();
            }

            // The year being read in the list gets a ring
            if (node.kind === "year" && node.value === peekYear) {
                ctx.strokeStyle = ink;
                ctx.lineWidth = 2 / k;
                ctx.beginPath();
                ctx.arc(node.x, node.y, node.r + 6, 0, Math.PI * 2);
                ctx.stroke();
            }
            if (node.kind === "category" && node.value === focus) {
                ctx.strokeStyle = ink;
                ctx.lineWidth = 2 / k;
                ctx.beginPath();
                ctx.arc(node.x, node.y, node.r + 5, 0, Math.PI * 2);
                ctx.stroke();
            }

            const showLabel = isHub || node === hovered || (hovered && hoveredNeighbors.has(node.id)) || k >= LABEL_ZOOM;
            if (showLabel && (lit || isHub)) {
                const fontSize = (node.kind === "year" || node.kind === "category" ? 13 : 11) / Math.max(k, 0.8);
                ctx.font = `${isHub ? 600 : 500} ${fontSize}px Geist, "IBM Plex Sans Thai", system-ui, sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "top";
                ctx.fillStyle = node.kind === "tag" ? token("--g500") : isHub ? ink : token("--g700", 0.9);
                ctx.fillText(isHub ? labelOf(node) : truncate(node.label, 30), node.x, node.y + node.r + 4);
            }
        }
        ctx.globalAlpha = 1;
    }, [graph, neighbors, isFocused, focus, peekYear, labelOf]);

    const requestDraw = useCallback(() => {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = requestAnimationFrame(draw);
    }, [draw]);

    useEffect(() => {
        window.addEventListener(THEME_EVENT, requestDraw);
        return () => window.removeEventListener(THEME_EVENT, requestDraw);
    }, [requestDraw]);

    const fitToView = useCallback(() => {
        const { width, height } = sizeRef.current;
        if (!width || !graph.nodes.length) return;
        const xs = graph.nodes.map((node) => node.x);
        const ys = graph.nodes.map((node) => node.y);
        const minX = Math.min(...xs) - 90;
        const maxX = Math.max(...xs) + 110; // room for the zoom buttons
        const minY = Math.min(...ys) - 90;
        const maxY = Math.max(...ys) + 60;
        const k = Math.min(width / (maxX - minX), height / (maxY - minY), 1.4);
        viewRef.current = { k, x: width / 2 - ((minX + maxX) / 2) * k, y: height / 2 - ((minY + maxY) / 2) * k };
        requestDraw();
    }, [graph, requestDraw]);

    // Layout is settled up front; the simulation only wakes while dragging
    const simulation = useMemo(() => {
        const sim = forceSimulation(graph.nodes)
            .force(
                "link",
                forceLink(graph.links)
                    .id((node) => node.id)
                    .distance((link) => (link.kind === "timeline" ? YEAR_SPACING : link.kind === "year" ? 70 : link.kind === "tag" ? 90 : 120))
                    .strength((link) => (link.kind === "category" ? 0.08 : link.kind === "tag" ? 0.15 : link.kind === "timeline" ? 0.3 : 0.6))
            )
            .force("charge", forceManyBody().strength((node) => (node.kind === "post" ? -90 : node.kind === "tag" ? -150 : -500)))
            .force("collide", forceCollide((node) => node.r + 6))
            .force(
                "x",
                forceX((node) => (node.kind === "year" ? node.order * YEAR_SPACING : node.kind === "category" ? node.order * CATEGORY_SPACING : node.kind === "tag" ? node.order * 135 : 0)).strength(
                    (node) => (node.kind === "post" ? 0.03 : node.kind === "tag" ? 0.2 : 0.9)
                )
            )
            .force("y", forceY((node) => (node.kind === "category" ? -230 : node.kind === "tag" ? 200 : 0)).strength((node) => (node.kind === "post" ? 0.04 : node.kind === "tag" ? 0.3 : 0.6)))
            .stop();
        sim.tick(400);
        return sim;
    }, [graph]);

    const initialPositions = useMemo(
        () => new Map(graph.nodes.map((node) => [node.id, { x: node.x, y: node.y }])),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [graph, simulation]
    );

    const resetLayout = () => {
        simulation.stop();
        for (const node of graph.nodes) {
            const start = initialPositions.get(node.id);
            Object.assign(node, { x: start.x, y: start.y, vx: 0, vy: 0, fx: null, fy: null });
        }
        fitToView();
    };

    useEffect(() => {
        simulation.on("tick", requestDraw);
        return () => simulation.stop();
    }, [simulation, requestDraw]);

    useEffect(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;
        let fitted = false;
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect;
            const dpr = window.devicePixelRatio || 1;
            sizeRef.current = { width, height };
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            if (!fitted) {
                fitted = true;
                fitToView();
            } else {
                requestDraw();
            }
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [fitToView, requestDraw]);

    useEffect(requestDraw, [requestDraw, focus, peekYear]);

    const toGraphPoint = (event) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const { x, y, k } = viewRef.current;
        return { sx: event.clientX - rect.left, sy: event.clientY - rect.top, gx: (event.clientX - rect.left - x) / k, gy: (event.clientY - rect.top - y) / k };
    };

    const findNode = (gx, gy) => {
        const hitSlop = 6 / viewRef.current.k;
        let best = null;
        let bestDistance = Infinity;
        for (const node of graph.nodes) {
            const distance = Math.hypot(node.x - gx, node.y - gy);
            if (distance < node.r + hitSlop && distance < bestDistance) {
                best = node;
                bestDistance = distance;
            }
        }
        return best;
    };

    const setHover = (node, sx, sy) => {
        if (hoverRef.current !== node) {
            hoverRef.current = node;
            requestDraw();
        }
        canvasRef.current.style.cursor = node ? "pointer" : pointerRef.current ? "grabbing" : "grab";
        setTooltip(node?.kind === "post" ? { node, x: sx, y: sy } : null);
    };

    const zoomBy = (factor, sx = sizeRef.current.width / 2, sy = sizeRef.current.height / 2) => {
        const view = viewRef.current;
        const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.k * factor));
        viewRef.current = { k, x: sx - ((sx - view.x) / view.k) * k, y: sy - ((sy - view.y) / view.k) * k };
        requestDraw();
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        const onWheel = (event) => {
            if (!event.ctrlKey && !event.metaKey) return; // plain scroll keeps scrolling the page
            event.preventDefault();
            const rect = canvas.getBoundingClientRect();
            zoomBy(Math.exp(-event.deltaY * 0.01), event.clientX - rect.left, event.clientY - rect.top);
        };
        canvas.addEventListener("wheel", onWheel, { passive: false });
        return () => canvas.removeEventListener("wheel", onWheel);
    });

    const onPointerDown = (event) => {
        const { sx, sy, gx, gy } = toGraphPoint(event);
        const node = findNode(gx, gy);
        canvasRef.current.setPointerCapture(event.pointerId);
        pointerRef.current = { node, startX: sx, startY: sy, lastX: sx, lastY: sy, moved: false };
        if (node) {
            node.fx = node.x;
            node.fy = node.y;
            simulation.alphaTarget(0.25).restart();
        }
    };

    const onPointerMove = (event) => {
        const { sx, sy, gx, gy } = toGraphPoint(event);
        const pointer = pointerRef.current;
        if (!pointer) {
            setHover(findNode(gx, gy), sx, sy);
            return;
        }
        if (Math.hypot(sx - pointer.startX, sy - pointer.startY) > 4) pointer.moved = true;
        if (pointer.node) {
            pointer.node.fx = gx;
            pointer.node.fy = gy;
            setTooltip(null);
        } else {
            viewRef.current = { ...viewRef.current, x: viewRef.current.x + sx - pointer.lastX, y: viewRef.current.y + sy - pointer.lastY };
            requestDraw();
        }
        pointer.lastX = sx;
        pointer.lastY = sy;
    };

    const onPointerUp = (event) => {
        const pointer = pointerRef.current;
        pointerRef.current = null;
        if (!pointer) return;
        if (pointer.node) {
            pointer.node.fx = null;
            pointer.node.fy = null;
            simulation.alphaTarget(0);
            if (!pointer.moved) {
                const node = pointer.node;
                if (node.kind === "post") return router.push(`/blog/${node.post.slug}`);
                if (node.kind === "category") onSelectCategory?.(node.value === focus ? "all" : node.value);
                if (node.kind === "year") onSelectYear?.(node.value);
            }
        }
        const { sx, sy, gx, gy } = toGraphPoint(event);
        setHover(findNode(gx, gy), sx, sy);
    };

    const legend = [
        { color: YEAR_COLOR, label: tx({ th: "ปี", en: "Year" }) },
        ...CATEGORY_KEYS.map((key) => ({ color: BLOG_CATEGORIES[key].color, label: tx(BLOG_CATEGORIES[key].label) })),
        { color: TAG_COLOR, label: "Tag" },
    ];

    return (
        <div
            ref={containerRef}
            className={`relative w-full overflow-hidden rounded-[5px] border border-gray-200 bg-white bg-[radial-gradient(rgba(148,163,184,0.22)_1px,transparent_1px)] [background-size:20px_20px] ${className}`}
        >
            <canvas
                ref={canvasRef}
                className="absolute inset-0 h-full w-full touch-none"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onPointerLeave={() => !pointerRef.current && setHover(null)}
            />

            <div className="pointer-events-none absolute left-3 top-3 flex max-w-[calc(100%-6rem)] flex-wrap gap-x-3 gap-y-1 border border-gray-200 bg-white/95 px-2.5 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-gray-500">
                {legend.map((item) => (
                    <span key={item.label} className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                        {item.label}
                    </span>
                ))}
            </div>

            <div className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-[5px] border border-gray-200 bg-white text-gray-500">
                <button type="button" onClick={() => zoomBy(1.3)} className="p-2 hover:bg-gray-50 hover:text-primary" aria-label={t("graph.zoomIn")}><FiPlus /></button>
                <button type="button" onClick={() => zoomBy(1 / 1.3)} className="p-2 hover:bg-gray-50 hover:text-primary" aria-label={t("graph.zoomOut")}><FiMinus /></button>
                <button type="button" onClick={fitToView} className="p-2 hover:bg-gray-50 hover:text-primary" aria-label={t("graph.fit")} title={t("graph.fit")}><FiMaximize /></button>
                <button type="button" onClick={resetLayout} className="border-t border-gray-200 p-2 hover:bg-gray-50 hover:text-primary" aria-label={t("graph.reset")} title={t("graph.reset")}><FiRotateCcw /></button>
            </div>

            <p className="pointer-events-none absolute bottom-2.5 left-3 right-3 text-[11px] text-gray-400">
                {tx({
                    th: "คลิกหมวดเพื่อกรอง · คลิกปีเพื่อเลื่อนไปปีนั้น · คลิกจุดเพื่ออ่านโพสต์ · ลากเพื่อเลื่อน · Ctrl + scroll เพื่อซูม",
                    en: "Click a category to filter · a year to jump to it · a dot to read the post · drag to pan · Ctrl + scroll to zoom",
                })}
            </p>

            {tooltip && (
                <div
                    className="pointer-events-none absolute z-10 w-64 rounded-[5px] border border-gray-200 bg-white p-3 text-primary shadow-lg"
                    style={{ left: Math.min(tooltip.x + 14, sizeRef.current.width - 272), top: Math.min(tooltip.y + 14, sizeRef.current.height - 110) }}
                >
                    {tooltip.node.post.eventName && <p className="text-[11px] text-gray-500">{tooltip.node.post.eventName}</p>}
                    <p className="mt-0.5 text-sm font-semibold leading-snug">{tooltip.node.post.title}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-gray-500">
                        {formatDate(tooltip.node.post.date, lang)} · {tx(BLOG_CATEGORIES[tooltip.node.post.category]?.label)}
                    </p>
                </div>
            )}
        </div>
    );
}
