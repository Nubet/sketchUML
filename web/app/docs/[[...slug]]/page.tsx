import Gallery from "../Gallery";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import navigation from "../../../../docs/navigation.json";
import "../docs.css";
import { Shell, Snippet, CopyPage, ExampleView } from "../Shell";
import { Terminal, Bot, Palette, ArrowRight, BookOpen } from "lucide-react";

export const dynamicParams = false;
export function generateStaticParams() {
  return navigation.pages.map(({ slug }) => ({
    slug: slug === "index" ? [] : [slug],
  }));
}
function document(slug: string[] | undefined) {
  return navigation.pages.find((p) => p.slug === (slug?.join("/") || "index"));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const page = document((await params).slug);
  const description = page
    ? /^description: "(.+)"$/m.exec(
        readFileSync(resolve("../docs", page.file), "utf8"),
      )?.[1]
    : undefined;
  return {
    description,
    title: page ? `${page.title} | SketchUML Docs` : "Not found",
  };
}
export default async function Docs({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const page = document((await params).slug);
  if (!page) notFound();
  const raw = readFileSync(resolve("../docs", page.file), "utf8");
  const updated = /^updated: (.+)$/m.exec(raw)?.[1];
  const content = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  const examples: { source: string; url?: string; label?: string }[] = [];
  const rendered = content.replace(
    /\x60{3}plantuml\r?\n([\s\S]*?)\r?\n\x60{3}(?:\s+!\[([^\]]*)\]\((\/diagrams\/[^)]+)\))?/g,
    (_, source, label, url) =>
      "[example-" + (examples.push({ source, label, url }) - 1) + "]",
  );
  const index = navigation.pages.indexOf(page);
  const related = navigation.pages
    .filter((p) => p !== page && content.includes("(" + p.slug + ".md"))
    .slice(0, 3);
  return (
    <Shell current={page.slug}>
      <div className="docs-main">
        <div className="docs-meta">
          <span>
            Docs v{navigation.version} · Updated{" "}
            <time dateTime={updated}>{updated}</time>
          </span>
          <CopyPage key={page.slug} content={content} />
        </div>
        {index === 0 ? (
          <>
            <h1>SketchUML documentation</h1>
            <p className="intro">
              Turn PlantUML into hand-drawn diagrams in your browser or from the
              command line. Export PNG, SVG or editable Excalidraw files.
            </p>
            <p>
              <Link href="/docs/getting-started">Install the CLI →</Link> ·{" "}
              <Link href="/docs/capabilities">Browse examples →</Link> ·{" "}
              <Link href="/docs/architecture">Explore the renderer →</Link>
            </p>
            <div className="quick">
              <h2>Render your first diagram</h2>
              <p>From the project root with Node.js 24.16 or newer</p>
              <Snippet>
                <code>
                  {
                    "npm ci\nnpm run render:diagram -- examples/sequence/source.puml --output diagram.png"
                  }
                </code>
              </Snippet>
              <a
                className="diagram-preview"
                href="/diagrams/sequence.png"
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src="/diagrams/sequence.png"
                  alt="Customer places an order and the store verifies payment with the bank"
                />
              </a>
            </div>
            <div className="guides">
              {[
                [
                  BookOpen,
                  "Browser editor",
                  "Open a file, customize it and export.",
                  "web-editor",
                ],
                [
                  Palette,
                  "Visual styling",
                  "Combine presets, textures and role colors.",
                  "styling",
                ],
                [
                  Terminal,
                  "CLI reference",
                  "Find flags, supported values and defaults.",
                  "cli",
                ],
                [
                  Bot,
                  "Agent integration",
                  "Automate exports and handle JSON results.",
                  "agents",
                ],
              ].map(([Icon, title, desc, slug]) => (
                <Link key={String(slug)} href={"/docs/" + slug}>
                  <Icon size={20} />
                  <b>{String(title)}</b>
                  <ArrowRight size={16} />
                  <span>{String(desc)}</span>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <article>
            <Markdown
              remarkPlugins={[remarkGfm]}
              components={{
                h3: ({ children }) => {
                  const id = String(children)
                    .replace(/^--/, "")
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-");
                  return (
                    <h3 id={id}>
                      {children}{" "}
                      <a href={"#" + id} aria-label={"Link to " + children}>
                        #
                      </a>
                    </h3>
                  );
                },
                h2: ({ children }) => (
                  <h2
                    id={String(children)
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "")}
                  >
                    {children}
                  </h2>
                ),
                blockquote: ({ children }) => (
                  <blockquote>{children}</blockquote>
                ),
                p: ({ children }) =>
                  typeof children === "string" &&
                  /^\[example-\d+\]$/.test(children) ? (
                    <ExampleView {...examples[Number(children.slice(9, -1))]} />
                  ) : typeof children === "string" &&
                    ["[visual]", "[scheme]", "[family]"].includes(children) ? (
                    <Gallery kind={children.slice(1, -1)} />
                  ) : (
                    <p>{children}</p>
                  ),
                pre: ({ children }) => <Snippet>{children}</Snippet>,
                a: ({ href, children }) => {
                  const target = href?.replace(
                    /^(?:\.\/)?([\w-]+)\.md(?=#|$)/,
                    (_, slug: string) =>
                      slug === "index" ? "/docs" : `/docs/${slug}`,
                  );
                  return <a href={target}>{children}</a>;
                },
              }}
            >
              {rendered}
            </Markdown>
          </article>
        )}
        {index > 0 && related.length > 0 && (
          <div className="related">
            <b>Related guides</b>
            {related.map((p) => (
              <Link key={p.slug} href={"/docs/" + p.slug}>
                {p.title} →
              </Link>
            ))}
          </div>
        )}
        <footer className="docs-pagination">
          {[navigation.pages[index - 1], navigation.pages[index + 1]].map(
            (p, i) =>
              p ? (
                <Link
                  key={p.slug}
                  href={p.slug === "index" ? "/docs" : `/docs/${p.slug}`}
                >
                  <small>{i === 0 ? "Previous" : "Next"}</small>
                  {p.title}
                </Link>
              ) : (
                <span key={i} />
              ),
          )}
        </footer>
      </div>
    </Shell>
  );
}
