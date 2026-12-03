<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PedidoLoja extends Model
{
    protected $table = 'pedidos_loja';
    protected $primaryKey = 'id_pedido';

    protected $fillable = [
        'id_empresa',
        'id_cliente',
        'nome_cliente',
        'telefone_cliente',
        'email_cliente',
        'valor_total',
        'status_pagamento',
        'metodo_pagamento',
        'id_transacao_mp',
        'status_entrega'
    ];

    public function produtos()
    {
        return $this->hasMany(PedidoProduto::class, 'id_pedido', 'id_pedido');
    }
}
