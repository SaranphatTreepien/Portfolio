// Draws a PDF page onto a canvas at the resolution it is actually shown at, so the text stays sharp
// on high-density screens and when enlarged. The PDF is loaded once and reused.

const pages = new Map();

// Biggest canvas we draw (in pixels). iOS Safari refuses canvases above about 16.7 million pixels.
const MAX_PIXELS = 16_000_000;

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

// Draws the page so the canvas is `pixelWidth` real pixels wide (fewer only past MAX_PIXELS).
// Returns the pdf.js render task (cancel() it when the canvas goes away).
export function drawPageAtWidth(page, canvas, pixelWidth) {
    const base = page.getViewport({ scale: 1 });
    let scale = pixelWidth / base.width;
    const area = base.width * base.height * scale * scale;
    if (area > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / area);

    const viewport = page.getViewport({ scale });
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return page.render({ canvasContext: ctx, viewport });
}

// Draws off-screen, then copies onto `canvas` in one step, so a redraw never flashes blank.
// Returns { promise, cancel }.
export function redrawPage(page, canvas, pixelWidth) {
    const off = document.createElement("canvas");
    const task = drawPageAtWidth(page, off, pixelWidth);
    return {
        cancel: () => task.cancel(),
        promise: task.promise.then(() => {
            canvas.width = off.width;
            canvas.height = off.height;
            canvas.getContext("2d").drawImage(off, 0, 0);
        }),
    };
}
