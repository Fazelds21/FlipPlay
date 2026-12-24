<?php

namespace Database\Seeders;

use App\Models\Genre;
use App\Models\Media;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Seeder katalog media FlipPlay.
 *
 * Perbaikan dibanding MediaApiSeeder (Modul 4):
 * MediaApiSeeder menarik AniList tanpa filter tipe sehingga hasilnya
 * didominasi anime dan tab Manga / Light Novel menjadi kosong.
 *
 * Seeder ini menarik data PER TIPE (ANIME, MANGA, NOVEL) secara terpisah,
 * serta menyediakan dataset fallback offline yang lengkap agar katalog
 * manga & light novel tetap terisi meskipun AniList tidak dapat diakses.
 */
class MediaCatalogSeeder extends Seeder
{
    /**
     * Konfigurasi per tipe: [MediaType AniList, format target, tipe internal]
     *
     * @var array<int, array{anilist_type: string, format: ?string, internal: string, pages: int}>
     */
    protected array $typeMap = [
        ['anilist_type' => 'ANIME', 'format' => null,    'internal' => 'anime',      'pages' => 2],
        ['anilist_type' => 'MANGA', 'format' => 'MANGA', 'internal' => 'manga',      'pages' => 2],
        ['anilist_type' => 'MANGA', 'format' => 'NOVEL', 'internal' => 'lightnovel', 'pages' => 2],
    ];

    public function run(): void
    {
        foreach ($this->typeMap as $config) {
            $items = $this->fetchFromAniList($config['anilist_type'], $config['format'], $config['pages']);

            // Fallback offline bila API gagal / kosong
            if (empty($items)) {
                $items = $this->fallbackFor($config['internal']);
            }

            foreach ($items as $item) {
                $this->persist($item, $config['internal']);
            }
        }
    }

    /**
     * Ambil data dari AniList berdasarkan tipe & format tertentu.
     *
     * @return array<int, array<string, mixed>>
     */
    protected function fetchFromAniList(string $type, ?string $format, int $pages): array
    {
        $query = <<<'GQL'
            query ($type: MediaType, $format: MediaFormat, $page: Int) {
                Page(page: $page, perPage: 25) {
                    media(type: $type, format: $format, sort: POPULARITY_DESC, isAdult: false) {
                        id
                        type
                        format
                        title { romaji english }
                        description
                        coverImage { large extraLarge }
                        bannerImage
                        episodes
                        chapters
                        volumes
                        seasonYear
                        averageScore
                        genres
                    }
                }
            }
        GQL;

        $collected = [];

        for ($page = 1; $page <= $pages; $page++) {
            try {
                $response = Http::timeout(15)
                    ->withoutVerifying()
                    ->post('https://graphql.anilist.co', [
                        'query' => $query,
                        'variables' => [
                            'type' => $type,
                            'format' => $format,
                            'page' => $page,
                        ],
                    ]);

                if (! $response->successful()) {
                    continue;
                }

                $media = $response->json('data.Page.media') ?? [];
                $collected = array_merge($collected, $media);
            } catch (\Throwable $e) {
                // Abaikan; gunakan hasil yang sudah terkumpul / fallback
                break;
            }
        }

        return $collected;
    }

    /**
     * Dataset fallback offline per tipe (minimal 8 judul per tipe).
     *
     * @return array<int, array<string, mixed>>
     */
    protected function fallbackFor(string $internal): array
    {
        return match ($internal) {
            'manga' => $this->fallbackManga(),
            'lightnovel' => $this->fallbackLightNovel(),
            default => $this->fallbackAnime(),
        };
    }

