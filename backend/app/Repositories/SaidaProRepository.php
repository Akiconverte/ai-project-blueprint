<?php

namespace App\Repositories;

use App\Interfaces\SaidaProServiceInterface;
use App\Models\SaidaPro;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class SaidaProRepository extends BaseRepository implements SaidaProServiceInterface
{
    protected $saidaPro;

    public function __construct(SaidaPro $saidaPro)
    {
        parent::__construct($saidaPro);
        $this->saidaPro = $saidaPro;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->saidaPro->query()
            ->select('saida_pro.*', 'produto.no_pro', 'produto.ds_foto', 'produto.id_pro',)
            ->from('saida_pro')
            ->leftJoin('produto', 'saida_pro.id_pro', '=', 'produto.id_pro')
            ->where('saida_pro.id_empresa', $companyId)
            ->orderBy('saida_pro.id_saida', 'desc');

        if (isset($attributes['filtroNoProduto'])) {
            $filtroNoProduto = $attributes['filtroNoProduto'];
            $query = $this->filterNoProduto($query, $filtroNoProduto);
        }

        return $query;
    }


    private function filterNoProduto($query, string $produto)
    {
        return $query->where('no_pro', 'ilike', '%' . $produto . '%');
    }
}
