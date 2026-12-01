// Browser helper: ask our server for upload permission (admin session needed), then send the file to Cloudinary.
// Returns the image's secure URL.

export async function uploadImage(file, { folder = "portfolio" } = {}) {
    const ticketRes = await fetch("/api/upload-signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder }),
    });
    const ticket = await ticketRes.json().catch(() => ({}));
    if (!ticketRes.ok) throw new Error(ticket.error || "Upload not allowed");

    const form = new FormData();
    form.append("file", file);
    if (ticket.signed) {
        form.append("api_key", ticket.apiKey);
        form.append("timestamp", String(ticket.timestamp));
        form.append("folder", ticket.folder);
        form.append("signature", ticket.signature);
    } else {
        form.append("upload_preset", ticket.preset);
    }

    const res = await fetch(`https://api.cloudinary.com/v1_1/${ticket.cloudName}/image/upload`, { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error?.message || "Upload failed");
    return data.secure_url;
}
