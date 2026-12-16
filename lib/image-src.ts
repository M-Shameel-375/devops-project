/**
 * Photos on our storage are resized by Next.js before they're sent (see images in
 * next.config.ts). Local previews (blob: and data: urls) can't be, so they're shown as they are.
 */
export const isLocalImage = (src: string) => src.startsWith("blob:") || src.startsWith("data:");
