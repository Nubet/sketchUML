"use client";
import { useEffect, useState, useRef, type ReactNode } from "react";
import { Moon, Sun, Menu, Check, Copy, ArrowLeft, X } from "lucide-react";
import Link from "next/link";
import Brand from "../../components/Brand";
import navigation from "../../../docs/navigation.json";

export function Snippet({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [status, set] = useState("Copy");
  return (
    <div className="snippet">
      <button
        aria-label="Copy code"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(ref.current?.textContent ?? "");
            set("Copied");
          } catch {
            set("Select text");
          }
          setTimeout(() => set("Copy"), 1800);
        }}
      >
        {status === "Copied" ? <Check /> : <Copy />}
        {status}
      </button>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}
export function Shell({
  current,
  children,
}: {
  current: string;
  children: ReactNode;
}) {
  const [dark, setDark] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setDark(localStorage.getItem("theme") === "dark");
    } catch {}
  }, []);
  return (
    <main
      className={"docs-shell" + (dark ? " dark" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <header>
        <button
          className="docs-toggle"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <Link href="/">
          <Brand />
        </Link>
        <i />
        <Link href="/docs">Docs</Link>
        <div className="space" />
        <button
          aria-label="Switch theme"
          onClick={() => {
            setDark(!dark);
            try {
              localStorage.setItem("theme", dark ? "light" : "dark");
            } catch {}
          }}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        <Link className="editor-link" href="/">
          <ArrowLeft size={15} />
          Editor
        </Link>
      </header>
      <div className="docs-layout">
        <nav className={open ? "shown" : ""} aria-label="Documentation">
          {Object.entries({
            "Get started": [
              "index",
              "getting-started",
              "capabilities",
              "web-editor",
            ],
            Guides: ["styling", "recipes", "agents"],
            Reference: ["cli", "configuration", "troubleshooting"],
            Project: ["architecture", "development"],
          }).map(([label, ids]) => (
            <div key={label}>
              <b>{label}</b>
              {ids.map((id) => {
                const p = navigation.pages.find((p) => p.slug === id)!;
                return (
                  <Link
                    key={id}
                    onClick={() => setOpen(false)}
                    aria-current={id === current ? "page" : undefined}
                    href={id === "index" ? "/docs" : "/docs/" + id}
                  >
                    {id === "index" ? "Overview" : p.title}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="docs-scroll" key={current}>
          {children}
        </div>
      </div>
    </main>
  );
}
