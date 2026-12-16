"use client";

import { ChevronLeft, ChevronRight, ExternalLink, MessageSquareText, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { isLocalImage } from "@/lib/image-src";
import { Button } from "@/components/ui/button";

export interface ViewerImage {
  id: string;
  url: string;
  caption: string;
  createdAt: string;
  by: string;
}

interface ImageViewerProps {
  images: ViewerImage[];
  /** Which image to open on, or null when closed. */
  startId: string | null;
  onClose: () => void;
  /** Closes the viewer and scrolls the chat to this photo's message. */
  onShowInChat?: (messageId: string) => void;
}

const when = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));

/** Photos open over the chat, with arrows between them, instead of in a new browser tab. */
export function ImageViewer({ images, startId, onClose, onShowInChat }: ImageViewerProps) {
  return createPortalSafe(
    <AnimatePresence>
      {startId && <ViewerBody images={images} key="viewer" onClose={onClose} onShowInChat={onShowInChat} startId={startId} />}
    </AnimatePresence>,
  );
}

function createPortalSafe(node: ReactNode) {
  return typeof document === "undefined" ? null : createPortal(node, document.body);
}

function ViewerBody({ images, startId, onClose, onShowInChat }: { images: ViewerImage[]; startId: string; onClose: () => void; onShowInChat?: (messageId: string) => void }) {
  const [index, setIndex] = useState(() => Math.max(0, images.findIndex((image) => image.id === startId)));
  const image = images[index];
  const count = images.length;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") setIndex((value) => Math.max(0, value - 1));
      if (event.key === "ArrowRight") setIndex((value) => Math.min(count - 1, value + 1));
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [count, onClose]);

  if (!image) return null;

  return (
    <motion.div
      animate={{ opacity: 1 }}
      aria-label="Photo viewer"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex flex-col bg-black/90 text-white backdrop-blur-sm"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      transition={{ duration: 0.16 }}
    >
      <div className="flex shrink-0 items-center gap-3 px-3 py-2.5 sm:px-5" onClick={(event) => event.stopPropagation()}>
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-sm font-semibold">{image.by}</strong>
          <small className="truncate text-xs text-white/70">
            {when(image.createdAt)}
            {count > 1 && ` · ${index + 1} of ${count}`}
          </small>
        </span>
        {onShowInChat && (
          <Button
            className="border-white/25 bg-white/10 text-white hover:bg-white/20"
            onClick={() => {
              onClose();
              onShowInChat(image.id);
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            <MessageSquareText size={15} /> <span className="hidden sm:inline">Show in chat</span>
          </Button>
        )}
        <Button asChild className="text-white hover:bg-white/15" size="icon-sm" title="Open the original" variant="ghost">
          <a aria-label="Open the original in a new tab" href={image.url} rel="noopener noreferrer" target="_blank">
            <ExternalLink size={16} />
          </a>
        </Button>
        <Button aria-label="Close" className="text-white hover:bg-white/15" onClick={onClose} size="icon-sm" type="button" variant="ghost">
          <X size={18} />
        </Button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-2 sm:px-16">
        <motion.div
          animate={{ opacity: 1, scale: 1 }}
          className="relative h-full w-full"
          initial={{ opacity: 0, scale: 0.98 }}
          key={image.id}
          onClick={(event) => event.stopPropagation()}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          <Image alt={image.caption || "Shared photo"} className="object-contain" fill sizes="100vw" src={image.url} unoptimized={isLocalImage(image.url)} />
        </motion.div>

        {index > 0 && (
          <button aria-label="Previous photo" className="absolute left-2 grid size-10 place-items-center rounded-full bg-white/10 transition-colors duration-150 hover:bg-white/20 sm:left-4" onClick={(event) => { event.stopPropagation(); setIndex(index - 1); }} type="button">
            <ChevronLeft size={20} />
          </button>
        )}
        {index < count - 1 && (
          <button aria-label="Next photo" className="absolute right-2 grid size-10 place-items-center rounded-full bg-white/10 transition-colors duration-150 hover:bg-white/20 sm:right-4" onClick={(event) => { event.stopPropagation(); setIndex(index + 1); }} type="button">
            <ChevronRight size={20} />
          </button>
        )}
      </div>

      {image.caption && (
        <p className="shrink-0 px-4 pb-4 text-center text-sm text-white/85" onClick={(event) => event.stopPropagation()}>
          {image.caption}
        </p>
      )}
    </motion.div>
  );
}
