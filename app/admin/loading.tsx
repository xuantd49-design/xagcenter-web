export default function Loading() {
  return (
    <div role="status" aria-label="Đang tải" className="animate-pulse space-y-4">
      <div className="h-8 w-56 bg-card rounded-lg" /><div className="h-10 w-full max-w-md bg-card rounded-lg" />
      <div className="bg-card rounded-xl border border-line divide-y divide-line/60">{Array.from({ length: 8 }, (_, i) => <div key={i} className="h-12" />)}</div>
    </div>
  );
}
