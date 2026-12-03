<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreNotificacaoUsuarioRequest;
use App\Http\Requests\UpdateNotificacaoUsuarioRequest;
use App\Models\NotificacaoUsuario;
use App\Services\NotificacaoUsuarioService;
use Exception;
use Illuminate\Http\Request;

class NotificacaoUsuarioController extends Controller
{

    protected $notificacaoUsuarioService;

    /**
     * Construtor da classe
     *
     * @param NotificacaoUsuarioService $notificacaoUsuarioService
     */
    public function __construct(NotificacaoUsuarioService $notificacaoUsuarioService)
    {
        $this->notificacaoUsuarioService = $notificacaoUsuarioService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->notificacaoUsuarioService->getAll() ?? [];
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
                $this->notificacaoUsuarioService->search($request->query()),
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
     * @param  \App\Http\Requests\StoreNotificacaoUsuarioRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreNotificacaoUsuarioRequest $request)
    {
        try {
            $dados = $request->all(['id_notificacao', 'id_empresa', 'id_usuario', 'in_visualizado', 'dt_criacao']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->notificacaoUsuarioService->create($dados);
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
     * @param  \App\Http\Requests\UpdateNotificacaoUsuarioRequest  $request
     * @param  \App\Models\NotificacaoUsuario  $notificacaoUsuario
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateNotificacaoUsuarioRequest $request, NotificacaoUsuario $notificacaoUsuario)
    {
        try {
            $model = $this->notificacaoUsuarioService->update($notificacaoUsuario, $request->all());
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
     * @param  \App\Models\NotificacaoUsuario  $notificacaoUsuario
     * @return \Illuminate\Http\Response
     */
    public function destroy(NotificacaoUsuario $notificacaoUsuario)
    {
        try {
            $this->notificacaoUsuarioService->delete($notificacaoUsuario);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
