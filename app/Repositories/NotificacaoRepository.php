<?php

namespace App\Repositories;

use App\Interfaces\NotificacaoServiceInterface;
use App\Models\Notificacao;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class NotificacaoRepository extends BaseRepository implements NotificacaoServiceInterface
{
    protected $notificacao;

    public function __construct(Notificacao $notificacao)
    {
        parent::__construct($notificacao);
        $this->notificacao = $notificacao;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->notificacao->query()
            ->select('notificacoes.*')
            ->from('notificacoes')
            ->where('id_empresa', $companyId)
            ->orderBy('id_notificacao', 'desc');

        return $query->get();
    }
}