    protected function fallbackAnime(): array
    {
        return [
            $this->fallbackItem(9001, 'ANIME', 'After Rain', 'Ame no Ato', 'Kisah romansa dan refleksi diri di tengah musim hujan kota Tokyo.', 'https://images.unsplash.com/photo-1621139151681-5ac8d73128ce?w=900', 12, null, null, 2024, 98, ['Romance', 'Slice of Life']),
            $this->fallbackItem(9002, 'ANIME', 'Neon Hours', 'Neon no Jikan', 'Misteri kehidupan malam para pemuda di gemerlap kota metropolitan dengan teknologi cyberpunk.', 'https://images.unsplash.com/photo-1611275687411-7c8a01a7a50a?w=900', 8, null, null, 2023, 96, ['Drama', 'Mystery', 'Sci-Fi']),
            $this->fallbackItem(9003, 'ANIME', 'Frieren: Beyond Journey\'s End', 'Sousou no Frieren', 'Penyihir elf Frieren memulai perjalanan memahami makna kehidupan setelah kelompok pahlawan mengalahkan Raja Iblis.', 'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=900', 28, null, null, 2023, 99, ['Adventure', 'Drama', 'Fantasy']),
            $this->fallbackItem(9004, 'ANIME', 'Skyward Oath', 'Sora no Chikai', 'Sekelompok pilot muda mempertaruhkan nyawa untuk melindungi langit terakhir umat manusia.', 'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?w=900', 24, null, null, 2022, 94, ['Action', 'Sci-Fi']),
            $this->fallbackItem(9005, 'ANIME', 'Paper Lanterns', 'Kami no Akari', 'Festival lentera di desa kecil membuka gerbang kenangan yang telah lama dikubur.', 'https://images.unsplash.com/photo-1528360983277-13d401cdc186?w=900', 12, null, null, 2021, 92, ['Supernatural', 'Drama']),
            $this->fallbackItem(9006, 'ANIME', 'Crimson Circuit', 'Akaki Kairo', 'Turnamen balap bawah tanah menentukan takdir para pembalap muda.', 'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=900', 24, null, null, 2020, 90, ['Sports', 'Action']),
            $this->fallbackItem(9007, 'ANIME', 'Quiet Ocean', 'Shizuka na Umi', 'Dua sahabat menghabiskan musim panas terakhir sebelum berpisah menuju kota besar.', 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900', 13, null, null, 2024, 95, ['Slice of Life', 'Drama']),
            $this->fallbackItem(9008, 'ANIME', 'Clockwork Witch', 'Kikai no Majo', 'Seorang penyihir mekanik memperbaiki waktu yang rusak di kota uap.', 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900', 12, null, null, 2023, 93, ['Fantasy', 'Adventure']),
        ];
    }

    protected function fallbackManga(): array
    {
        return [
            $this->fallbackItem(9101, 'MANGA', 'Luminous', 'Luminous', 'Perjalanan magis seorang penyihir muda mencari lentera cahaya kuno untuk menyelamatkan kerajaannya.', 'https://images.unsplash.com/photo-1519791883288-dc8bd696e667?w=900', null, 32, 4, 2022, 99, ['Action', 'Fantasy']),
            $this->fallbackItem(9102, 'MANGA', 'After Rain (Manga)', 'Ame no Ato (Manga)', 'Lanjutan kisah After Rain setelah musim gugur dan kelulusan SMA.', 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=900', null, 65, 8, 2021, 98, ['Romance', 'Slice of Life']),
            $this->fallbackItem(9103, 'MANGA', 'Blade of the Quiet Moon', 'Shizuka Tsuki no Yaiba', 'Seorang pendekar muda menuntut balas atas kehancuran klannya di bawah bulan purnama.', 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=900', null, 120, 14, 2019, 97, ['Action', 'Historical']),
            $this->fallbackItem(9104, 'MANGA', 'Rooftop Confessions', 'Okujou no Kokuhaku', 'Kisah cinta manis dan canggung antar penghuni atap sekolah.', 'https://images.unsplash.com/photo-1499336315816-097655dcfbda?w=900', null, 48, 6, 2023, 95, ['Romance', 'Comedy']),
            $this->fallbackItem(9105, 'MANGA', 'Iron Garden', 'Tetsu no Niwa', 'Kota yang dipenuhi taman mekanik menyimpan rahasia kelam para penjaganya.', 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=900', null, 80, 10, 2020, 94, ['Mystery', 'Sci-Fi']),
            $this->fallbackItem(9106, 'MANGA', 'The Last Cartographer', 'Saigo no Chizushi', 'Seorang pembuat peta mengarungi benua yang perlahan menghilang dari dunia.', 'https://images.unsplash.com/photo-1524661135-423995f22d0b?w=900', null, 72, 9, 2021, 96, ['Adventure', 'Fantasy']),
            $this->fallbackItem(9107, 'MANGA', 'Midnight Ramen Club', 'Mayonaka Ramen Bu', 'Klub ramen tengah malam yang menjadi tempat pelarian para pekerja lelah.', 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=900', null, 40, 5, 2022, 92, ['Slice of Life', 'Comedy']),
            $this->fallbackItem(9108, 'MANGA', 'Ash and Ink', 'Hai to Sumi', 'Seorang seniman muda menemukan bahwa lukisannya mampu mengubah kenyataan.', 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=900', null, 56, 7, 2023, 93, ['Supernatural', 'Drama']),
        ];
    }

    protected function fallbackLightNovel(): array
    {
        return [
            $this->fallbackItem(9201, 'MANGA', 'Midnight Letters', 'Shin\'ya no Tegami', 'Surat-surat misterius yang dikirimkan tengah malam mengubah takdir penerimanya.', 'https://images.unsplash.com/photo-1697029749544-ffa7f15f9dd0?w=900', null, 24, 4, 2023, 97, ['Drama', 'Mystery']),
            $this->fallbackItem(9202, 'MANGA', 'The Alchemist of Echo Valley', 'Kodama Tani no Renkinjutsushi', 'Seorang alkemis muda mencoba menghidupkan kembali lembah yang membeku oleh kutukan.', 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=900', null, 30, 5, 2022, 96, ['Fantasy', 'Adventure']),
            $this->fallbackItem(9203, 'MANGA', 'Library of Forgotten Names', 'Wasureta Na no Toshokan', 'Perpustakaan yang menyimpan nama-nama manusia yang dilupakan dunia.', 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=900', null, 22, 3, 2024, 95, ['Mystery', 'Supernatural']),
            $this->fallbackItem(9204, 'MANGA', 'A Song for the Endless Winter', 'Fuyu no Owari no Uta', 'Seorang penyanyi keliling membawa kehangatan di dunia yang terjebak musim dingin abadi.', 'https://images.unsplash.com/photo-1483664852095-d6cc6870702d?w=900', null, 28, 4, 2021, 94, ['Drama', 'Fantasy']),
            $this->fallbackItem(9205, 'MANGA', 'Reincarnated as the Villainess\'s Butler', 'Aku Yaku Reijou no Shitsuji ni Tensei', 'Seorang pria bereinkarnasi sebagai pelayan tokoh antagonis dan berusaha mengubah takdirnya.', 'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=900', null, 36, 6, 2023, 93, ['Comedy', 'Romance', 'Fantasy']),
            $this->fallbackItem(9206, 'MANGA', 'The Clockmaker\'s Daughter', 'Tokeikou no Musume', 'Putri seorang pembuat jam berjuang melawan waktu yang mulai berjalan mundur.', 'https://images.unsplash.com/photo-1501139083538-0139583c060f?w=900', null, 26, 4, 2022, 92, ['Drama', 'Sci-Fi']),
            $this->fallbackItem(9207, 'MANGA', 'Swords of the Silent Court', 'Chinmoku no Kyuutei no Ken', 'Intrik politik dan duel pedang di istana yang tak pernah mengeluarkan suara.', 'https://images.unsplash.com/photo-1516214104703-d870798883c5?w=900', null, 34, 5, 2020, 91, ['Action', 'Historical']),
            $this->fallbackItem(9208, 'MANGA', 'Where the Stars Sleep', 'Hoshi ga Nemuru Basho', 'Dua pengelana mencari tempat peristirahatan terakhir bagi bintang-bintang yang padam.', 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=900', null, 20, 3, 2024, 98, ['Adventure', 'Fantasy']),
        ];
    }

    /**
     * Helper pembentuk item fallback dengan struktur sama seperti respons AniList.
     */
    protected function fallbackItem(
        int $id,
        string $type,
        string $english,
        string $romaji,
        string $description,
        string $cover,
        ?int $episodes,
        ?int $chapters,
        ?int $volumes,
        ?int $year,
        ?int $score,
        array $genres,
    ): array {
        return [
            'id' => $id,
            'type' => $type,
            'title' => ['english' => $english, 'romaji' => $romaji],
            'description' => $description,
            'coverImage' => ['large' => $cover, 'extraLarge' => $cover],
            'bannerImage' => null,
            'episodes' => $episodes,
            'chapters' => $chapters,
            'volumes' => $volumes,
            'seasonYear' => $year,
            'averageScore' => $score,
            'genres' => $genres,
        ];
    }

    /**
     * Simpan satu item ke database secara idempotent.
     */
    protected function persist(array $item, string $internalType): void
    {
        $titleEn = $item['title']['english'] ?? null;
        $titleRo = $item['title']['romaji'] ?? null;
        $title = $titleEn ?? $titleRo ?? 'Untitled';

        // Format NOVEL dari AniList => lightnovel; MANGA => manga; ANIME => anime
        $format = $item['format'] ?? null;
        $type = $internalType;
        if ($format === 'NOVEL') {
            $type = 'lightnovel';
        } elseif (($item['type'] ?? '') === 'MANGA' && $format !== 'NOVEL') {
            $type = 'manga';
        } elseif (($item['type'] ?? '') === 'ANIME') {
            $type = 'anime';
        }

        $media = Media::updateOrCreate(
            ['external_id' => 'anilist-'.$item['id']],
            [
                'title' => $title,
                'original_title' => $titleRo,
                'slug' => Str::slug($title.'-'.$item['id']),
                'type' => $type,
                'status' => 'completed',
                'is_published' => true,
                'synopsis' => trim(strip_tags($item['description'] ?? '')),
                'cover_image' => $item['coverImage']['extraLarge']
                    ?? $item['coverImage']['large']
                    ?? null,
                'banner_image' => $item['bannerImage'] ?? null,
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
