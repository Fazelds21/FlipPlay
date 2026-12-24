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
        Schema::create('media_relations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('source_media_id')->constrained('media')->cascadeOnDelete();
            $table->foreignId('target_media_id')->constrained('media')->cascadeOnDelete();
            $table->enum('relation_type', ['source_material', 'adaptation', 'sequel', 'prequel', 'side_story'])->default('source_material');
            $table->string('continue_at_chapter', 100)->nullable();
            $table->string('note')->nullable();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('media_relations');
    }
};
