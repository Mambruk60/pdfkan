import { useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/utils";

type DropzoneProps = {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title: string;
  hint?: string;
  icon: ReactNode;
  disabled?: boolean;
};

export function Dropzone({ accept, multiple, onFiles, title, hint, icon, disabled }: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const take = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFiles(Array.from(list));
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div
      className={cx(
        "rounded-xl border-[1.5px] border-dashed transition-colors duration-fast",
        dragging ? "border-accent-strong bg-accent-subtle" : "border-input hover:bg-surface"
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        take(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => take(e.target.files)}
        disabled={disabled}
      />
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="flex min-h-[220px] w-full flex-col items-center justify-center gap-3 rounded-xl p-6 text-center"
      >
        <span className="grid h-14 w-14 place-items-center rounded-full bg-accent-subtle text-accent-strong">
          {icon}
        </span>
        <span className="text-base font-semibold">{title}</span>
        {hint ? <span className="text-sm text-muted">{hint}</span> : null}
      </button>
    </div>
  );
}
