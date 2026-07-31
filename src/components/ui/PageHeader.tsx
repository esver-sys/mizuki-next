export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-8">
      <div className="flex items-center gap-3">
        <span className="h-8 w-1 rounded-full bg-[var(--primary)]" />
        <h1 className="text-90 text-3xl font-bold">{title}</h1>
      </div>
      {subtitle && <p className="text-50 mt-3 ml-4">{subtitle}</p>}
    </header>
  );
}
