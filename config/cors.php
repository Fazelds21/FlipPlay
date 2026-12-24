<?php

$allowedOrigins = array_values(array_filter(array_map(
    'trim',
    explode(',', (string) env('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://localhost:8000,http://127.0.0.1:8000'))
)));

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | FlipPlay API dan client (React/Vite/Postman) dapat berada pada origin
    | berbeda. Atur daftar origin yang diizinkan melalui CORS_ALLOWED_ORIGINS
    | pada file .env (pisahkan dengan koma).
    |
    */

    'paths' => [
        'api/*',
        'storage/*',
    ],

    'allowed_methods' => ['*'],

    'allowed_origins' => $allowedOrigins,

    // Pola origin tambahan (mis. semua subdomain lokal). Kosongkan bila tidak perlu.
    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [
        'Authorization',
    ],

    'max_age' => 0,

    /*
    | Karena autentikasi API menggunakan JWT Bearer Token (bukan cookie),
    | kredensial CORS tidak diperlukan.
    */
    'supports_credentials' => false,

];
