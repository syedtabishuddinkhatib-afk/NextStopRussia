"use client";

import { useEffect, useRef } from "react";
import { Bold, Italic, List, ListOrdered, Heading2, Quote, Link2 } from "lucide-react";

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Start typing content here...",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || "";
    }
  }, [value]);

  function exec(cmd: string, arg?: string) {
    document.execCommand(cmd, false, arg);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  }

  function addLink() {
    const url = window.prompt("Enter link URL (https://... or /path):");
    if (!url) return;
    exec("createLink", url);
  }

  const btn = "rounded p-1.5 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors";

  return (
    <div className="rounded-lg border border-slate-300 overflow-hidden bg-white">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5">
        <button type="button" onClick={() => exec("formatBlock", "<h2>")} className={btn} title="Heading">
          <Heading2 className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("bold")} className={btn} title="Bold">
          <Bold className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("italic")} className={btn} title="Italic">
          <Italic className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("insertUnorderedList")} className={btn} title="Bullet List">
          <List className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("insertOrderedList")} className={btn} title="Numbered List">
          <ListOrdered className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => exec("formatBlock", "<blockquote>")} className={btn} title="Quote">
          <Quote className="h-4 w-4" />
        </button>
        <button type="button" onClick={addLink} className={btn} title="Insert Link">
          <Link2 className="h-4 w-4" />
        </button>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder={placeholder}
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
        className="cms-prose min-h-[160px] p-4 text-sm focus:outline-none"
      />
    </div>
  );
}
