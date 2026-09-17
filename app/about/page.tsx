import type { Metadata } from "next";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell } from "@/components/features/FeatureCards";
import { Comments } from "@/components/features/post-client";
import { commentConfig } from "@/config";
import { getSpec, renderMarkdown } from "@/lib/content";

const title = "About";
export const metadata: Metadata = {
  title,
  description: "About this site and its author.",
  alternates: { canonical: "/about/" },
};

export default async function AboutPage() {
  const spec = await getSpec("about");
  const markdown = await renderMarkdown(spec.body);
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle="关于本站">
        {markdown.html ? (
          <div className="markdown-shell">
            <div className="custom-md" dangerouslySetInnerHTML={{ __html: markdown.html }} />
          </div>
        ) : (
          <p className="text-50 py-8 text-center">
            About content is missing. Create content/spec/about.md to publish this page.
          </p>
        )}
      </FeaturePageShell>
      <Comments path="/about/" config={commentConfig} />
    </MainGrid>
  );
}
