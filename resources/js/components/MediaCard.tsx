import { Link } from '@inertiajs/react';
import { Media } from '@/types';

interface Props {
    media: Media;
}

export default function MediaCard({ media }: Props) {
    const formatType = (type: string) => {
        switch (type) {
            case 'anime': return 'Anime';
            case 'manga': return 'Manga';
            case 'lightnovel': return 'Novel';
            case 'drama': return 'Drama';
            default: return type;
        }
    };

    const coverSrc = !media.cover_image
        ? 'https://images.unsplash.com/photo-1519791883288-dc8bd696e667?w=500'
        : media.cover_image.startsWith('http://') ||
            media.cover_image.startsWith('https://') ||
            media.cover_image.startsWith('/')
          ? media.cover_image
          : `/storage/${media.cover_image}`;

    return (
        <Link
            href={`/media/${media.slug}`}
            className="group flex flex-col overflow-hidden rounded-xl border border-neutral-800/80 bg-neutral-900/60 transition-all duration-200 hover:-translate-y-1 hover:border-neutral-700 hover:shadow-lg hover:shadow-black/40"
        >
            {/* Poster Image Container */}
            <div className="relative aspect-[3/4] w-full overflow-hidden bg-neutral-950">
                <img
                    src={coverSrc}
                    alt={media.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                />

                {/* Score badge top-right */}
                <div className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-neutral-950/80 px-2 py-0.5 text-xs font-bold text-amber-400 backdrop-blur-sm border border-neutral-800/80">
                    <span>★</span>
                    <span>{Number(media.rating_score).toFixed(1)}</span>
                </div>

                {/* Type pill top-left */}
                <div className="absolute left-2 top-2 rounded-md bg-red-600/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                    {formatType(media.type)}
                </div>

                {/* Bottom info on poster */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-neutral-950 via-neutral-950/60 to-transparent p-3 pt-6 flex justify-between items-end text-[11px] text-neutral-300">
                    <span>
                        {media.episodes ? `${media.episodes} Ep` : (media.chapters ? `${media.chapters} Ch` : '')}
                    </span>
                    <span>{media.release_year || ''}</span>
                </div>
            </div>

            {/* Content Details */}
            <div className="flex flex-1 flex-col p-3.5">
                <h3 className="line-clamp-1 font-semibold text-sm text-neutral-100 group-hover:text-red-400 transition-colors">
                    {media.title}
                </h3>
                {media.original_title && (
                    <p className="line-clamp-1 text-xs text-neutral-500 mt-0.5">
                        {media.original_title}
                    </p>
                )}

                {/* Genre Tags */}
                {media.genres && media.genres.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                        {media.genres.slice(0, 2).map((genre) => (
                            <span
                                key={genre.id}
                                className="rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-400"
                            >
                                {genre.name}
                            </span>
                        ))}
                    </div>
                )}
            </div>
        </Link>
    );
}
