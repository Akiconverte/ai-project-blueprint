<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreEmpresaRequest;
use App\Http\Requests\UpdateEmpresaRequest;
use App\Models\Empresa;
use App\Models\EmpresaItens;
use App\Services\EmpresaService;
use Exception;
use Illuminate\Http\Request;

class EmpresaController extends Controller
{

    protected $empresaService;

    /**
     * Construtor da classe
     *
     * @param EmpresaService $EmpresaService
     */
    public function __construct(EmpresaService $empresaService)
    {
        $this->empresaService = $empresaService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->empresaService->getAll();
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
    public function getAllById()
    {
        try {
            $response = $this->empresaService->getAllById();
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
            $response = $this->empresaService->search($request->query());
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
    public function searchAReceber(Request $request)
    {
        try {
            $response = $this->empresaService->searchAReceber($request->query());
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
    public function searchAPagar(Request $request)
    {
        try {
            $response = $this->empresaService->searchAPagar($request->query());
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
    public function searchEmp(Request $request)
    {
        try {
            $response = $this->empresaService->searchEmp($request->query());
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
    public function searchRetorno(Request $request)
    {
        try {
            $response = $this->empresaService->searchRetorno($request->query());
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreEmpresaRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreEmpresaRequest $request)
    {
        try {
            $dados = $request->all([
                'no_empresa',
                'nu_cnpj_cpf',
                'end_empresa',
                'tel_empresa',
                'plano',
                'dt_criacao',
                'dt_expiracao',
                'dt_pagamento',
                'cid_empresa',
                'cep_empresa',
                'nu_end',
                'ds_bairro',
                'customerAsaasId',
                'subscriptionAsaasId',
                'ref_braip'
            ]);
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->empresaService->create($dados);

            $idEmpresa = $model->id_empresa;

            EmpresaItens::create([
                'id_empresa' => $idEmpresa,
                'dt_criacao' => $dados['dt_criacao'],
            ]);

            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }


    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateEmpresaRequest  $request
     * @param  \App\Models\Empresa  $empresa
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateEmpresaRequest $request, Empresa $empresa)
    {
        try {
            $model = $this->empresaService->update($empresa, $request->all());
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
     * @param  \App\Models\Empresa  $empresa
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->empresaService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
