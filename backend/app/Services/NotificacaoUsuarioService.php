<?php

namespace App\Services;

use App\Interfaces\NotificacaoUsuarioServiceInterface;
use App\Repositories\NotificacaoUsuarioRepository;

class NotificacaoUsuarioService extends BaseService implements NotificacaoUsuarioServiceInterface
{
    protected $notificacaoUsuario;

    public function __construct(NotificacaoUsuarioRepository $notificacaoUsuario)
    {
        parent::__construct($notificacaoUsuario);
        $this->notificacaoUsuario = $notificacaoUsuario;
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
