<?php

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $userId = $this->user()?->id;

        return [
            'username' => [
                'sometimes', 'string', 'min:3', 'max:50',
                Rule::unique('users', 'username')->ignore($userId),
            ],
            'email' => [
                'sometimes', 'string', 'email', 'max:100',
                Rule::unique('users', 'email')->ignore($userId),
            ],
            'bio' => ['sometimes', 'nullable', 'string', 'max:500'],
            // Avatar: gambar, maksimal 1 MB
            'avatar' => ['sometimes', 'image', 'mimes:jpg,jpeg,png,webp', 'max:1024'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'avatar.image' => 'Avatar harus berupa gambar.',
            'avatar.mimes' => 'Format avatar harus jpg, jpeg, png, atau webp.',
            'avatar.max' => 'Ukuran avatar maksimal 1 MB.',
        ];
    }
}
