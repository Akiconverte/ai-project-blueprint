<?php

namespace App\Services;

use App\Interfaces\NotificacaoServiceInterface;
use App\Repositories\NotificacaoRepository;

class NotificacaoService extends BaseService implements NotificacaoServiceInterface
{
    protected $notificacao;

    public function __construct(NotificacaoRepository $notificacao)
    {
        parent::__construct($notificacao);
        $this->notificacao = $notificacao;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }

    public function getAll()
    {
        return $this->repository->getAll();
    }
}
