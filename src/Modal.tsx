import { X } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
export function Modal({
  title,
  children,
  close,
  compact = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  compact?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!,
      vv = window.visualViewport;
    function fit() {
      const h = vv?.height ?? innerHeight;
      el.style.setProperty("--visible", h + "px");
      el.style.setProperty("--offset", (vv?.offsetTop ?? 0) + "px");
      el.classList.toggle("short", h < 390);
      el.classList.toggle("tiny", h < 253);
    }
    fit();
    el.showModal();
    const input = el.querySelector<HTMLInputElement>("input[data-focus]");
    input?.focus({ preventScroll: true });
    input?.select();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    window.addEventListener("resize", fit);
    return () => {
      el.close();
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={compact ? "compact" : ""}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Fermer" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
