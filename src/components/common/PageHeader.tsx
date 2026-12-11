/** Screen title. Each screen has exactly one h1. */
export function PageHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[1.75rem] leading-tight font-bold md:text-[2.25rem]">{title}</h1>
      {action}
    </div>
  );
}
