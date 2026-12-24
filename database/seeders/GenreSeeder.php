<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class GenreSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $genres = [];

        try {
            $response = Http::timeout(10)->withoutVerifying()->post('https://graphql.anilist.co', [
                'query' => 'query { GenreCollection }',
            ]);

            if ($response->successful()) {
                $genres = $response->json('data.GenreCollection') ?? [];
            }
        } catch (\Throwable $e) {
            // Fallback offline
        }

        if (empty($genres)) {
            $genres = [
                'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy',
                'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life',
                'Sports', 'Supernatural', 'Thriller',
            ];
        }

        $dataToInsert = [];
        foreach ($genres as $name) {
            if (in_array($name, ['Hentai'])) {
                continue;
            }
            $dataToInsert[] = [
                'name' => $name,
                'slug' => Str::slug($name),
            ];
        }

        DB::table('genres')->insertOrIgnore($dataToInsert);
    }
}
