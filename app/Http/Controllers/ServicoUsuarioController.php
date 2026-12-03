<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreServicoUsuarioRequest;
use App\Http\Requests\UpdateServicoUsuarioRequest;
use App\Models\ServicoUsuario;
use App\Services\ServicoUsuarioService;
use Exception;
use Illuminate\Http\Request;

class ServicoUsuarioController extends Controller
{

    protected $servicoUsuarioService;

    /**
     * Construtor da classe
     *
     * @param ServicoUsuarioService $servicoUsuarioService
     */
    public function __construct(ServicoUsuarioService $servicoUsuarioService)
    {
        $this->servicoUsuarioService = $servicoUsuarioService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->servicoUsuarioService->getAll();
            return response()->json(new ResponseJsonDto($response), 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function getSelect()
    {
        try {
            $response = $this->servicoUsuarioService->getSelect();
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
                $this->servicoUsuarioService->search($request->post('data') ?? []),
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
    public function searchEmp(Request $request)
    {
        try {
            $response = $this->servicoUsuarioService->searchEmp($request->query());
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreServicoUsuarioRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreServicoUsuarioRequest $request)
    {
        try {
            $dados = $request->all(['id_servico', 'id_usuario', 'id_empresa']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $model = $this->servicoUsuarioService->create($dados);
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
     * @param  \App\Models\servicoUsuario  $servicoUsuario
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->servicoUsuarioService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Display the specified resource.
     *
     * @param  \App\Models\HorariosFuncionarios  $horariosFuncionario
     * @return \Illuminate\Http\Response
     */
    public function getAllId($id)
    {
        try {
            $model = $this->servicoUsuarioService->getAllId($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }



    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateServicoUsuarioRequest  $request
     * @param  \App\Models\ServicoUsuario  $servicoUsuario
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateServicoUsuarioRequest $request, ServicoUsuario $servicoUsuario)
    {
        try {
            $model = $this->servicoUsuarioService->update($servicoUsuario, $request->all());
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
     * @param  \App\Models\ServicoUsuario  $servicoUsuario
     * @return \Illuminate\Http\Response
     */
    public function destroy(ServicoUsuario $servicoUsuario)
    {
        try {
            $this->servicoUsuarioService->delete($servicoUsuario);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
