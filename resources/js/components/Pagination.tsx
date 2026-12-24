import { Link } from '@inertiajs/react';
import { PaginationLink } from '@/types';

interface Props {
    links: PaginationLink[];
    className?: string;
}

export default function Pagination({ links, className = '' }: Props) {
    if (links.length <= 3) return null;

    return (
        <nav className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`}>
            {links.map((link, key) => {
                if (link.url === null) {
                    return (
                        <span
                            key={key}
                            className="px-3 py-1.5 text-xs font-medium text-neutral-600 border border-neutral-800 rounded-md"
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                }

                return (
                    <Link
                        key={key}
                        href={link.url}
                        preserveScroll
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                            link.active
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800 hover:text-white'
                        }`}
                        dangerouslySetInnerHTML={{ __html: link.label }}
                    />
                );
            })}
        </nav>
    );
}
