<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        Schema::create('whatsapp_sessions', function (Blueprint $table) {
            $table->id('id_session');
            $table->unsignedInteger('id_empresa');
            $table->string('telefone', 50); // Número de telefone do cliente com DDI
            $table->string('estado_atual', 50)->default('inicio'); // Ex: inicio, aguardando_servico, aguardando_data...
            $table->json('dados_temporarios')->nullable(); // Para armazenar id_servico escolhido, etc.
            $table->timestamps(); // created_at, updated_at para gerenciar expiração

            // FK opcional se achar necessário, mas por performance ou isolamento pode ser apenas index
            $table->foreign('id_empresa')->references('id_empresa')->on('empresa')->onDelete('cascade');
            
            // Garantir que cada empresa tenha no máximo uma sessão ativa por telefone (poderíamos usar uniq mas timestamps diferem)
            $table->unique(['id_empresa', 'telefone']);
        });

        Schema::table('empresa', function (Blueprint $table) {
            // Flag para o dono ligar/desligar o robô (padrão desligado para não interferir do nada)
            $table->boolean('in_bot_ativo')->default(false)->after('whatsapp_status');
        });
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        Schema::dropIfExists('whatsapp_sessions');

        Schema::table('empresa', function (Blueprint $table) {
            $table->dropColumn('in_bot_ativo');
        });
    }
};
