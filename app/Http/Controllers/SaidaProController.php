<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreSaidaProRequest;
use App\Http\Requests\UpdateSaidaProRequest;
use App\Models\Produto;
use App\Models\SaidaPro;
use App\Services\SaidaProService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SaidaProController extends Controller
{

    protected $saidaProService;

    /**
     * Construtor da classe
     *
     * @param saidaProService $saidaProService
     */
    public function __construct(SaidaProService $saidaProService)
    {
        $this->saidaProService = $saidaProService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->saidaProService->getAll();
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
                $this->saidaProService->search($request->query()),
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
     * @param  \App\Http\Requests\StoreSaidaProRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreSaidaProRequest $request)
    {
        DB::beginTransaction();
        try {
            $dados = $request->all(['id_empresa', 'id_pro', 'qtd_saida', 'ds_saida', 'dt_criacao']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->saidaProService->create($dados);

            // Atualizar estoque do produto ao fazer uma saida
            $produto = Produto::findOrFail($dados['id_pro']);
            $produto->estoque -= $dados['qtd_saida'];
            $produto->save();

            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollback();
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
