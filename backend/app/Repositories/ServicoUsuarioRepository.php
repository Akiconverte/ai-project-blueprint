<?php

namespace App\Repositories;

use App\Interfaces\ServicoUsuarioServiceInterface;
use App\Models\ServicoUsuario;
use Illuminate\Support\Facades\Auth;


class ServicoUsuarioRepository extends BaseRepository implements ServicoUsuarioServiceInterface
{
    protected $servicoUsuario;

    public function __construct(servicoUsuario $servicoUsuario)
    {
        parent::__construct($servicoUsuario);
        $this->servicoUsuario = $servicoUsuario;
    }
    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servicoUsuario->query()
            ->select('servico_usuario.*', 'servicos.no_servico', 'servicos.valor')
            ->from('servico_usuario')
            ->join('servicos', 'servico_usuario.id_servico', '=', 'servicos.id_servico')
            ->where('servico_usuario.id_empresa', $companyId)
            ->where('servico_usuario.id_usuario', $attributes['usuario'])
            ->get();
        return $query;
    }

    public function searchEmp(array $attributes)
    {
        $companyId = $attributes['idEmpresa'];
        $idUsuario = $attributes['idUsuario'];
        $query = $this->servicoUsuario->query()
            ->select('servico_usuario.*', 'servicos.no_servico', 'servicos.valor', 'servicos.ds_tempo', 'servicos.ds_foto')
            ->from('servico_usuario')
            ->join('servicos', 'servico_usuario.id_servico', '=', 'servicos.id_servico')
            ->where('servico_usuario.id_empresa', $companyId)
            ->where('servico_usuario.id_usuario', $idUsuario)
            ->where('servicos.in_ativo', true)
            ->get();
        return $query;
    }


    public function getAllId($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servicoUsuario->query()
            ->select('servico_usuario.*', 'servicos.no_servico', 'servicos.valor')
            ->from('servico_usuario')
            ->join('servicos', 'servico_usuario.id_servico', '=', 'servicos.id_servico')
            ->where('servico_usuario.id_empresa', $companyId)
            ->where('servico_usuario.id_usuario', $id)
            ->where('servicos.in_ativo', true)
            ->get();
        return $query;
    }


    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servicoUsuario->query()
            ->select('servico_usuario.*')
            ->from('servico_usuario')
            ->where('id_empresa', $companyId)
            ->orderBy('id_servico_usuario', 'desc');
        return $query->get();
    }

    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servicoUsuario->query()
            ->select('servico_usuario.*')
            ->from('servico_usuario')
            ->join('servicos', 'servico_usuario.id_servico', '=', 'servicos.id_servico')
            ->where('id_empresa', $companyId)
            ->where('servicos.in_ativo', true)
            ->orderBy('id_servico_usuario', 'desc');
        return $query->get();
    }


    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->servicoUsuario->query()
            ->select('servico_usuario.*')
            ->from('servico_usuario')
            ->where('id_empresa', $companyId)
            ->where('id_servico_usuario', $id)
            ->first();
        return $query->get();
    }
}
