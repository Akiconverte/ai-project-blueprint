<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreBloquearAgendaRequest;
use App\Http\Requests\UpdateBloquearAgendaRequest;
use App\Models\BloquearAgenda;
use App\Services\BloquearAgendaService;
use Exception;
use Illuminate\Http\Request;

class BloquearAgendaController extends Controller
{

    protected $bloquearAgendaService;

    /**
     * Construtor da classe
     *
     * @param BloquearAgendaService $bloquearAgendaService
     */
    public function __construct(BloquearAgendaService $bloquearAgendaService)
    {
        $this->bloquearAgendaService = $bloquearAgendaService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->bloquearAgendaService->getAll($request->get('data') ?? []),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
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
                $this->bloquearAgendaService->search($request->query()),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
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
                $this->bloquearAgendaService->searchById($request->query()),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    public function getSelect()
    {
        try {
            $response = $this->bloquearAgendaService->getSelect();
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreBloquearAgendaRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreBloquearAgendaRequest $request)
    {
        try {
            $dados = $request->all(['id_usuario', 'id_empresa', 'horario_inicio', 'horario_fim', 'dt_criacao', 'dt_servico']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->bloquearAgendaService->create($dados);
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Display the specified resource.
     *
     * @param  \App\Models\BloquearAgenda  $bloquearAgenda
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->bloquearAgendaService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Display the specified resource.
     *
     * @param  \App\Models\BloquearAgenda  $bloquearAgenda
     * @return \Illuminate\Http\Response
     */
    public function getAllId($id)
    {
        try {
            $model = $this->bloquearAgendaService->getAllId($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateBloquearAgendaRequest  $request
     * @param  \App\Models\BloquearAgenda  $bloquearAgenda
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateBloquearAgendaRequest $request, BloquearAgenda $bloquearAgenda)
    {
        try {
            $model = $this->bloquearAgendaService->update($bloquearAgenda, $request->all());
            return response()->json(new ResponseSuccessJsonDto(
                'Item alterado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\BloquearAgenda  $bloquearAgenda
     * @return \Illuminate\Http\Response
     */
    public function destroy(BloquearAgenda $bloquearAgenda)
    {
        try {
            $this->bloquearAgendaService->delete($bloquearAgenda);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
