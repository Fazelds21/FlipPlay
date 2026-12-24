<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;

class UploadMediaImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validasi upload gambar tunggal untuk media.
     * Tipe yang diizinkan: jpg, jpeg, png, webp (SVG ditolak).
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'file' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:4096'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'file.required' => 'File wajib diunggah.',
            'file.image' => 'File harus berupa gambar.',
            'file.mimes' => 'Format file harus jpg, jpeg, png, atau webp.',
            'file.max' => 'Ukuran file maksimal 4 MB.',
        ];
    }
}
