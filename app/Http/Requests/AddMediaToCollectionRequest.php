<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class AddMediaToCollectionRequest extends FormRequest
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
            'media_id' => ['required', 'integer', 'exists:media,id'],
            'status' => ['nullable', 'in:watching,reading,completed,plan_to_read,dropped'],
            'current_progress' => ['nullable', 'integer', 'min:0'],
            'is_favorite' => ['nullable', 'boolean'],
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
            'media_id.required' => 'Media ID wajib disertakan.',
            'media_id.exists' => 'Media yang dipilih tidak ditemukan di database.',
            'status.in' => 'Status koleksi harus watching, reading, completed, plan_to_read, atau dropped.',
        ];
    }
}
