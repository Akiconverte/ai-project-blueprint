<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreEmpresaItensRequest;
use App\Http\Requests\UpdateEmpresaItensRequest;
use App\Models\EmpresaItens;
use App\Services\EmpresaItensService;
use Exception;
use Illuminate\Http\Request;

class EmpresaItensController extends Controller
{

    protected $empresaItensService;

    /**
     * Construtor da classe
     *
     * @param EmpresaItensService $EmpresaItensService
     */
    public function __construct(EmpresaItensService $empresaItensService)
    {
        $this->empresaItensService = $empresaItensService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->empresaItensService->getAll();
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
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
            $response = $this->empresaItensService->search($request->query() ?? []);
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreEmpresaItensRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreEmpresaItensRequest $request)
    {
        try {
            $dados = $request->all([
                'id_empresa',
                'logo_empresa',
                'fav_empresa',
                'ds_foto1',
                'ds_foto2',
                'dt_criacao',
                'in_home',
                'cor_fundo_home',
                'cor_txt_menu',
                'cor_fundo_menu',
                'cor_fundo_img',
                'cor_txt_serv',
                'cor_titulo_serv',
                'cor_desc_serv',
                'cor_valor_serv',
                'ds_foto3',
                'ds_titulo_sobre',
                'ds_txt_sobre',
                'cor_titulo_sobre',
                'cor_txt_sobre',
                'cor_txt_pro',
                'cor_titulo_pro',
                'cor_desc_pro',
                'cor_valor_pro'
            ]);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->empresaItensService->create($dados);
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateEmpresaItensRequest  $request
     * @param  \App\Models\EmpresaItens  $empresaItens
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateEmpresaItensRequest $request, EmpresaItens $empresaItens)
    {
        try {
            $model = $this->empresaItensService->update($empresaItens, $request->all());
            return response()->json(new ResponseSuccessJsonDto(
                'Item alterado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Display the specified resource.
     *
     * @param  \App\Models\EmpresaItens  $empresaItens
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->empresaItensService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
