<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PedidoProduto extends Model
{
    protected $table = 'pedido_produtos';
    protected $primaryKey = 'id_pedido_produto';

    protected $fillable = [
        'id_pedido',
        'id_pro',
        'quantidade',
        'preco_unitario',
        'subtotal'
    ];

    public function produto()
    {
        return $this->belongsTo(Produto::class, 'id_pro', 'id_pro');
    }
}
