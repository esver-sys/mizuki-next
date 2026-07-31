export interface PostFrontmatter {
  title: string;
  published: Date;
  updated?: Date;
  draft: boolean;
  description: string;
  image: string;
  tags: string[];
  category: string;
  lang: string;
  pinned: boolean;
  comment: boolean;
  priority?: number;
  author: string;
  sourceLink: string;
  licenseName: string;
  licenseUrl: string;
  encrypted: boolean;
  password: string;
  passwordHint: string;
  hideHomeContent?: boolean;
  alias?: string;
  permalink?: string;
}

export interface MarkdownHeading {
  depth: number;
  slug: string;
  text: string;
}

export interface PostEntry {
  id: string;
  slug: string;
  filePath: string;
  body: string;
  data: PostFrontmatter;
  url: string;
  cover?: string;
  words: number;
  minutes: number;
  prev?: PostSummary;
  next?: PostSummary;
}

export type PostSummary = Omit<PostEntry, "body" | "prev" | "next">;

export interface RenderedMarkdown {
  html: string;
  headings: MarkdownHeading[];
}
