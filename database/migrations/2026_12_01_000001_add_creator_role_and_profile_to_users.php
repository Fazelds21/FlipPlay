<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Menambahkan role 'creator' pada tabel users serta kolom profil tambahan.
     *
     * Catatan kompatibilitas:
     * - MySQL  : enum diubah via ALTER TABLE ... MODIFY
     * - SQLite : enum tidak ditegakkan, cukup pastikan default tetap 'user'
     */
    public function up(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'mysql' || $driver === 'mariadb') {
            DB::statement("ALTER TABLE `users` MODIFY `role` ENUM('user','creator','admin') NOT NULL DEFAULT 'user'");
        } elseif ($driver === 'pgsql') {
            // PostgreSQL: gunakan CHECK constraint sebagai pengganti enum
            DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
            DB::statement("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('user','creator','admin'))");
        } elseif ($driver === 'sqlite') {
            // SQLite: enum dibuat sebagai CHECK constraint pada migrasi awal.
            // Bangun ulang tabel tanpa constraint lama, lalu tambahkan yang baru.
            DB::statement('PRAGMA foreign_keys = OFF');

            DB::statement("CREATE TABLE users_tmp (
                id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                username VARCHAR NOT NULL COLLATE BINARY,
                email VARCHAR NOT NULL COLLATE BINARY,
                password VARCHAR NOT NULL,
                avatar_url VARCHAR NOT NULL DEFAULT 'https://images.unsplash.com/photo-1621139151681-5ac8d73128ce?w=150',
                role VARCHAR CHECK (role IN ('user','creator','admin')) NOT NULL DEFAULT 'user',
                remember_token VARCHAR NULL,
                created_at DATETIME NULL,
                updated_at DATETIME NULL
            )");

            DB::statement('INSERT INTO users_tmp (id, username, email, password, avatar_url, role, remember_token, created_at, updated_at)
                SELECT id, username, email, password, avatar_url, role, remember_token, created_at, updated_at FROM users');
            DB::statement('DROP TABLE users');
            DB::statement('ALTER TABLE users_tmp RENAME TO users');
            DB::statement('CREATE UNIQUE INDEX users_username_unique ON users (username)');
            DB::statement('CREATE UNIQUE INDEX users_email_unique ON users (email)');

            DB::statement('PRAGMA foreign_keys = ON');
        }

        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'bio')) {
                $table->text('bio')->nullable()->after('avatar_url');
            }
            if (! Schema::hasColumn('users', 'is_creator_verified')) {
                $table->boolean('is_creator_verified')->default(false)->after('role');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'bio')) {
                $table->dropColumn('bio');
            }
            if (Schema::hasColumn('users', 'is_creator_verified')) {
                $table->dropColumn('is_creator_verified');
            }
        });

        $driver = DB::getDriverName();

        // Kembalikan role creator ke 'user' sebelum enum diperkecil agar tidak error data truncation
        DB::table('users')->where('role', 'creator')->update(['role' => 'user']);

        if ($driver === 'mysql' || $driver === 'mariadb') {
            DB::statement("ALTER TABLE `users` MODIFY `role` ENUM('user','admin') NOT NULL DEFAULT 'user'");
        } elseif ($driver === 'pgsql') {
            DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check');
            DB::statement("ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('user','admin'))");
        } elseif ($driver === 'sqlite') {
            DB::statement('PRAGMA foreign_keys = OFF');

            DB::statement("CREATE TABLE users_tmp (
                id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
                username VARCHAR NOT NULL COLLATE BINARY,
                email VARCHAR NOT NULL COLLATE BINARY,
                password VARCHAR NOT NULL,
                avatar_url VARCHAR NOT NULL DEFAULT 'https://images.unsplash.com/photo-1621139151681-5ac8d73128ce?w=150',
                role VARCHAR CHECK (role IN ('user','admin')) NOT NULL DEFAULT 'user',
                remember_token VARCHAR NULL,
                created_at DATETIME NULL,
                updated_at DATETIME NULL
            )");

            DB::statement('INSERT INTO users_tmp (id, username, email, password, avatar_url, role, remember_token, created_at, updated_at)
                SELECT id, username, email, password, avatar_url, role, remember_token, created_at, updated_at FROM users');
            DB::statement('DROP TABLE users');
            DB::statement('ALTER TABLE users_tmp RENAME TO users');
            DB::statement('CREATE UNIQUE INDEX users_username_unique ON users (username)');
            DB::statement('CREATE UNIQUE INDEX users_email_unique ON users (email)');

            DB::statement('PRAGMA foreign_keys = ON');
        }
    }
};
