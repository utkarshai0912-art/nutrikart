import { Link } from '../../lib/router';

export function AnnouncementBar({
  data,
}: {
  data: { enabled: boolean; text: string; linkText?: string; linkHref?: string } | null;
}) {
  if (!data?.enabled) return null;

  return (
    <div className="bg-[#111315] text-white text-xs py-2 px-4 border-b border-white/10">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C6F36B]" aria-hidden="true" />
        <span className="text-neutral-200 tracking-wide">{data.text}</span>
        {data.linkText && data.linkHref && (
          <Link
            to={data.linkHref}
            className="text-[#C6F36B] font-semibold underline underline-offset-4 hover:text-white"
          >
            {data.linkText}
          </Link>
        )}
      </div>
    </div>
  );
}
