"use client";

import { ExternalLink, FileCode2, MessageSquareText, Image as ImageIcon, Link2 } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { appFetch } from "@/lib/app-api";
import { type RoomMedia } from "@/modules/peer-to-peer/lib/swap-room";
import { ImageViewer } from "@/shared/chat/image-viewer";
import { RoomInfo, Section, first } from "./room-shared";

export function ShowInChat({ onClick }: { onClick: () => void }) {
  return (
    <Button aria-label="Show in chat" className="shrink-0" onClick={onClick} size="icon-xs" title="Show in chat" type="button" variant="ghost">
      <MessageSquareText size={14} />
    </Button>
  );
}

/** Shared files for each chat, kept between visits to the tab. */
const mediaCache = new Map<string, RoomMedia>();

export function MediaTab({ info, refreshKey, onShowInChat }: { info: RoomInfo; refreshKey: number; onShowInChat: (messageId: string) => void }) {
  const [media, setMedia] = useState<RoomMedia | null>(() => mediaCache.get(info.conversationId) ?? null);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const value = await appFetch<RoomMedia>(`/api/chat/${info.conversationId}/media`);
      mediaCache.set(info.conversationId, value);
      setMedia(value);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load shared files.");
    }
  }, [info.conversationId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  if (error && !media) return <ErrorNote message={error} />;
  if (!media) return <RowsSkeleton label="Loading shared files" rows={3} />;

  if (!media.photos.length && !media.links.length && !media.code.length) {
    return (
      <div className="rounded-xl border border-(--line) bg-(--surface) p-4 text-[13px] text-(--text-muted)">
        <ImageIcon className="mb-2 text-(--text-subtle)" size={16} />
        Photos, links and code you share in the chat collect here, so you can find them later.
      </div>
    );
  }

  const who = (mine: boolean) => (mine ? "You" : first(info.partnerName));

  return (
    <div className="grid gap-3">
      {media.photos.length > 0 && (
        <Section icon={ImageIcon} meta={String(media.photos.length)} title="Photos">
          <ul className="grid grid-cols-3 gap-1.5">
            {media.photos.map((photo) => (
              <li key={photo.id}>
                <button
                  className="relative block aspect-square w-full overflow-hidden rounded-lg border border-(--line) bg-(--surface-2) focus-visible:outline-2 focus-visible:outline-(--primary-solid)"
                  onClick={() => setViewing(photo.id)}
                  title={photo.caption || `Shared by ${who(photo.mine)}`}
                  type="button"
                >
                  <Image alt={photo.caption || "Shared photo"} className="object-cover transition-transform duration-300 hover:scale-105" fill sizes="120px" src={photo.url} />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {media.links.length > 0 && (
        <Section icon={Link2} meta={String(media.links.length)} title="Links">
          <ul>
            {media.links.map((link) => (
              <li className="flex items-center gap-1" key={link.url}>
                <a className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1.5 transition-colors duration-150 hover:bg-(--surface-2)" href={link.url} rel="noopener noreferrer nofollow ugc" target="_blank" title="Open link">
                  <Link2 className="shrink-0 text-(--text-subtle)" size={15} />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-[13px] font-medium">{link.url.replace(/^https?:\/\/(www\.)?/i, "")}</span>
                    <small className="text-xs text-(--text-subtle)">{who(link.mine)}</small>
                  </span>
                  <ExternalLink className="shrink-0 text-(--text-subtle)" size={13} />
                </a>
                <ShowInChat onClick={() => onShowInChat(link.id)} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {media.code.length > 0 && (
        <Section icon={FileCode2} meta={String(media.code.length)} title="Code">
          <ul>
            {media.code.map((item) => (
              <li key={item.id}>
                <button className="flex w-full items-center gap-2.5 rounded-md p-1.5 text-left transition-colors duration-150 hover:bg-(--surface-2)" onClick={() => onShowInChat(item.id)} title="Show in chat" type="button">
                  <FileCode2 className="shrink-0 text-(--text-subtle)" size={15} />
                  <span className="grid min-w-0 flex-1">
                    <code className="truncate font-mono text-[13px]">{item.preview}</code>
                    <small className="text-xs text-(--text-subtle)">{who(item.mine)}</small>
                  </span>
                  <MessageSquareText className="shrink-0 text-(--text-subtle)" size={14} />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <ImageViewer
        images={media.photos.map((photo) => ({ id: photo.id, url: photo.url, caption: photo.caption, createdAt: photo.createdAt, by: who(photo.mine) }))}
        onClose={() => setViewing(null)}
        onShowInChat={onShowInChat}
        startId={viewing}
      />
    </div>
  );
}
