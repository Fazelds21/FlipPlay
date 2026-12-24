<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCreatorMediaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validasi pembaruan konten Creator Studio (semua field opsional).
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $mediaId = $this->route('media') ?? $this->route('id');

        return [
            'title' => [
                'sometimes', 'string', 'max:255',
                Rule::unique('media', 'title')->ignore($mediaId),
            ],
            'original_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'type' => ['sometimes', 'in:anime,manga,lightnovel,drama'],
            'status' => ['sometimes', 'in:ongoing,completed,upcoming'],
            'is_published' => ['sometimes', 'boolean'],
            'synopsis' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'episodes' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'chapters' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'volumes' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'rating_score' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:10'],
            'release_year' => ['sometimes', 'nullable', 'integer', 'min:1900', 'max:2100'],
            'genre_ids' => ['sometimes', 'array'],
            'genre_ids.*' => ['integer', 'exists:genres,id'],

            'cover_image' => ['sometimes', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'banner_image' => ['sometimes', 'nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.unique' => 'Judul media sudah ada dan tidak boleh duplikat.',
            'type.in' => 'Jenis media harus anime, manga, lightnovel, atau drama.',

            'cover_image.image' => 'Cover harus berupa gambar.',
            'cover_image.mimes' => 'Format cover harus jpg, jpeg, png, atau webp.',
            'cover_image.max' => 'Ukuran cover maksimal 2 MB.',

            'banner_image.image' => 'Banner harus berupa gambar.',
            'banner_image.mimes' => 'Format banner harus jpg, jpeg, png, atau webp.',
            'banner_image.max' => 'Ukuran banner maksimal 4 MB.',
        ];
    }
}
