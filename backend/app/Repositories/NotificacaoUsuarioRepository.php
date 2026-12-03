<?php

namespace App\Repositories;

use App\Interfaces\NotificacaoUsuarioServiceInterface;
use App\Models\NotificacaoUsuario;
use Illuminate\Support\Facades\Auth;

/**
 * Class Repository.
 */
class NotificacaoUsuarioRepository extends BaseRepository implements NotificacaoUsuarioServiceInterface
{
    protected $notificacaoUsuario;

    public function __construct(NotificacaoUsuario $notificacaoUsuario)
    {
        parent::__construct($notificacaoUsuario);
        $this->notificacaoUsuario = $notificacaoUsuario;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->notificacaoUsuario->query()
            ->select('notificacoes_usuarios.id_notificacao_usuario', 'notificacoes_usuarios.in_visualizado', 'notificacoes_usuarios.dt_criacao', 'notificacoes.ds_tipo_evento', 'notificacoes.ds_mensagem')
            ->from('notificacoes_usuarios')
            ->leftJoin('notificacoes', 'notificacoes_usuarios.id_notificacao', '=', 'notificacoes.id_notificacao')
            ->where('notificacoes_usuarios.id_empresa', $companyId)
            ->where('notificacoes_usuarios.id_usuario', $idUsuario)
            ->orderBy('notificacoes_usuarios.id_notificacao_usuario', 'desc');

        return $query;
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->notificacaoUsuario->query()
            ->select('notificacoes_usuarios.in_visualizado', 'notificacoes.ds_tipo_evento')
            ->from('notificacoes_usuarios')
            ->leftJoin('notificacoes', 'notificacoes_usuarios.id_notificacao', '=', 'notificacoes.id_notificacao')
            ->where('notificacoes_usuarios.id_empresa', $companyId)
            ->where('notificacoes_usuarios.id_usuario', $idUsuario)
            ->orderBy('notificacoes_usuarios.id_notificacao_usuario', 'desc')
            ->take(5);

        return $query->get();
    }
}
