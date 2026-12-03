<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreCategoriaProdutoRequest;
use App\Http\Requests\UpdateCategoriaProdutoRequest;
use App\Models\CategoriaProduto;
use App\Services\CategoriaProdutoService;
use Exception;
use Illuminate\Http\Request;

class CategoriaProdutoController extends Controller
{

    protected $categoriaProdutoService;

    /**
     * Construtor da classe
     *
     * @param CategoriaProdutoService $categoriaProdutoService
     */
    public function __construct(CategoriaProdutoService $categoriaProdutoService)
    {
        $this->categoriaProdutoService = $categoriaProdutoService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->categoriaProdutoService->getAll();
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
                $this->categoriaProdutoService->search($request->query()),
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
            $response = $this->categoriaProdutoService->getSelect();
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreCategoriaProdutoRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreCategoriaProdutoRequest $request)
    {
        try {
            $dados = $request->all(['no_categoria', 'dt_criacao', 'id_empresa']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();

            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->categoriaProdutoService->create($dados);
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
     * @param  \App\Models\CategoriaProduto  $categoriaProduto
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->categoriaProdutoService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateCategoriaProdutoRequest  $request
     * @param  \App\Models\CategoriaProduto  $categoriaProduto
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateCategoriaProdutoRequest $request, CategoriaProduto $categoriaProduto)
    {
        try {
            $model = $this->categoriaProdutoService->update($categoriaProduto, $request->all());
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
     * @param  \App\Models\CategoriaProduto  $categoriaProduto
     * @return \Illuminate\Http\Response
     */
    public function destroy(CategoriaProduto $categoriaProduto)
    {
        try {
            $this->categoriaProdutoService->delete($categoriaProduto);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
