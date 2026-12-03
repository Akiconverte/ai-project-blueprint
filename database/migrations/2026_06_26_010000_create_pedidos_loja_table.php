<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreatePedidosLojaTable extends Migration
{
    public function up()
    {
        Schema::create('pedidos_loja', function (Blueprint $table) {
            $table->id('id_pedido');
            $table->unsignedBigInteger('id_empresa');
            $table->string('nome_cliente', 255);
            $table->string('telefone_cliente', 50)->nullable();
            $table->string('email_cliente', 255)->nullable();
            $table->decimal('valor_total', 10, 2);
            $table->string('status_pagamento', 50)->default('Pendente'); // Pendente, Pago, Cancelado
            $table->string('metodo_pagamento', 50)->nullable(); // PIX, Cartao
            $table->string('id_transacao_mp', 255)->nullable();
            $table->string('status_entrega', 50)->default('Aguardando Retirada'); // Aguardando Retirada, Entregue
            $table->timestamps();
        });

        Schema::create('pedido_produtos', function (Blueprint $table) {
            $table->id('id_pedido_produto');
            $table->unsignedBigInteger('id_pedido');
            $table->unsignedBigInteger('id_pro');
            $table->integer('quantidade');
            $table->decimal('preco_unitario', 10, 2);
            $table->decimal('subtotal', 10, 2);
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('pedido_produtos');
        Schema::dropIfExists('pedidos_loja');
    }
}
