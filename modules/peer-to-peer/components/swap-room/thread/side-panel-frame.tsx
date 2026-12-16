"use client";

import type { ReactNode } from "react";

import { Drawer } from "@/components/app-ui/drawer";
import { cn } from "@/lib/utils";
import { CHAT_MIN_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, type SidePanel } from "./use-side-panel";

/**
 * Where the side panel lives: beside the chat with a resize handle on wide screens,
 * or in a drawer over the chat on smaller ones.
 */
export function SidePanelFrame({ panel, available, label, children }: { panel: SidePanel; available: boolean; label: string; children: (inDrawer: boolean) => ReactNode }) {
  const { isWide, isOpen, width, resizing, handleProps } = panel;
  const shown = available && isOpen;

  if (!isWide) {
    return (
      <Drawer className="max-sm:max-w-none max-sm:rounded-none max-sm:border-l-0" label={label} onClose={() => panel.toggle(false)} open={shown}>
        {children(true)}
      </Drawer>
    );
  }

  if (!available) return null;

  return (
    <>
      {shown && (
        <div
          aria-label="Resize the side panel. Use the left and right arrow keys."
          aria-orientation="vertical"
          aria-valuemax={PANEL_MAX_WIDTH}
          aria-valuemin={PANEL_MIN_WIDTH}
          aria-valuenow={width}
          className="group relative z-10 -mx-1 w-2 shrink-0 cursor-col-resize touch-none focus-visible:outline-none"
          onPointerCancel={handleProps.onPointerUp}
          role="separator"
          tabIndex={0}
          title="Drag to resize. Double-click to reset."
          {...handleProps}
        >
          <span className={cn("absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-(--line) transition-[background-color,width] duration-150 group-hover:w-0.5 group-hover:bg-(--primary-solid) group-focus-visible:w-0.5 group-focus-visible:bg-(--primary-solid)", resizing && "w-0.5 bg-(--primary-solid)")} />
          <span className={cn("absolute top-1/2 left-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--line-strong) transition-colors duration-150 group-hover:bg-(--primary-solid)", resizing && "bg-(--primary-solid)")} />
        </div>
      )}
      <aside
        aria-hidden={!shown}
        aria-label={label}
        className={cn("h-full shrink-0 overflow-hidden bg-(--page-cool) ease-smooth motion-reduce:transition-none", !resizing && "transition-[width] duration-300")}
        inert={!shown}
        style={{ width: shown ? width : 0, maxWidth: `calc(100% - ${CHAT_MIN_WIDTH}px)` }}
      >
        <div className="h-full min-w-[300px]" style={{ width }}>{children(false)}</div>
      </aside>
    </>
  );
}
