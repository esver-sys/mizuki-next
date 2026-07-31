export default function Loading() {
  return (
    <div className="fixed inset-x-0 top-0 z-[9999] h-[3px] overflow-hidden bg-transparent">
      <div className="h-full w-2/3 animate-[loading_1.2s_ease-in-out_infinite] bg-[var(--primary)]" />
    </div>
  );
}
