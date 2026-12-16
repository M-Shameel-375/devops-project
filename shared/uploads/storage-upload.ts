"use client";

/**
 * Uploads a file to a one-time Supabase Storage link from our API, with progress.
 * A failed attempt is retried, because phone connections drop now and then.
 */

const RETRIES = 2;

function putOnce(uploadUrl: string, file: File, onProgress?: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const form = new FormData();
    form.append("cacheControl", "31536000");
    form.append("", file);

    const request = new XMLHttpRequest();
    request.open("PUT", uploadUrl);
    // The storage gateway asks for the public project key on every request.
    request.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "");
    request.setRequestHeader("x-upsert", "false");
    request.upload.onprogress = (event) => event.lengthComputable && onProgress?.(Math.round((event.loaded / event.total) * 100));
    request.onload = () => (request.status >= 200 && request.status < 300 ? resolve() : reject(new Error(`Upload failed (${request.status}).`)));
    request.onerror = () => reject(new Error("The connection dropped while sending the photo."));
    request.ontimeout = () => reject(new Error("Sending the photo took too long."));
    request.timeout = 120_000;
    request.send(form);
  });
}

export async function uploadToStorage(getTicket: () => Promise<{ uploadUrl: string; publicUrl: string }>, file: File, onProgress?: (percent: number) => void) {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      // Each try gets a fresh link, since a link works only once.
      const ticket = await getTicket();
      await putOnce(ticket.uploadUrl, file, onProgress);
      return ticket.publicUrl;
    } catch (error) {
      lastError = error;
      if (attempt < RETRIES) await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("The photo couldn't be sent.");
}
