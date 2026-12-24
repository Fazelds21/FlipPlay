<?php

namespace Database\Seeders;

use App\Models\Genre;
use App\Models\Media;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class MediaApiSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $query = '
            query {
                Page(page: 1, perPage: 25) {
                    media(sort: POPULARITY_DESC) {
                        id
                        type
                        format
                        title {
                            romaji
                            english
                        }
                        description
                        coverImage {
                            large
                        }
                        episodes
                        chapters
                        volumes
                        seasonYear
                        averageScore
                        genres
                    }
                }
            }
        ';

        $medialist = [];

        try {
            $response = Http::timeout(10)->withoutVerifying()->post('https://graphql.anilist.co', [
                'query' => $query,
            ]);

            if ($response->successful()) {
                $medialist = $response->json('data.Page.media') ?? [];
            }
        } catch (\Throwable $e) {
            // Fallback offline data if external API times out or is unreachable
        }

        // If AniList API fails or is offline, use curated sample dataset
        if (empty($medialist)) {
            $medialist = [
                [
                    'id' => 101,
                    'type' => 'ANIME',
                    'format' => 'TV',
                    'title' => ['english' => 'After Rain', 'romaji' => 'Ame no Ato'],
                    'description' => 'Kisah romansa dan refleksi diri di tengah musim hujan kota Tokyo.',
                    'coverImage' => ['large' => 'https://images.unsplash.com/photo-1621139151681-5ac8d73128ce?w=900'],
                    'episodes' => 12,
                    'chapters' => null,
                    'volumes' => null,
                    'seasonYear' => 2024,
                    'averageScore' => 98,
                    'genres' => ['Romance', 'Slice of Life'],
                ],
                [
                    'id' => 102,
                    'type' => 'ANIME',
                    'format' => 'TV',
                    'title' => ['english' => 'Neon Hours', 'romaji' => 'Neon no Jikan'],
                    'description' => 'Misteri kehidupan malam para pemuda di gemerlap kota metropolitan Tokyo dengan teknologi cyberpunk.',
                    'coverImage' => ['large' => 'https://images.unsplash.com/photo-1611275687411-7c8a01a7a50a?w=900'],
                    'episodes' => 8,
                    'chapters' => null,
                    'volumes' => null,
                    'seasonYear' => 2023,
                    'averageScore' => 96,
                    'genres' => ['Drama', 'Mystery', 'Sci-Fi'],
                ],
                [
                    'id' => 103,
                    'type' => 'MANGA',
                    'format' => 'MANGA',
                    'title' => ['english' => 'Luminous', 'romaji' => 'Luminous Manga'],
                    'description' => 'Perjalanan magis seorang penyihir muda mencari lentera cahaya kuno untuk menyelamatkan kerajaannya.',
                    'coverImage' => ['large' => 'https://images.unsplash.com/photo-1519791883288-dc8bd696e667?w=900'],
                    'episodes' => null,
                    'chapters' => 32,
                    'volumes' => 4,
                    'seasonYear' => 2022,
                    'averageScore' => 99,
                    'genres' => ['Action', 'Fantasy'],
                ],
                [
                    'id' => 104,
                    'type' => 'MANGA',
                    'format' => 'NOVEL',
                    'title' => ['english' => 'Midnight Letters', 'romaji' => "Shin'ya no Tegami"],
                    'description' => 'Surat-surat misterius yang dikirimkan di tengah malam mengubah takdir penerimanya selamanya.',
                    'coverImage' => ['large' => 'https://images.unsplash.com/photo-1697029749544-ffa7f15f9dd0?w=900'],
                    'episodes' => null,
                    'chapters' => 24,
                    'volumes' => 4,
                    'seasonYear' => 2023,
                    'averageScore' => 97,
                    'genres' => ['Drama', 'Mystery'],
                ],
                [
                    'id' => 105,
                    'type' => 'MANGA',
                    'format' => 'MANGA',
                    'title' => ['english' => 'After Rain (Manga)', 'romaji' => 'Ame no Ato (Manga)'],
                    'description' => 'Karya asli After Rain yang memuat babak kelanjutan setelah musim gugur dan kelulusan SMA.',
                    'coverImage' => ['large' => 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=900'],
                    'episodes' => null,
                    'chapters' => 65,
                    'volumes' => 8,
                    'seasonYear' => 2021,
                    'averageScore' => 98,
                    'genres' => ['Romance', 'Slice of Life'],
                ],
                [
                    'id' => 106,
                    'type' => 'ANIME',
                    'format' => 'TV',
                    'title' => ['english' => 'Frieren: Beyond Journey\'s End', 'romaji' => 'Sousou no Frieren'],
                    'description' => 'Penyihir elf Frieren memulai perjalanan baru untuk memahami makna kehidupan dan manusia setelah kelompok pahlawan mengalahkan Raja Iblis.',
                    'coverImage' => ['large' => 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=900'],
                    'episodes' => 28,
                    'chapters' => null,
                    'volumes' => null,
                    'seasonYear' => 2023,
                    'averageScore' => 99,
                    'genres' => ['Adventure', 'Drama', 'Fantasy'],
                ],
            ];
        }

        foreach ($medialist as $item) {
            $type = 'anime';
            if (($item['format'] ?? '') === 'NOVEL') {
                $type = 'lightnovel';
            } elseif (($item['type'] ?? '') === 'MANGA') {
                $type = 'manga';
            }

            $media = Media::updateOrCreate(
                ['external_id' => 'anilist-'.$item['id']],
                [
                    'title' => $item['title']['english'] ?? $item['title']['romaji'],
                    'original_title' => $item['title']['romaji'] ?? null,
                    'slug' => Str::slug(($item['title']['english'] ?? $item['title']['romaji']).'-'.$item['id']),
                    'type' => $type,
                    'status' => 'completed',
                    'synopsis' => strip_tags($item['description'] ?? ''),
                    'cover_image' => $item['coverImage']['large'] ?? null,
                    'episodes' => $item['episodes'] ?? null,
                    'chapters' => $item['chapters'] ?? null,
                    'volumes' => $item['volumes'] ?? null,
                    'rating_score' => isset($item['averageScore']) ? round($item['averageScore'] / 20, 2) : 0,
                    'release_year' => $item['seasonYear'] ?? null,
                ]
            );

            if (! empty($item['genres'])) {
                $genreIds = Genre::whereIn('name', $item['genres'])->pluck('id');
                $media->genres()->syncWithoutDetaching($genreIds);
            }
        }
    }
}
