"use client";

import { Download, Eraser, Highlighter, Pencil, Trash2, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";

import { cn } from "@/lib/utils";
import type { BoardStroke, BoardTool, SharedBoard } from "./use-shared-board";

type Tool = BoardTool;
type Stroke = Omit<BoardStroke, "author">;

// Pen colours come from the design tokens, read from the page at runtime.
const COLOR_TOKENS = ["--call-text", "--primary-solid", "--info", "--accent-2", "--danger", "--warning"];
const SIZES = [2, 4, 8];

/**
 * The whiteboard both people in the call share. Lines show up on the other screen as they're
 * drawn; each person can undo their own lines, and either can clear the board.
 */
export function CallWhiteboard({ board, partnerName, onClose }: { board: SharedBoard; partnerName: string; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const drawing = useRef<Stroke | null>(null);
  // The board only opens in the browser, after a click, so the page's styles are there to read.
  const [palette] = useState<string[]>(() => {
    if (typeof document === "undefined") return [];
    const styles = getComputedStyle(document.documentElement);
    // Two tokens can resolve to the same colour, so each colour shows once.
    return [...new Set(COLOR_TOKENS.map((token) => styles.getPropertyValue(token).trim()).filter(Boolean))];
  });
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(() => palette[0] ?? "");
  const [size, setSize] = useState(SIZES[1]);
  const { count, hasMine: mine } = board;

  // Points are kept as a share of the board's width, so both screens show the same shape.
  const paint = useCallback((context: CanvasRenderingContext2D, stroke: Stroke) => {
    if (stroke.points.length === 0) return;
    const width = boxRef.current?.clientWidth ?? 1;
    context.save();
    context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
    context.globalAlpha = stroke.tool === "marker" ? 0.35 : 1;
    context.strokeStyle = stroke.color;
    context.lineWidth = stroke.tool === "marker" ? stroke.size * 4 : stroke.tool === "eraser" ? stroke.size * 5 : stroke.size;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    stroke.points.forEach((point, index) => (index ? context.lineTo(point.x * width, point.y * width) : context.moveTo(point.x * width, point.y * width)));
    if (stroke.points.length === 1) context.lineTo(stroke.points[0].x * width + 0.1, stroke.points[0].y * width);
    context.stroke();
    context.restore();
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    board.strokes.current.forEach((stroke) => paint(context, stroke));
    if (drawing.current) paint(context, drawing.current);
  }, [paint, board.strokes]);

  // The partner drew, undid or cleared something.
  useEffect(() => {
    redraw();
  }, [board.version, redraw]);

  // Let the partner know, so they can open the board too.
  useEffect(() => {
    board.announceOpen();
    // Once, when the board opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sharp lines on high-density screens, and a redraw when the board changes size.
  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      canvas.width = box.clientWidth * ratio;
      canvas.height = box.clientHeight * ratio;
      canvas.getContext("2d")?.setTransform(ratio, 0, 0, ratio, 0, 0);
      redraw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    return () => observer.disconnect();
  }, [redraw]);

  const point = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const width = rect.width || 1;
    return { x: (event.clientX - rect.left) / width, y: (event.clientY - rect.top) / width };
  };

  function down(event: PointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, tool, color, size, points: [point(event)] };
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    const stroke = drawing.current;
    const context = canvasRef.current?.getContext("2d");
    if (!stroke || !context) return;
    stroke.points.push(point(event));
    board.draw(stroke, false);
    redraw();
    paint(context, stroke);
  }

  function up() {
    if (!drawing.current) return;
    const stroke = drawing.current;
    drawing.current = null;
    board.draw(stroke, true);
  }

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Saved on the call's background colour, so dark lines stay visible.
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    const context = copy.getContext("2d");
    if (!context) return;
    context.fillStyle = getComputedStyle(canvas).getPropertyValue("--call-surface").trim() || "black";
    context.fillRect(0, 0, copy.width, copy.height);
    context.drawImage(canvas, 0, 0);
    Object.assign(document.createElement("a"), { href: copy.toDataURL("image/png"), download: "skill-verse-whiteboard.png" }).click();
  }

  const toolButton = (id: Tool, Icon: typeof Pencil, label: string) => (
    <button aria-label={label} aria-pressed={tool === id} className={cn("grid size-9 place-items-center rounded-lg transition-colors duration-150", tool === id ? "bg-(--primary-solid) text-(--on-primary)" : "hover:bg-(--call-surface-2)")} onClick={() => setTool(id)} title={label} type="button">
      <Icon size={17} />
    </button>
  );

  return (
    <div className="relative size-full overflow-hidden rounded-xl bg-(--call-surface) bg-[radial-gradient(var(--call-line)_1px,transparent_1px)] bg-size-[24px_24px]" ref={boxRef}>
      <canvas aria-label="Whiteboard. Draw with your mouse, pen or finger." className={cn("absolute inset-0 size-full touch-none", tool === "eraser" ? "cursor-cell" : "cursor-crosshair")} onPointerCancel={up} onPointerDown={down} onPointerMove={move} onPointerUp={up} ref={canvasRef} />

      <div className="absolute top-3 left-1/2 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center gap-1 rounded-xl border border-(--call-line) bg-(--call-bg) p-1.5 shadow-(--shadow-lg)">
        {toolButton("pen", Pencil, "Pen")}
        {toolButton("marker", Highlighter, "Highlighter")}
        {toolButton("eraser", Eraser, "Eraser")}
        <span className="mx-1 h-6 w-px bg-(--call-line)" />
        {palette.map((value) => (
          <button aria-label="Pen colour" aria-pressed={color === value} className={cn("size-6 rounded-full ring-2 ring-offset-2 ring-offset-(--call-bg) transition", color === value ? "ring-(--call-text)" : "ring-transparent")} key={value} onClick={() => { setColor(value); if (tool === "eraser") setTool("pen"); }} style={{ background: value }} type="button" />
        ))}
        <span className="mx-1 h-6 w-px bg-(--call-line)" />
        {SIZES.map((value) => (
          <button aria-label={`Line size ${value}`} aria-pressed={size === value} className={cn("grid size-8 place-items-center rounded-lg", size === value ? "bg-(--call-surface-2)" : "hover:bg-(--call-surface-2)")} key={value} onClick={() => setSize(value)} type="button">
            <span className="rounded-full bg-(--call-text)" style={{ width: value + 2, height: value + 2 }} />
          </button>
        ))}
        <span className="mx-1 h-6 w-px bg-(--call-line)" />
        <button aria-label="Undo" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2) disabled:opacity-40" disabled={!mine} onClick={board.undo} title="Undo your last line" type="button"><Undo2 size={17} /></button>
        <button aria-label="Clear the board" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2) disabled:opacity-40" disabled={!count} onClick={board.clear} title="Clear for both of you" type="button"><Trash2 size={17} /></button>
        <button aria-label="Save as image" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2) disabled:opacity-40" disabled={!count} onClick={download} title="Save as image" type="button"><Download size={17} /></button>
        <button aria-label="Close the whiteboard" className="grid size-9 place-items-center rounded-lg hover:bg-(--call-surface-2)" onClick={onClose} title="Close (W)" type="button"><X size={17} /></button>
      </div>
      {count === 0 && <p className="pointer-events-none absolute inset-x-4 bottom-6 text-center text-sm text-(--call-muted)">Draw anywhere. {partnerName} sees it live, and can draw too. The board lasts for this call.</p>}
    </div>
  );
}
