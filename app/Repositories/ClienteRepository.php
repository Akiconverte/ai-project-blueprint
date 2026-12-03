<?php

namespace App\Repositories;

use App\Interfaces\ClienteServiceInterface;
use App\Models\Cliente;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Class ClienteRepository.
 */
class ClienteRepository extends BaseRepository implements ClienteServiceInterface
{
    protected $cliente;

    public function __construct(Cliente $cliente)
    {
        parent::__construct($cliente);
        $this->cliente = $cliente;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->cliente->query()
            ->select('cliente.*')
            ->from('cliente')
            ->where('id_empresa', $companyId)
            ->orderBy('id_cliente', 'desc');

        if (isset($attributes['filtroNoCliente'])) {
            $filtroNoCliente = $attributes['filtroNoCliente'];
            $query = $this->filterNoCliente($query, $filtroNoCliente);
        }

        return $query;
    }

    public function getCli(array $attributes)
    {
        $companyId = $attributes['idEmpresa'];
        $idCliente = $attributes['idCliente'];
        $chave = $attributes['chave'];
        $query = $this->cliente->query()
            ->select('cliente.*')
            ->from('cliente')
            ->where('id_empresa', $companyId)
            ->where('id_cliente', $idCliente)
            ->where('chave', $chave);

        return $query->first();
    }

    public function searchEmp(array $attributes)
    {
        if (!isset($attributes['idEmpresa']) || !isset($attributes['tel_cliente'])) {
            throw new InvalidArgumentException('idEmpresa and tel_cliente are required');
        }

        $companyId = $attributes['idEmpresa'];
        $telefone = $attributes['tel_cliente'];
        $query = $this->cliente->query()
            ->select('cliente.id_cliente', 'cliente.no_cliente', 'cliente.tel_cliente')
            ->from('cliente')
            ->where('id_empresa', $companyId)
            ->where('tel_cliente', $telefone);

        $result = $query->first();

        if ($result) {
            $result->acessoCli = 'access_token_ok';
        }

        return $result;
    }


    private function filterNoCliente($query, string $cliente)
    {
        return $query->where('no_cliente', 'ilike', '%' . $cliente . '%');
    }

    public function searchRetorno(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        // Define a data limite como 30 dias atrás
        $limitDate = now()->subDays(30)->toDateString();

        $query = $this->cliente->query()
            ->select('cliente.*', 'agenda.dt_servico', 'servicos.no_servico', DB::raw("DATE_PART('day', NOW() - agenda.dt_servico) AS dias_desde_ultimo_servico"))
            ->leftJoin('agenda', function ($join) {
                $join->on('agenda.id_cliente', '=', 'cliente.id_cliente')
                    ->whereRaw('agenda.dt_servico = (select max(dt_servico) from agenda where agenda.id_cliente = cliente.id_cliente)');
            })
            ->leftJoin('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
            ->where('cliente.id_empresa', $companyId)
            ->where('agenda.dt_servico', '<', $limitDate)
            ->orderBy('cliente.id_cliente', 'desc');

        return $query;
    }


    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->cliente->query()
            ->select('cliente.*')
            ->from('cliente')
            ->where('id_empresa', $companyId)
            ->orderBy('id_cliente', 'desc');
        return $query;
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;

        // Total de contas pagas
        $totalContasPagas = DB::table('contas_a_receber')
            ->where('status_pagamento', 'Pago')
            ->where('id_empresa', $companyId)
            ->where(function ($query) use ($id) {
                $query->whereIn('id_agenda', function ($query) use ($id) {
                    $query->select('id_agenda')
                        ->from('agenda')
                        ->where('id_cliente', $id);
                })
                    ->orWhereIn('id_venda', function ($query) use ($id) {
                        $query->select('id_venda')
                            ->from('vendas')
                            ->where('id_cliente', $id);
                    });
            })
            ->count(DB::raw('DISTINCT id_conta_a_receber'));

        // Total de contas canceladas
        $totalContasCanceladas = DB::table('contas_a_receber')
            ->where('status_pagamento', 'Cancelada')
            ->where('id_empresa', $companyId)
            ->where(function ($query) use ($id) {
                $query->whereIn('id_agenda', function ($query) use ($id) {
                    $query->select('id_agenda')
                        ->from('agenda')
                        ->where('id_cliente', $id);
                })
                    ->orWhereIn('id_venda', function ($query) use ($id) {
                        $query->select('id_venda')
                            ->from('vendas')
                            ->where('id_cliente', $id);
                    });
            })
            ->count(DB::raw('DISTINCT id_conta_a_receber'));

        // Total valor pago
        $totalValorPago = DB::table('contas_a_receber')
            ->where('status_pagamento', 'Pago')
            ->where('id_empresa', $companyId)
            ->where(function ($query) use ($id) {
                $query->whereIn('id_agenda', function ($query) use ($id) {
                    $query->select('id_agenda')
                        ->from('agenda')
                        ->where('id_cliente', $id);
                })
                    ->orWhereIn('id_venda', function ($query) use ($id) {
                        $query->select('id_venda')
                            ->from('vendas')
                            ->where('id_cliente', $id);
                    });
            })
            ->sum('vlr_total');

        return [
            'total_contas_pagas' => $totalContasPagas,
            'total_contas_canceladas' => $totalContasCanceladas,
            'total_valor_pago' => $totalValorPago
        ];
    }



    public function getSelect()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->cliente->query()
            ->select('cliente.*')
            ->from('cliente')
            ->where('id_empresa', $companyId)
            ->orderBy('id_cliente', 'desc');
        return $query->get();
    }
}
