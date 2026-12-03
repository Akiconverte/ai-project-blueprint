<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreHorariosFuncionariosRequest;
use App\Http\Requests\UpdateHorariosFuncionariosRequest;
use App\Models\HorariosFuncionarios;
use App\Services\HorariosFuncionariosService;
use Exception;
use Illuminate\Http\Request;

class HorariosFuncionariosController extends Controller
{

    protected $horariosFuncionariosService;

    /**
     * Construtor da classe
     *
     * @param HorariosFuncionariosService $horariosFuncionariosService
     */
    public function __construct(HorariosFuncionariosService $horariosFuncionariosService)
    {
        $this->horariosFuncionariosService = $horariosFuncionariosService;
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
                $this->horariosFuncionariosService->getAll($request->get('data') ?? []),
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
                $this->horariosFuncionariosService->search($request->post('data')),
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
     * @param  \App\Http\Requests\StoreHorariosFuncionariosRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreHorariosFuncionariosRequest $request)
    {
        try {
            $dados = $request->all(['id_usuario', 'id_empresa', 'horario_inicio', 'horario_fim', 'horario_almoco_inicio', 'horario_almoco_fim', 'dt_criacao', 'dia_semana']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->horariosFuncionariosService->create($dados);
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
     * @param  \App\Models\HorariosFuncionarios  $horariosFuncionario
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->horariosFuncionariosService->getById($id);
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
            $model = $this->horariosFuncionariosService->getAllId($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateHorariosFuncionariosRequest  $request
     * @param  \App\Models\HorariosFuncionarios  $horariosFuncionario
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateHorariosFuncionariosRequest $request, HorariosFuncionarios $horariosFuncionario)
    {
        try {
            $model = $this->horariosFuncionariosService->update($horariosFuncionario, $request->all());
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
     * @param  \App\Models\HorariosFuncionarios  $horariosFuncionario
     * @return \Illuminate\Http\Response
     */
    public function destroy(HorariosFuncionarios $horariosFuncionario)
    {
        try {
            $this->horariosFuncionariosService->delete($horariosFuncionario);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
