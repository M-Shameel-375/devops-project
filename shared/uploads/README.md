# Uploads

Two ways files get uploaded, depending on what they're for.

| What | Goes to | How |
|---|---|---|
| Profile photo | UploadThing | `photo-picker.tsx` with the `profileAvatar` route (1 image, up to 4 MB) |
| Profile banner | Supabase Storage | `uploadToStorage` with a one-time link from `POST /api/me/banner` |
| Chat photo | Supabase Storage | `uploadToStorage` with a one-time link from `POST /api/chat/[id]/upload` |

## Files

| File | Runs on | Holds |
|---|---|---|
| `uploadthing.ts` | Server | The UploadThing file router. Every route checks the uploader is signed in, from the request cookies |
| `photo-picker.tsx` | Browser | Pick, preview and upload a profile photo |
| `storage-upload.ts` | Browser | `uploadToStorage(getTicket, file, onProgress)`: gets a one-time link from our API, uploads with progress, retries twice if the connection drops |

The UploadThing endpoint itself is `app/api/(shared)/uploadthing/route.ts`, and needs `UPLOADTHING_TOKEN`.

## Why one-time links for Storage

The browser never gets permission to write to Storage directly. The API route checks the
member (and, for chat photos, that they're in the chat and the file type and size are allowed),
then hands out a link that can upload **one file to one place**. Files land in the member's own
folder (banners) or the chat's folder (chat photos) with long random names.

## Adding an upload

- For a new kind of file, prefer the Storage pattern: an API route that checks the member and
  returns `{ uploadUrl, publicUrl }`, then `uploadToStorage` in the browser.
- Check the file type and size on the server, not only in the browser.
- Only accept saved URLs that point to our own storage (see `UPLOAD_URL` in `shared/chat/chat.ts`
  and `isOwnBannerUrl` in `shared/account/portfolio.ts`).
