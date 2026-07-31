import { PAGE_SIZE } from "@/constants/constants";
import { MainGrid } from "@/components/shell/MainGrid";
import { CategoryBar, Pagination, PostList } from "@/components/features/PostList";
import { getAllPosts, toPostSummary } from "@/lib/content";

export default async function HomePage() {
  const posts = await getAllPosts(),
    pages = Math.ceil(posts.length / PAGE_SIZE);
  const summaries = posts.slice(0, PAGE_SIZE).map(toPostSummary);
  return (
    <MainGrid home>
      <CategoryBar />
      <PostList posts={summaries} />
      <Pagination current={1} pages={pages} />
    </MainGrid>
  );
}
