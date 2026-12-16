/** What the app looks like while it loads: the real layout, with soft placeholders. */

const block = "animate-pulse rounded-lg bg-(--surface-3)";

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="grid gap-6" role="status">
      <div className="grid gap-2">
        <span className={`${block} h-7 w-56`} />
        <span className={`${block} h-4 w-80 max-w-full`} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <span className={`${block} h-24`} key={item} style={{ animationDelay: `${item * 120}ms` }} />
        ))}
      </div>
      <div className="grid gap-3 rounded-xl border border-(--line) bg-(--surface) p-5">
        {[0, 1, 2, 3].map((item) => (
          <div className="flex items-center gap-3" key={item}>
            <span className={`${block} size-10 shrink-0 rounded-full`} style={{ animationDelay: `${item * 90}ms` }} />
            <span className="grid flex-1 gap-2">
              <span className={`${block} h-3.5 w-2/5`} style={{ animationDelay: `${item * 90}ms` }} />
              <span className={`${block} h-3 w-3/5`} style={{ animationDelay: `${item * 90}ms` }} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="min-h-svh bg-(--page-cool)">
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-(--sidebar-bg) lg:block">
        <div className="flex h-16 items-center border-b border-(--sidebar-line) px-5"><span className="h-8 w-32 animate-pulse rounded-lg bg-(--sidebar-hover)" /></div>
        <div className="grid gap-2 p-3">
          {Array.from({ length: 9 }, (_, item) => (
            <span className="h-9 animate-pulse rounded-lg bg-(--sidebar-hover)" key={item} style={{ animationDelay: `${item * 60}ms` }} />
          ))}
        </div>
      </aside>
      <div className="lg:pl-64">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-(--line) bg-(--surface) px-4 sm:px-6">
          <span className={`${block} h-9 w-64 max-w-[50%]`} />
          <span className="flex gap-2"><span className={`${block} size-9 rounded-full`} /><span className={`${block} size-9 rounded-full`} /></span>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <PageSkeleton />
        </main>
      </div>
    </div>
  );
}
