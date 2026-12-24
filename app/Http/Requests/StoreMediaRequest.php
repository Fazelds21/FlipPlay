<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreMediaRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255', 'unique:media,title'],
            'original_title' => ['nullable', 'string', 'max:255'],
            'type' => ['required', 'in:anime,manga,manhwa,manhua,novel'],
            'status' => ['nullable', 'in:airing,finished,upcoming,ongoing,completed,hiatus'],
            'synopsis' => ['nullable', 'string'],
            'cover_image' => ['nullable', 'url'],
            'banner_image' => ['nullable', 'url'],
            'episodes' => ['nullable', 'integer', 'min:0'],
            'chapters' => ['nullable', 'integer', 'min:0'],
            'volumes' => ['nullable', 'integer', 'min:0'],
            'rating_score' => ['nullable', 'numeric', 'min:0', 'max:10'],
            'release_year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'genre_ids' => ['nullable', 'array'],
            'genre_ids.*' => ['integer', 'exists:genres,id'],
        ];
    }

    /**
     * Get custom error messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'title.required' => 'Judul media wajib diisi.',
            'title.unique' => 'Judul media sudah ada dan tidak boleh duplikat.',
            'type.required' => 'Jenis media wajib dipilih.',
            'type.in' => 'Jenis media harus anime, manga, manhwa, manhua, atau novel.',
            'genre_ids.*.exists' => 'Genre yang dipilih tidak valid.',
        ];
    }
}
