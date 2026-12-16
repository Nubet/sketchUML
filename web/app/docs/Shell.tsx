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
  const [query, search] = useState("");
  const [entries, setEntries] = useState<Record<string, string>>({});
  const [failed, fail] = useState(false);
  const key = query.trim().toLowerCase();
  const matches = navigation.pages.filter((p) =>
    (p.title + " " + (entries[p.slug] ?? "")).toLowerCase().includes(key),
  );
  useEffect(() => {
    const active = document.querySelector("nav [aria-current]");
    active?.scrollIntoView({ block: "nearest" });
  }, [current]);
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
          <input
            type="search"
            aria-label="Search documentation"
            placeholder="Search docs…"
            value={query}
            onFocus={() => {
              if (!Object.keys(entries).length)
                fetch("/docs/search.json")
                  .then((res) => res.json())
                  .then((data) => {
                    setEntries(data);
                    fail(false);
                  })
                  .catch(() => fail(true));
            }}
            onChange={(e) => search(e.target.value)}
          />
          {failed && <p>Search limited to titles.</p>}
          {key && <p role="status">{matches.length} results</p>}
          {Array.from(new Set(matches.map((p) => p.group))).map((label) => (
            <div key={label}>
              <b>{label}</b>
              {matches
                .filter((p) => p.group === label)
                .map((p) => {
                  const id = p.slug;
                  return (
                    <Link
                      key={id}
                      onClick={() => {
                        setOpen(false);
                        search("");
                      }}
                      aria-current={id === current ? "page" : undefined}
                      href={id === "index" ? "/docs" : "/docs/" + id}
                    >
                      {id === "index" ? "Overview" : p.title}
                      {key && entries[id]?.toLowerCase().includes(key) && (
                        <small>
                          {entries[id].slice(
                            Math.max(
                              0,
                              entries[id].toLowerCase().indexOf(key) - 28,
                            ),
                            entries[id].toLowerCase().indexOf(key) +
                              key.length +
                              54,
                          )}
                        </small>
                      )}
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

export function CopyPage({ content }: { content: string }) {
  const [status, setStatus] = useState("Copy as Markdown");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [manual, setManual] = useState("");
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    const markdown = content
      .replace(/^\[(visual|scheme|family)\]\r?$/gm, (_, kind) => {
        const gallery = document.querySelector('[data-gallery="' + kind + '"]');
        const image = gallery?.querySelector("img");
        const code = gallery?.querySelector("code")?.textContent;
        return image && code
          ? [
              "![" + image.alt + "](" + image.src + ")",
              "",
              "```sh",
              code,
              "```",
            ].join("\n")
          : "";
      })
      .replace(
        /\]\((?:\.\/)?([\w-]+)\.md(?=[)#])/g,
        (_, slug) =>
          "](" +
          location.origin +
          "/docs" +
          (slug === "index" ? "" : "/" + slug),
      )
      .replace(
        /\]\(\/(diagrams|architecture|editor)\//g,
        "](" + location.origin + "/$1/",
      );
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(markdown);
      setManual("");
      setStatus("Copied");
      timer.current = setTimeout(() => setStatus("Copy as Markdown"), 2000);
    } catch {
      setManual(markdown);
      setStatus("Copy as Markdown");
    }
  }
  return (
    <>
      <button className="copy-page" onClick={copy} aria-live="polite">
        {status === "Copied" ? <Check /> : <Copy />}
        {status}
      </button>
      {manual && (
        <div className="manual-copy">
          Clipboard unavailable. Select and copy the Markdown below.
          <textarea
            aria-label="Page Markdown"
            readOnly
            value={manual}
            onFocus={(e) => e.target.select()}
          />
          <button onClick={() => setManual("")}>Close</button>
        </div>
      )}
    </>
  );
}

export function ExampleView({
  source,
  url,
  label,
}: {
  source: string;
  url?: string;
  label?: string;
}) {
  const [code, toggle] = useState(false);
  return (
    <div className="diagram-gallery">
      <div role="group" aria-label="Example view">
        {url && (
          <>
            <button aria-pressed={!code} onClick={() => toggle(false)}>
              Preview
            </button>
            <button aria-pressed={code} onClick={() => toggle(true)}>
              Code
            </button>
          </>
        )}
        <a
          href={
            "/#example=" +
            encodeURIComponent(source) +
            (/^\/diagrams\/(recipe|architecture)-/.test(url ?? "")
              ? "&look=architecture"
              : "")
          }
          target="_blank"
          rel="noreferrer"
        >
          Open in editor ↗
        </a>
      </div>
      {url && !code ? (
        <a href={url} target="_blank" rel="noreferrer">
          <img src={url} alt={label} />
        </a>
      ) : (
        <Snippet>
          <code>{source}</code>
        </Snippet>
      )}
    </div>
  );
}
