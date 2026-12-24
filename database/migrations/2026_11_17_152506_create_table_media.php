<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('external_id', 50)->nullable();
            $table->string('title');
            $table->string('original_title')->nullable();
            $table->string('slug')->unique();
            $table->enum('type', ['anime', 'drama', 'manga', 'lightnovel']);
            $table->enum('status', ['ongoing', 'completed', 'upcoming'])->default('ongoing');
            $table->text('synopsis')->nullable();
            $table->string('cover_image', 500)->nullable();
            $table->string('banner_image', 500)->nullable();
            $table->integer('episodes')->nullable();
            $table->integer('chapters')->nullable();
            $table->integer('volumes')->nullable();
            $table->decimal('rating_score', 3, 2)->default(0.00);
            $table->integer('release_year')->nullable();
            $table->timestamps();

            // Index pencarian
            $table->index('type');
            $table->index('status');
            $table->index('rating_score');
            if (DB::getDriverName() !== 'sqlite') {
                $table->fullText('title'); // Untuk pencarian judul di MySQL
            } else {
                $table->index('title');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
