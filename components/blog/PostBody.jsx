"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import { optimizedImage } from "@/lib/blog";

// Reading styles for one paragraph block (markdown: bold, italic, links, lists, inline code)
const prose = {
    p: ({ children }) => <p className="mb-5 last:mb-0">{children}</p>,
    a: ({ href, children }) => (
        <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-600 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600">
            {children}
        </a>
    ),
    strong: ({ children }) => <strong className="font-semibold text-primary">{children}</strong>,
    ul: ({ children }) => <ul className="mb-5 list-disc space-y-1.5 pl-6 marker:text-gray-400 last:mb-0">{children}</ul>,
    ol: ({ children }) => <ol className="mb-5 list-decimal space-y-1.5 pl-6 marker:text-gray-400 last:mb-0">{children}</ol>,
    code: ({ children }) => <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[0.88em] text-primary">{children}</code>,
    h1: ({ children }) => <p className="mb-5 font-semibold text-primary">{children}</p>,
    h2: ({ children }) => <p className="mb-5 font-semibold text-primary">{children}</p>,
    h3: ({ children }) => <p className="mb-5 font-semibold text-primary">{children}</p>,
    img: () => null,
};

export function Prose({ children }) {
    return (
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={prose}>
            {String(children || "")}
        </ReactMarkdown>
    );
}

function Figure({ url, caption, className = "", imgClassName = "", width = 1400 }) {
    if (!url) return null;
    return (
        <figure className={className}>
            <Zoom>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={optimizedImage(url, width)} alt={caption || ""} loading="lazy" className={`w-full rounded-xl bg-gray-100 object-cover ${imgClassName}`} />
            </Zoom>
            {caption && <figcaption className="mt-2 text-center text-[13px] leading-5 text-gray-500">{caption}</figcaption>}
        </figure>
    );
}

const IMAGE_LAYOUT = {
    full: "my-8 clear-both",
    // Breaks out of the text column on wide screens
    wide: "my-10 clear-both lg:-mx-16 xl:-mx-24",
    // Text flows beside the photo; phones get it full width
    left: "my-6 sm:float-left sm:mr-6 sm:mt-1.5 sm:mb-4 sm:w-[46%]",
    right: "my-6 sm:float-right sm:ml-6 sm:mt-1.5 sm:mb-4 sm:w-[46%]",
};

export function Block({ block }) {
    switch (block.type) {
        case "heading":
            return block.text ? <h2 className="clear-both mb-[0.6em] mt-[1.8em] text-[1.45em] font-semibold leading-tight tracking-[-0.02em] text-primary first:mt-0">{block.text}</h2> : null;
        case "quote":
            return block.text ? (
                <blockquote className="clear-both my-8 border-l-[3px] border-brand-400 pl-5 font-serif text-[1.25em] italic leading-snug text-primary">
                    <Prose>{block.text}</Prose>
                </blockquote>
            ) : null;
        case "image":
            return <Figure url={block.url} caption={block.caption} className={IMAGE_LAYOUT[block.layout] || IMAGE_LAYOUT.full} width={block.layout === "wide" ? 1800 : 1400} />;
        case "gallery": {
            const images = (block.images || []).filter((img) => img.url);
            if (!images.length) return null;
            const cols = images.length === 1 ? "" : images.length === 2 || images.length === 4 ? "sm:grid-cols-2" : "sm:grid-cols-3";
            return (
                <div className={`clear-both my-8 grid gap-3 ${cols}`}>
                    {images.map((img, i) => (
                        <Figure key={i} url={img.url} caption={img.caption} imgClassName="aspect-[4/3]" width={900} />
                    ))}
                </div>
            );
        }
        default:
            return block.text ? (
                <div className="mb-6">
                    <Prose>{block.text}</Prose>
                </div>
            ) : null;
    }
}

// The article body: blocks in order. fontSize (px) comes from the reader's slider; headings scale with it.
export default function PostBody({ blocks = [], fontSize = 18 }) {
    return (
        <div className="flow-root leading-[1.8] text-gray-700" style={{ fontSize: `${fontSize}px` }}>
            {blocks.map((block) => (
                <Block key={block.id} block={block} />
            ))}
        </div>
    );
}
