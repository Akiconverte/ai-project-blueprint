<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreCategoriaServicoRequest;
use App\Http\Requests\UpdateCategoriaServicoRequest;
use App\Models\CategoriaServico;
use App\Services\CategoriaServicoService;
use Exception;
use Illuminate\Http\Request;

class CategoriaServicoController extends Controller
{

    protected $categoriaServicoService;

    /**
     * Construtor da classe
     *
     * @param CategoriaServicoService $categoriaServicoService
     */
    public function __construct(CategoriaServicoService $categoriaServicoService)
    {
        $this->categoriaServicoService = $categoriaServicoService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->categoriaServicoService->getAll();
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
                $this->categoriaServicoService->search($request->query()),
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
            $response = $this->categoriaServicoService->getSelect();
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreCategoriaServicoRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreCategoriaServicoRequest $request)
    {
        try {
            $dados = $request->all(['no_categoria', 'dt_criacao', 'id_empresa']);

            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->categoriaServicoService->create($dados);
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
     * @param  \App\Models\CategoriaServico  $categoriaServico
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->categoriaServicoService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateCategoriaServicoRequest  $request
     * @param  \App\Models\CategoriaServico  $categoriaServico
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateCategoriaServicoRequest $request, CategoriaServico $categoriaServico)
    {
        try {
            $model = $this->categoriaServicoService->update($categoriaServico, $request->all());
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
     * @param  \App\Models\CategoriaServico  $categoriaServico
     * @return \Illuminate\Http\Response
     */
    public function destroy(CategoriaServico $categoriaServico)
    {
        try {
            $this->categoriaServicoService->delete($categoriaServico);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
