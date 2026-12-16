import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import navigation from "../../../../docs/navigation.json";
import "../docs.css";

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
  return { title: page ? `${page.title} | SketchUML Docs` : "Not found" };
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
  const index = navigation.pages.indexOf(page);
  return (
    <div className="docs-shell">
      <header className="docs-header">
        <Link href="/">SketchUML</Link>
        <span>Documentation</span>
        <Link href="/">Open editor</Link>
      </header>
      <div className="docs-layout">
        <aside className="docs-sidebar">
          <p>PROJECT GUIDE</p>
          <nav aria-label="Documentation">
            {navigation.pages.map((p) => (
              <Link
                key={p.slug}
                href={p.slug === "index" ? "/docs" : `/docs/${p.slug}`}
                aria-current={p.slug === page.slug ? "page" : undefined}
              >
                {p.title}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="docs-main">
          <div className="docs-meta">
            SketchUML / Documentation / Updated{" "}
            <time dateTime={updated}>{updated}</time>
          </div>
          <article>
            <Markdown
              remarkPlugins={[remarkGfm]}
              components={{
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
              {content}
            </Markdown>
          </article>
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
        </main>
      </div>
    </div>
  );
}
