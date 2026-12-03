<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class AddLembrete1hAndHrfimToAgendaTable extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::table('agenda', function (Blueprint $table) {
            $table->boolean('in_lembrete1h')->default(false)->after('in_lembrete24')->nullable();
            $table->time('hr_fim')->nullable()->after('hr_servico');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::table('agenda', function (Blueprint $table) {
            $table->dropColumn('in_lembrete1h');
            $table->dropColumn('hr_fim');
        });
    }
}
