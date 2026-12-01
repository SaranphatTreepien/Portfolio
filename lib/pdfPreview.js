// Draws a PDF page onto a canvas at the resolution it is actually shown at, so the text stays sharp
// on high-density screens and when enlarged. The PDF is loaded once and reused.

const pages = new Map();

// Biggest canvas we draw (in pixels); phones refuse very large canvases
const MAX_PIXELS = 12_000_000;

export function loadPdfPage(url, pageNumber = 1) {
    const key = `${url}#${pageNumber}`;
    if (!pages.has(key)) {
        pages.set(
            key,
            (async () => {
                const pdfjsLib = await import("pdfjs-dist");
                pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.mjs", import.meta.url).toString();
                const pdf = await pdfjsLib.getDocument(url).promise;
                return pdf.getPage(pageNumber);
            })()
        );
    }
    return pages.get(key);
}

// cssWidth: how wide the canvas is on screen; `extra` renders more pixels so zooming in stays sharp.
// Returns the pdf.js render task (cancel() it when the canvas goes away).
export function drawPage(page, canvas, cssWidth, extra = 1) {
    const base = page.getViewport({ scale: 1 });
    const dpr = typeof window === "undefined" ? 1 : window.devicePixelRatio || 1;
    let scale = Math.max(1, (cssWidth * dpr * extra) / base.width);
    const area = base.width * base.height * scale * scale;
    if (area > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / area);

    const viewport = page.getViewport({ scale });
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return page.render({ canvasContext: ctx, viewport });
}
