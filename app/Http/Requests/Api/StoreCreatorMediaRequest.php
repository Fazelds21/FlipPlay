<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class StoreCreatorMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validasi pembuatan konten Creator Studio.
     *
     * File upload:
     * - cover_image  : gambar (jpg/jpeg/png/webp), maks 2 MB
     * - banner_image : gambar (jpg/jpeg/png/webp), maks 4 MB
     *
     * SVG sengaja tidak diizinkan untuk mencegah XSS berbasis SVG.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255', 'unique:media,title'],
            'original_title' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:anime,manga,lightnovel,drama'],
            'status' => ['nullable', 'in:ongoing,completed,upcoming'],
            'is_published' => ['nullable', 'boolean'],
            'synopsis' => ['nullable', 'string', 'max:5000'],
            'episodes' => ['nullable', 'integer', 'min:0'],
            'chapters' => ['nullable', 'integer', 'min:0'],
            'volumes' => ['nullable', 'integer', 'min:0'],
            'rating_score' => ['nullable', 'numeric', 'min:0', 'max:10'],
            'release_year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'genre_ids' => ['nullable', 'array'],
            'genre_ids.*' => ['integer', 'exists:genres,id'],

            // File upload
            'cover_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'banner_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi.',
            'title.unique' => 'Judul media sudah ada dan tidak boleh duplikat.',
            'type.required' => 'Jenis media wajib dipilih.',
            'type.in' => 'Jenis media harus anime, manga, lightnovel, atau drama.',

            'cover_image.image' => 'Cover harus berupa gambar.',
            'cover_image.mimes' => 'Format cover harus jpg, jpeg, png, atau webp.',
            'cover_image.max' => 'Ukuran cover maksimal 2 MB.',
            'cover_image.uploaded' => 'Gagal mengunggah cover. Pastikan ukuran tidak melebihi batas server.',

            'banner_image.image' => 'Banner harus berupa gambar.',
            'banner_image.mimes' => 'Format banner harus jpg, jpeg, png, atau webp.',
            'banner_image.max' => 'Ukuran banner maksimal 4 MB.',
            'banner_image.uploaded' => 'Gagal mengunggah banner. Pastikan ukuran tidak melebihi batas server.',
        ];
    }
}
