<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreClienteRequest;
use App\Http\Requests\UpdateClienteRequest;
use App\Models\Cliente;
use App\Services\ClienteService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Str;


class ClienteController extends Controller
{

    protected $clienteService;

    /**
     * Construtor da classe
     *
     * @param ClienteService $clienteService
     */
    public function __construct(ClienteService $clienteService)
    {
        $this->clienteService = $clienteService;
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
                $this->clienteService->getAll($request->get('data') ?? []),
                $request->all()
            );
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
            $response = Pagination::build(
                $this->clienteService->search($request->query()),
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
    public function getCli(Request $request)
    {
        try {
            $response = $this->clienteService->getCli($request->query());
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
    public function searchEmp(Request $request)
    {
        try {
            $attributes = $request->all();
            $response = $this->clienteService->searchEmp($attributes);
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
    public function searchRetorno(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->clienteService->searchRetorno($request->query()),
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
            $response = $this->clienteService->getSelect();
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreClienteRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreClienteRequest $request)
    {
        try {
            $dados = $request->all(['no_cliente', 'tel_cliente', 'nu_cnpj_cpf', 'cep_cliente', 'end_cliente', 'cid_cliente', 'dt_criacao', 'id_empresa', 'chave']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual

            // Gera uma chave única de 5 caracteres
            $chaveUnica = substr(preg_replace('/[^a-zA-Z0-9]/', '', base64_encode(Str::uuid()->toString())), 0, 5);
            $dados['chave'] = $chaveUnica;

            $model = $this->clienteService->create($dados);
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
     * @param  \App\Models\Cliente  $cliente
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->clienteService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateClienteRequest  $request
     * @param  \App\Models\Cliente  $cliente
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateClienteRequest $request, Cliente $cliente)
    {
        try {
            $model = $this->clienteService->update($cliente, $request->all());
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
     * @param  \App\Models\Cliente  $cliente
     * @return \Illuminate\Http\Response
     */
    public function destroy(Cliente $cliente)
    {
        try {
            $this->clienteService->delete($cliente);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
