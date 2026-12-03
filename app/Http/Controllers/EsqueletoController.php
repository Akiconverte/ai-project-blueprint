<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreEsqueletoRequest;
use App\Http\Requests\UpdateEsqueletoRequest;
use App\Models\Esqueleto;
use App\Services\EsqueletoService;
use Exception;
use Illuminate\Http\Request;

class EsqueletoController extends Controller
{

    protected $esqueletoService;

    /**
     * Construtor da classe
     *
     * @param EsqueletoService $esqueletoService
     */
    public function __construct(EsqueletoService $esqueletoService)
    {
        $this->esqueletoService = $esqueletoService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->esqueletoService->getAll();
            return response()->json(new ResponseJsonDto($response), 200);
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
                $this->esqueletoService->search($request->post('data')),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreEsqueletoRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreEsqueletoRequest $request)
    {
        try {
            $dados = $request->all(['no_esqueleto', 'id_usuario_criacao']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->esqueletoService->create($dados);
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
     * @param  \App\Models\Esqueleto  $esqueleto
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->esqueletoService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateEsqueletoRequest  $request
     * @param  \App\Models\Esqueleto  $esqueleto
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateEsqueletoRequest $request, Esqueleto $esqueleto)
    {
        try {
            $model = $this->esqueletoService->update($esqueleto, $request->all());
            $dados['id_usuario_alteracao'] = AuthHelper::getId();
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
     * @param  \App\Models\Esqueleto  $esqueleto
     * @return \Illuminate\Http\Response
     */
    public function destroy(Esqueleto $esqueleto)
    {
        try {
            $this->esqueletoService->delete($esqueleto);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
