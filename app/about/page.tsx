import type { Metadata } from "next";
import { MainGrid } from "@/components/shell/MainGrid";
import { PageHeader } from "@/components/ui/PageHeader";
import { Comments } from "@/components/features/post-client";
import { commentConfig } from "@/config";
import { getSpec, renderMarkdown } from "@/lib/content";

export const metadata: Metadata = {
  title: "About",
  description: "About this site and the Mizuki theme.",
  alternates: { canonical: "/about/" },
};
export default async function AboutPage() {
  const spec = await getSpec("about"),
    rendered = await renderMarkdown(spec.body);
  return (
    <MainGrid title="About" headings={rendered.headings}>
      <div className="card-base min-h-32 px-6 py-6 sm:px-9">
        <PageHeader title="About" />
        <div className="markdown-shell">
          <div className="custom-md" dangerouslySetInnerHTML={{ __html: rendered.html }} />
        </div>
      </div>
      <Comments path="/about/" config={commentConfig} />
    </MainGrid>
  );
}
