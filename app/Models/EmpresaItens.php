<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id_empresa_itens
 * @property int $id_empresa
 * @property string $logo_empresa
 * @property string $fav_empresa
 * @property string $ds_foto1
 * @property string $ds_foto2
 * @property string $ds_foto3
 * @property string $dt_criacao
 * @property string $in_home
 * @property string $cor_fundo_home
 * @property string $cor_txt_menu
 * @property string $cor_fundo_menu
 * @property string $cor_fundo_img
 * @property string $cor_txt_serv
 * @property string $cor_titulo_serv
 * @property string $cor_desc_serv
 * @property string $cor_valor_serv
 * @property string $ds_titulo_sobre
 * @property string $ds_txt_sobre
 * @property string $cor_titulo_sobre
 * @property string $cor_txt_sobre
 * @property string $cor_txt_pro
 * @property string $cor_titulo_pro
 * @property string $cor_desc_pro
 * @property string $cor_valor_pro
 */

class EmpresaItens extends Model
{

    public $timestamps = false;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'empresa_itens';

    /**
     * The primary key for the model.
     *
     * @var string
     */
    protected $primaryKey = 'id_empresa_itens';

    /**
     * @var array
     */
    protected $fillable = [
        'id_empresa',
        'logo_empresa',
        'fav_empresa',
        'ds_foto1',
        'ds_foto2',
        'dt_criacao',
        'in_home',
        'cor_fundo_home',
        'cor_txt_menu',
        'cor_fundo_menu',
        'cor_fundo_img',
        'cor_txt_serv',
        'cor_titulo_serv',
        'cor_desc_serv',
        'cor_valor_serv',
        'ds_foto3',
        'ds_titulo_sobre',
        'ds_txt_sobre',
        'cor_titulo_sobre',
        'cor_txt_sobre',
        'cor_txt_pro',
        'cor_titulo_pro',
        'cor_desc_pro',
        'cor_valor_pro'
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array
     */
    protected $casts = [
        'in_home' => 'boolean',
    ];

    /**
     * Tratamento de cores nulas ou vazias para não quebrar o HTML5 Color Input do Frontend
     */
    public function toArray()
    {
        $array = parent::toArray();
        $colorFields = [
            'cor_fundo_home', 'cor_txt_menu', 'cor_fundo_menu', 'cor_fundo_img', 
            'cor_txt_serv', 'cor_titulo_serv', 'cor_desc_serv', 'cor_valor_serv', 
            'cor_titulo_sobre', 'cor_txt_sobre', 'cor_txt_pro', 'cor_titulo_pro', 
            'cor_desc_pro', 'cor_valor_pro'
        ];
        foreach ($colorFields as $field) {
            if (array_key_exists($field, $array) && empty(trim($array[$field] ?? ''))) {
                $array[$field] = '#ffffff';
            }
        }
        return $array;
    }
}
