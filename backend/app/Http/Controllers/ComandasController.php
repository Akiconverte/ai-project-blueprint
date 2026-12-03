<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreComandasRequest;
use App\Http\Requests\UpdateComandasRequest;
use App\Models\Agenda;
use App\Models\Comandas;
use App\Models\ContasAPagar;
use App\Models\ContasAReceber;
use App\Models\Venda;
use App\Services\ComandasService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ComandasController extends Controller
{

    protected $comandasService;

    /**
     * Construtor da classe
     *
     * @param ComandasService $comandasService
     */
    public function __construct(ComandasService $comandasService)
    {
        $this->comandasService = $comandasService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->comandasService->getAll();
            return response()->json(new ResponseJsonDto($response), 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function search(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->comandasService->search($request->query()),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }


    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function searchById(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->comandasService->searchById($request->query()),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreComandasRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreComandasRequest $request)
    {
        try {
            $dados = $request->all([
                'id_empresa',
                'id_venda',
                'id_agenda',
                'id_usuario',
                'id_cliente',
                'id_forma_pagamento',
                'vlr_total',
                'dt_pagamento',
                'dt_fechamento',
                'in_fechamento',
                'dt_criacao',
                'obs_comanda',
                'status',
                'status_pagamento'
            ]);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual


            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if ($dados['in_fechamento'] === true) {
                $dados['dt_fechamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }

            $model = $this->comandasService->create($dados);
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Display the specified resource.
     *
     * @param  \App\Models\Comandas  $comandas
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->comandasService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateComandasRequest  $request
     * @param  \App\Models\Comandas  $comandas
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateComandasRequest $request, Comandas $comandas)
    {
        DB::beginTransaction();

        try {
            $dados = $request->all();

            if ($comandas->status_pagamento != $dados['status_pagamento']) {
                $this->atualizarStatusVendaEContasAReceber($comandas, $dados);

                $this->atualizarStatusAgenda($comandas, $dados);
            }

            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (isset($dados['in_fechamento']) && $dados['in_fechamento'] === true) {
                $dados['dt_fechamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }


            $model = $this->comandasService->update($comandas, $dados);

            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item alterado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollback();
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\Comandas  $comandas
     * @return \Illuminate\Http\Response
     */
    public function destroy(Comandas $comandas)
    {
        try {
            $this->comandasService->delete($comandas);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }


    /**
     * Atualiza o status da venda relacionado à comanda.
     *
     * @param  \App\Models\Comandas  $comandas
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusVendaEContasAReceber(Comandas $comandas, array $dados)
    {
        // Encontrar todas as vendas relacionadas a esta comanda
        $vendas = Venda::where('id_comanda', $comandas->id_comanda)->get();

        foreach ($vendas as $venda) {
            // Atualizar o status da venda
            $venda->status = $dados['status_pagamento'];
            $venda->save();

            // Encontrar todas as contas a receber relacionadas a esta venda e atualizar o status
            ContasAReceber::where('id_venda', $venda->id_venda)
                ->update(['status_pagamento' => $dados['status_pagamento']]);

            // Encontrar todas as contas a pagar relacionadas a esta venda e atualizar o status se ele for = a Cancelada
            if ($dados['status_pagamento'] === 'Cancelada') {
                ContasAPagar::where('id_venda', $venda->id_venda)
                    ->update(['status_pagamento' => $dados['status_pagamento']]);
            }
        }
    }


    /**
     * Atualiza o status da venda relacionado à comanda.
     *
     * @param  \App\Models\Comandas  $comandas
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusAgenda(Comandas $comandas, array $dados)
    {
        // Encontrar todas as Agendas relacionadas a esta comanda
        $agendas = Agenda::where('id_comanda', $comandas->id_comanda)->get();

        foreach ($agendas as $agenda) {
            // Atualizar o status da agenda
            $agenda->status_servico = $dados['status_pagamento'];
            $agenda->save();

            // Encontrar todas as contas a receber relacionadas a esta agenda e atualizar o status
            ContasAReceber::where('id_agenda', $agenda->id_agenda)
                ->update(['status_pagamento' => $dados['status_pagamento']]);

            // Encontrar todas as contas a pagar relacionadas a esta agenda e atualizar o status se ele for = a Cancelada
            if ($dados['status_pagamento'] === 'Cancelada') {
                ContasAPagar::where('id_agenda', $agenda->id_agenda)
                    ->update(['status_pagamento' => $dados['status_pagamento']]);
            }
        }
    }
}
