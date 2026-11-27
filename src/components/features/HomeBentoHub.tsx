import Link from "next/link";
import {
  Archive,
  ArrowRight,
  BookOpen,
  Bot,
  Camera,
  Code2,
  Compass,
  Film,
  FolderGit2,
  ImageIcon,
  Layers,
  Laptop,
  MessageSquareQuote,
  Sparkles,
  Tv,
  Users,
  Wrench,
} from "lucide-react";
import { profileConfig, siteConfig } from "@/config";
import { getDiaryList } from "@/data/diary";
import { getFeaturedProjects, projectsData } from "@/data/projects";
import { toolsData } from "@/data/tools";
import { getAlbums } from "@/lib/albums";
import { categoryList, getAllPosts } from "@/lib/content";
import { SiteImage } from "@/components/ui/SiteImage";

export async function HomeBentoHub() {
  const [posts, categories, albums] = await Promise.all([
    getAllPosts(),
    categoryList(),
    siteConfig.featurePages.albums ? getAlbums() : Promise.resolve([]),
  ]);

  const publicPosts = posts.filter((post) => !post.data.encrypted);
  const redisCount = categories.find((item) => item.name === "Redis")?.count ?? 0;
  const aiGuide = publicPosts.find((post) => post.slug === "ai_learn");
  const featuredProject = getFeaturedProjects()[0] ?? projectsData[0];
  const latestMoment = siteConfig.featurePages.diary ? getDiaryList(1)[0] : undefined;
  const publicAlbum = albums.find((album) => !album.protected) ?? albums[0];

  const portalItems = [
    {
      enabled: true,
      href: "/archive/",
      title: "文章归档",
      desc: `按时间与标签浏览 ${publicPosts.length} 篇内容`,
      icon: Archive,
    },
    {
      enabled: siteConfig.featurePages.skills,
      href: "/skills/",
      title: "技术栈",
      desc: "前端、全栈与工程化能力图谱",
      icon: Code2,
    },
    {
      enabled: siteConfig.featurePages.aiTools,
      href: "/ai-tools/",
      title: "AI 工具箱",
      desc: "日常高频使用的 AI 效率工具",
      icon: Bot,
    },
    {
      enabled: siteConfig.featurePages.friends,
      href: "/friends/",
      title: "收藏站点",
      desc: "精选文档、框架与开发资源",
      icon: Users,
    },
    {
      enabled: siteConfig.featurePages.anime,
      href: "/anime/",
      title: "追番记录",
      desc: "在看与补完的二次元清单",
      icon: Tv,
    },
    {
      enabled: siteConfig.featurePages.devices,
      href: "/devices/",
      title: "我的设备",
      desc: "日常开发与数码装备清单",
      icon: Laptop,
    },
  ].filter((item) => item.enabled);

  return (
    <div className="home-hub space-y-4">
      {/* 1. 欢迎名片 Bento */}
      <section className="card-base home-hub-card home-hub-hero p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--line-divider)] bg-[var(--btn-regular-bg)] px-3 py-1 text-xs font-semibold text-[var(--deep-text)] dark:text-white/85">
            <span className="home-hub-status-dot" aria-hidden="true" />
            个人数字空间 · Digital Garden
          </span>
          <span className="text-xs font-medium text-[var(--content-meta)]">{siteConfig.title}</span>
        </div>

        <div className="mt-4 space-y-2">
          <h2 className="text-90 text-2xl font-bold tracking-tight sm:text-3xl">
            你好，欢迎来到 {profileConfig.name} 的小站
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--content-meta)]">
            这里收纳着我的技术专题、实用本地小工具、开源项目与生活片段。文章已统一归整至归档与专题入口，按需探索即可。
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Link
            href="/archive/"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:opacity-95"
          >
            <Archive size={16} />
            <span>浏览全部文章</span>
            <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-xs">
              {publicPosts.length}
            </span>
          </Link>
          {siteConfig.featurePages.tools && (
            <Link
              href="/tools/media-converter/"
              className="btn-regular inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all hover:-translate-y-0.5 hover:text-[var(--primary)]"
            >
              <Sparkles size={15} className="text-[var(--primary)]" />
              <span>媒体格式转换</span>
            </Link>
          )}
          <Link
            href="/about/"
            className="btn-plain inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[var(--line-divider)] px-3.5 py-2 text-sm font-medium"
          >
            <span>关于本站</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        {/* 轻量化数字概览条 */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[var(--line-divider)] pt-4 sm:grid-cols-4">
          <Link
            href="/archive/"
            className="rounded-xl bg-[var(--btn-regular-bg)]/65 px-3 py-2.5 transition-colors hover:bg-[var(--btn-regular-bg)]"
          >
            <div className="text-lg font-bold text-[var(--primary)]">{publicPosts.length}</div>
            <div className="text-xs text-[var(--content-meta)]">归档文章</div>
          </Link>
          <Link
            href="/archive/?category=Redis"
            className="rounded-xl bg-[var(--btn-regular-bg)]/65 px-3 py-2.5 transition-colors hover:bg-[var(--btn-regular-bg)]"
          >
            <div className="text-lg font-bold text-[var(--primary)]">{categories.length}</div>
            <div className="text-xs text-[var(--content-meta)]">知识分类</div>
          </Link>
          {siteConfig.featurePages.tools && (
            <Link
              href="/tools/"
              className="rounded-xl bg-[var(--btn-regular-bg)]/65 px-3 py-2.5 transition-colors hover:bg-[var(--btn-regular-bg)]"
            >
              <div className="text-lg font-bold text-[var(--primary)]">{toolsData.length}</div>
              <div className="text-xs text-[var(--content-meta)]">本地工具台</div>
            </Link>
          )}
          {siteConfig.featurePages.albums && (
            <Link
              href="/albums/"
              className="rounded-xl bg-[var(--btn-regular-bg)]/65 px-3 py-2.5 transition-colors hover:bg-[var(--btn-regular-bg)]"
            >
              <div className="text-lg font-bold text-[var(--primary)]">{albums.length}</div>
              <div className="text-xs text-[var(--content-meta)]">精选相册</div>
            </Link>
          )}
        </div>
      </section>

      {/* 2. 知识专题 + 精选工具工作台 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <section
          className="card-base home-hub-card flex flex-col justify-between p-5 md:col-span-7"
          style={{ animationDelay: "60ms" }}
        >
          <div>
            <header className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--primary)]">
                  <BookOpen size={17} />
                </span>
                <div>
                  <h3 className="text-sm font-bold">知识专题入口</h3>
                  <p className="text-[11px] text-[var(--content-meta)]">体系化路线而非碎片信息流</p>
                </div>
              </div>
              <Link
                href="/archive/"
                className="text-xs font-medium text-[var(--primary)] hover:underline"
              >
                全部归档
              </Link>
            </header>

            <div className="space-y-2.5">
              {redisCount > 0 && (
                <Link
                  href="/posts/redis/beginner/01-getting-started/"
                  className="home-hub-interactive group flex items-center justify-between gap-3 rounded-xl bg-[var(--btn-regular-bg)]/55 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold group-hover:text-[var(--primary)]">
                        Redis 系统实战专题
                      </span>
                      <span className="rounded-md bg-[var(--primary)]/12 px-2 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                        {redisCount} 课完整路线
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-[var(--content-meta)]">
                      6 篇入门实验 + 8 篇进阶架构，覆盖持久化、分布式锁与集群排障
                    </p>
                  </div>
                  <ArrowRight size={17} className="home-hub-arrow shrink-0 text-[var(--primary)]" />
                </Link>
              )}

              {aiGuide && (
                <Link
                  href={aiGuide.url}
                  className="home-hub-interactive group flex items-center justify-between gap-3 rounded-xl bg-[var(--btn-regular-bg)]/55 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold group-hover:text-[var(--primary)]">
                        AI 全栈 16 周学习手册
                      </span>
                      <span className="rounded-md bg-[var(--card-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--content-meta)]">
                        {aiGuide.data.category || "学习笔记"}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-[var(--content-meta)]">
                      从 LLM、RAG 到 Agent 工程落地的分周实践与开源项目索引
                    </p>
                  </div>
                  <ArrowRight size={17} className="home-hub-arrow shrink-0 text-[var(--primary)]" />
                </Link>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-[var(--line-divider)] pt-3">
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/archive/?category=${encodeURIComponent(category.name)}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-regular-bg)] px-2.5 py-1 text-xs font-medium transition-colors hover:text-[var(--primary)]"
              >
                <Layers size={12} className="text-[var(--primary)]" />
                <span>{category.name}</span>
                <span className="opacity-60">{category.count}</span>
              </Link>
            ))}
          </div>
        </section>

        {siteConfig.featurePages.tools && (
          <section
            className="card-base home-hub-card flex flex-col justify-between p-5 md:col-span-5"
            style={{ animationDelay: "110ms" }}
          >
            <div>
              <header className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--primary)]">
                    <Wrench size={16} />
                  </span>
                  <h3 className="text-sm font-bold">在线工具台</h3>
                </div>
                <Link
                  href="/tools/"
                  className="text-xs font-medium text-[var(--primary)] hover:underline"
                >
                  全部工具
                </Link>
              </header>

              <p className="text-xs leading-relaxed text-[var(--content-meta)]">
                纯浏览器本地处理，文件不上传服务器。拖入任意图片或视频即可自动识别模式。
              </p>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <Link
                  href="/tools/media-converter/?mode=image"
                  className="home-hub-interactive group rounded-xl bg-[var(--btn-regular-bg)]/55 p-3"
                >
                  <ImageIcon size={18} className="mb-2 text-[var(--primary)]" />
                  <div className="text-xs font-bold group-hover:text-[var(--primary)]">
                    图片批量转码
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--content-meta)]">
                    WebP · PNG · ICO
                  </div>
                </Link>
                <Link
                  href="/tools/media-converter/?mode=video"
                  className="home-hub-interactive group rounded-xl bg-[var(--btn-regular-bg)]/55 p-3"
                >
                  <Film size={18} className="mb-2 text-[var(--primary)]" />
                  <div className="text-xs font-bold group-hover:text-[var(--primary)]">
                    视频本地编码
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--content-meta)]">
                    MP4 · WebM · FFmpeg
                  </div>
                </Link>
              </div>
            </div>

            <Link
              href="/tools/media-converter/"
              className="btn-regular mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors hover:text-[var(--primary)]"
            >
              <span>打开媒体格式转换工作台</span>
              <ArrowRight size={14} />
            </Link>
          </section>
        )}
      </div>

      {/* 3. 精选项目 + 光影相册 / 碎碎念 */}
      {(featuredProject || publicAlbum || latestMoment) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {siteConfig.featurePages.projects && featuredProject && (
            <section
              className="card-base home-hub-card flex flex-col justify-between p-5"
              style={{ animationDelay: "150ms" }}
            >
              <div>
                <header className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--primary)]">
                      <FolderGit2 size={16} />
                    </span>
                    <h3 className="text-sm font-bold">精选项目</h3>
                  </div>
                  <Link
                    href="/projects/"
                    className="text-xs font-medium text-[var(--primary)] hover:underline"
                  >
                    项目展厅
                  </Link>
                </header>

                <Link
                  href="/projects/"
                  className="home-hub-interactive group block overflow-hidden rounded-xl bg-[var(--btn-regular-bg)]/45"
                >
                  {featuredProject.image && (
                    <div className="relative aspect-[16/9] w-full overflow-hidden">
                      <SiteImage
                        fill
                        src={featuredProject.image}
                        alt={featuredProject.title}
                        sizes="(min-width: 768px) 360px, 100vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold group-hover:text-[var(--primary)]">
                        {featuredProject.title}
                      </span>
                      <ArrowRight
                        size={15}
                        className="home-hub-arrow shrink-0 text-[var(--primary)]"
                      />
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--content-meta)]">
                      {featuredProject.description}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {featuredProject.techStack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-[var(--card-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--primary)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              </div>
            </section>
          )}

          {(publicAlbum || latestMoment) && (
            <section
              className="card-base home-hub-card flex flex-col justify-between gap-3 p-5"
              style={{ animationDelay: "190ms" }}
            >
              {publicAlbum && (
                <div>
                  <header className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--primary)]">
                        <Camera size={16} />
                      </span>
                      <h3 className="text-sm font-bold">光影画册</h3>
                    </div>
                    <Link
                      href="/albums/"
                      className="text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      全部相册
                    </Link>
                  </header>

                  <Link
                    href={`/albums/${publicAlbum.id}/`}
                    className="home-hub-interactive group relative block aspect-[16/9] overflow-hidden rounded-xl"
                  >
                    <SiteImage
                      fill
                      src={publicAlbum.cover}
                      alt={publicAlbum.title}
                      sizes="(min-width: 768px) 360px, 100vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    <span className="absolute top-2.5 right-2.5 rounded-full bg-black/50 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                      {publicAlbum.photoCount} 张照片
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">{publicAlbum.title}</span>
                        <ArrowRight size={15} className="home-hub-arrow shrink-0" />
                      </div>
                      {publicAlbum.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-white/80">
                          {publicAlbum.description}
                        </p>
                      )}
                    </div>
                  </Link>
                </div>
              )}

              {latestMoment && (
                <Link
                  href="/diary/"
                  className="home-hub-interactive group flex items-start gap-3 rounded-xl bg-[var(--btn-regular-bg)]/55 p-3.5"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--card-bg)] text-[var(--primary)]">
                    <MessageSquareQuote size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold group-hover:text-[var(--primary)]">
                        近期碎碎念
                      </span>
                      <span className="text-[11px] text-[var(--content-meta)]">
                        {latestMoment.date.slice(0, 10)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--content-meta)]">
                      {latestMoment.content}
                    </p>
                  </div>
                </Link>
              )}
            </section>
          )}
        </div>
      )}

      {/* 4. 全站探索导航矩阵 */}
      <section className="card-base home-hub-card p-5" style={{ animationDelay: "230ms" }}>
        <header className="mb-3.5 flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--btn-regular-bg)] text-[var(--primary)]">
            <Compass size={16} />
          </span>
          <div>
            <h3 className="text-sm font-bold">站点探索</h3>
            <p className="text-[11px] text-[var(--content-meta)]">快速进入各个特色模块</p>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {portalItems.map((item) => {
            const ItemIcon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="home-hub-interactive group flex items-center gap-3 rounded-xl bg-[var(--btn-regular-bg)]/50 p-3"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--card-bg)] text-[var(--primary)] shadow-xs">
                  <ItemIcon size={17} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-bold group-hover:text-[var(--primary)]">
                      {item.title}
                    </span>
                    <ArrowRight
                      size={13}
                      className="home-hub-arrow shrink-0 text-[var(--content-meta)] group-hover:text-[var(--primary)]"
                    />
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--content-meta)]">
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
