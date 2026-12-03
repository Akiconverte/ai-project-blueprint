<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreUsuario2Request;
use App\Http\Requests\StoreUsuarioRequest;
use App\Http\Requests\UpdateUsuarioRequest;
use App\Mail\UsuarioCriadoMail;
use App\Models\Agenda;
use App\Models\Cliente;
use App\Models\Empresa;
use App\Models\HorariosFuncionarios;
use App\Models\Menu;
use App\Models\Notificacao;
use App\Models\NotificacaoUsuario;
use App\Models\Servico;
use App\Models\ServicoUsuario;
use App\Models\Usuario;
use App\Services\UsuarioService;
use Carbon\Carbon;
use Exception;
use GuzzleHttp\Client;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class UsuarioController extends Controller
{

    protected $usuarioService;

    /**
     * Construtor da classe
     *
     * @param UsuarioService $usuarioService
     */
    public function __construct(UsuarioService $usuarioService)
    {
        $this->usuarioService = $usuarioService;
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
                $this->usuarioService->getAll($request->get('data') ?? []),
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
    public function getUser()
    {
        try {
            $response = $this->usuarioService->getUser();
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
                $this->usuarioService->search($request->post('data') ?? []),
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
            $response = $this->usuarioService->searchEmp($request->query());
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    public function getSelect()
    {
        try {
            $response = $this->usuarioService->getSelect();
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreUsuarioRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreUsuarioRequest $request)
    {
        DB::beginTransaction();
        try {
            $dados = $request->all([
                'no_usuario',
                'ds_foto',
                'ds_email',
                'ds_senha',
                'in_ativo',
                'in_atendimento',
                'dt_criacao',
                'id_empresa',
                'end_usuario',
                'cid_usuario',
                'nu_cpf',
                'pix_usuario',
                'tipo_pix',
                'tel_usuario',
                'comissao',
                'cargo',
                'salario',
                'usuario_criador'
            ]);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual
            $model = $this->usuarioService->create($dados);

            // Criar menu para o novo usuário
            $this->criarMenuParaUsuario($model, $dados);

            $this->criarHorariosPadraoParaUsuario($model, $dados);
            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollBack();
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * cria o usuario adm ao criar uma nova empresa.
     *
     * @param  \App\Http\Requests\StoreUsuarioRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create2(StoreUsuario2Request $request)
    {
        DB::beginTransaction();
        try {
            $dados = $request->all([
                'no_usuario',
                'ds_foto',
                'ds_email',
                'ds_senha',
                'in_ativo',
                'in_atendimento',
                'dt_criacao',
                'id_empresa',
                'end_usuario',
                'cid_usuario',
                'nu_cpf',
                'pix_usuario',
                'tipo_pix',
                'tel_usuario',
                'comissao',
                'cargo',
                'salario',
                'usuario_criador'
            ]);

            $dados['usuario_criador'] = true;
            $dados['in_ativo'] = true;
            $dados['in_atendimento'] = true;
            $dados['cargo'] = "Administrador";

            $dados['dt_criacao'] = now(); // Salva a data atual

            $model = $this->usuarioService->create($dados);

            // Criar menu para o novo usuário
            $this->criarMenuParaUsuario($model, $dados);

            $this->criarHorariosPadraoParaUsuario($model, $dados);

            $this->criarDadosTesteParaAEmpresaNova($model, $dados);

            $this->sendWelcomeEmail($model, $dados);

            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollBack();
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Envia um e-mail de novo cadastro usando a API do Mailchimp com conteúdo personalizado.
     *
     * @param  \App\Models\Usuario  $usuario
     * @return \Illuminate\Http\Response
     */
    protected function sendWelcomeEmail(Usuario $usuario, array $dados)
        {
            $apiKey = env('MAILCHIMP_API_KEY');
            $serverPrefix = env('MAILCHIMP_SERVER_PREFIX', 'us14');

        $empresa = Empresa::find($usuario->id_empresa);

        // Criar uma campanha
        $campaignResponse = Http::withHeaders([
            'Authorization' => 'apikey ' . $apiKey,
            'Content-Type' => 'application/json',
        ])->post("https://$serverPrefix.api.mailchimp.com/3.0/campaigns", [
            'recipients' => [
                'list_id' => 'fb2ce5cf75',
            ],
            'type' => 'regular',
            'settings' => [
                'subject_line' => 'Novo Cadastro no AgendGest',
                'from_name' => 'AgendGest',
                'reply_to' => 'agendgest@gmail.com',
            ],
        ]);

        if ($campaignResponse->successful()) {
            $campaignId = $campaignResponse->json()['id'];

            $contentResponse = Http::withHeaders([
                'Authorization' => 'apikey ' . $apiKey,
                'Content-Type' => 'application/json',
            ])->put("https://$serverPrefix.api.mailchimp.com/3.0/campaigns/$campaignId/content", [
                'html' => $this->getNotificationEmailContent($usuario, $empresa),
            ]);

            if ($contentResponse->successful()) {
                // Enviar a campanha
                $sendResponse = Http::withHeaders([
                    'Authorization' => 'apikey ' . $apiKey,
                    'Content-Type' => 'application/json',
                ])->post("https://$serverPrefix.api.mailchimp.com/3.0/campaigns/$campaignId/actions/send");

                if (!$sendResponse->successful()) {
                    throw new Exception('Erro ao enviar a campanha: ' . $sendResponse->body());
                }
            } else {
                throw new Exception('Erro ao atualizar o conteúdo da campanha: ' . $contentResponse->body());
            }
        } else {
            throw new Exception('Erro ao criar a campanha: ' . $campaignResponse->body());
        }
    }


    /**
     * Gera o conteúdo HTML do e-mail de notificação.
     *
     * @param \App\Models\Usuario $usuario
     * @param \App\Models\Empresa $empresa
     * @return string
     */
    protected function getNotificationEmailContent(Usuario $usuario, Empresa $empresa)
    {
        $telefoneUsuario = preg_replace('/[^0-9]/', '', $usuario->tel_usuario);
        $telefoneWhatsApp = "https://wa.me/55{$telefoneUsuario}";

        return "
     <html>
    <body style='font-family: Arial, sans-serif;'>
        <h1>Notificação de Novo Cadastro</h1>
        <p>Um novo usuário se cadastrou no AgendGest.</p>
        <p>Informações:</p>
        <ul style='list-style-type: none; padding: 0;'>
            <li><strong>Nome da Empresa:</strong> {$empresa->no_empresa}</li>
            <li><strong>Plano:</strong> {$empresa->plano}</li>
            <li><strong>Nome do Usuário:</strong> {$usuario->no_usuario}</li>
            <li><strong>Email:</strong> {$usuario->ds_email}</li>
            <li><strong>Telefone:</strong> {$usuario->tel_usuario}</li>
        </ul>
        <div style='text-align: center; margin-top: 20px;'>
            <a href='{$telefoneWhatsApp}' style='display: inline-block; padding: 10px 20px; font-size: 16px; color: white; background-color: #007bff; border-radius: 5px; text-decoration: none;' target='_blank'>
                Contato pelo WhatsApp
            </a>
        </div>
     </body>
    </html>
    ";
    }



    /**
     * Display the specified resource.
     *
     * @param  \App\Models\Usuario  $usuario
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->usuarioService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateUsuarioRequest  $request
     * @param  \App\Models\Usuario  $usuario
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateUsuarioRequest $request, Usuario $usuario)
    {
        try {
            $model = $this->usuarioService->update($usuario, $request->all());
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
     * @param  \App\Models\Usuario  $usuario
     * @return \Illuminate\Http\Response
     */
    public function destroy(Usuario $usuario)
    {
        try {
            $this->usuarioService->delete($usuario);
            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * Cria um menu para um novo usuário.
     *
     * @param  \App\Models\Usuario  $usuario
     * @param  array  $dados
     */
    public function criarMenuParaUsuario(Usuario $usuario, array $dados)
    {

        if ($dados['cargo'] === "Administrador") {
            $menuItems = [
                ['id' => 1, 'ativo' => true],
                ['id' => 8, 'ativo' => true],
                ['id' => 7, 'ativo' => true],
                ['id' => 9, 'ativo' => true],
                ['id' => 10, 'ativo' => true],
                ['id' => 11, 'ativo' => true],
                ['id' => 12, 'ativo' => true],
                ['id' => 18, 'ativo' => true],
                ['id' => 13, 'ativo' => true],
                ['id' => 20, 'ativo' => true],
                ['id' => 23, 'ativo' => true],
                ['id' => 24, 'ativo' => true],
                ['id' => 25, 'ativo' => true],
                ['id' => 26, 'ativo' => true],
                ['id' => 27, 'ativo' => true],
                ['id' => 28, 'ativo' => true],
                ['id' => 29, 'ativo' => true],
                ['id' => 30, 'ativo' => true],
                ['id' => 31, 'ativo' => true],
                ['id' => 32, 'ativo' => true],
                ['id' => 33, 'ativo' => true],
                ['id' => 34, 'ativo' => true],
                ['id' => 35, 'ativo' => true],
                ['id' => 36, 'ativo' => true],
                ['id' => 37, 'ativo' => true],
                ['id' => 38, 'ativo' => false], // area do profissional
                ['id' => 39, 'ativo' => false], // area do profissional
                ['id' => 40, 'ativo' => false], // area do profissional
                ['id' => 41, 'ativo' => true],
                ['id' => 42, 'ativo' => true],
                ['id' => 43, 'ativo' => true],
                ['id' => 44, 'ativo' => true],
                ['id' => 45, 'ativo' => true],
                ['id' => 46, 'ativo' => true],
                ['id' => 47, 'ativo' => false], // area do profissional
                ['id' => 48, 'ativo' => false], // area do profissional
                ['id' => 49, 'ativo' => false], // area do profissional
                ['id' => 50, 'ativo' => true],
                ['id' => 51, 'ativo' => true],
            ];
        } else {

            $menuItems = [
                ['id' => 1, 'ativo' => false],
                ['id' => 8, 'ativo' => false],
                ['id' => 7, 'ativo' => false],
                ['id' => 9, 'ativo' => false],
                ['id' => 10, 'ativo' => false],
                ['id' => 11, 'ativo' => false],
                ['id' => 12, 'ativo' => false],
                ['id' => 18, 'ativo' => false],
                ['id' => 13, 'ativo' => false],
                ['id' => 20, 'ativo' => false],
                ['id' => 23, 'ativo' => false],
                ['id' => 24, 'ativo' => false],
                ['id' => 25, 'ativo' => false],
                ['id' => 26, 'ativo' => false],
                ['id' => 27, 'ativo' => false],
                ['id' => 28, 'ativo' => false],
                ['id' => 29, 'ativo' => false],
                ['id' => 30, 'ativo' => false],
                ['id' => 31, 'ativo' => false],
                ['id' => 32, 'ativo' => false],
                ['id' => 33, 'ativo' => false],
                ['id' => 34, 'ativo' => false],
                ['id' => 35, 'ativo' => false],
                ['id' => 36, 'ativo' => false],
                ['id' => 37, 'ativo' => false],
                ['id' => 38, 'ativo' => true], // area do profissional
                ['id' => 39, 'ativo' => true], // area do profissional
                ['id' => 40, 'ativo' => true], // area do profissional
                ['id' => 41, 'ativo' => false],
                ['id' => 42, 'ativo' => false],
                ['id' => 43, 'ativo' => false],
                ['id' => 44, 'ativo' => false],
                ['id' => 45, 'ativo' => false],
                ['id' => 46, 'ativo' => false],
                ['id' => 47, 'ativo' => true], // area do profissional
                ['id' => 48, 'ativo' => true], // area do profissional
                ['id' => 49, 'ativo' => true], // area do profissional
                ['id' => 50, 'ativo' => true],
                ['id' => 51, 'ativo' => false],
            ];
        }




        foreach ($menuItems as $menuItem) {
            // Crie um novo registro na tabela menu_usuario para o usuário
            Menu::create([
                'id_empresa' => $dados['id_empresa'],
                'id_usuario' => $usuario->id_usuario,
                'id_menu_item' => $menuItem['id'],
                'in_ativo' => $menuItem['ativo'],
            ]);
        }
    }


    /**
     * Cria horários padrão para um novo usuário.
     *
     * @param  \App\Models\Usuario  $usuario
     * @param  array  $dados
     */
    private function criarHorariosPadraoParaUsuario(Usuario $usuario, array $dados)
    {
        $diasSemana = [
            'Segunda-feira',
            'Terça-feira',
            'Quarta-feira',
            'Quinta-feira',
            'Sexta-feira'
        ];


        foreach ($diasSemana as $dia) {
            HorariosFuncionarios::create([
                'id_usuario' => $usuario->id_usuario,
                'id_empresa' => $dados['id_empresa'],
                'horario_inicio' => '08:00:00',
                'horario_fim' => '18:00:00',
                'horario_almoco_inicio' => '12:00:00',
                'horario_almoco_fim' => '13:00:00',
                'dt_criacao' => $dados['dt_criacao'],
                'dia_semana' => $dia
            ]);
        }
    }


    /**
     * Cria serviço, cliente, agenda testes para a empresa que esta sendo criada.
     *
     * @param  \App\Models\Usuario  $usuario
     * @param  array  $dados
     */
    private function criarDadosTesteParaAEmpresaNova(Usuario $usuario, array $dados)
    {
        // Criar o serviço teste
        $servicoDados = [
            'no_servico' => 'Serviço teste',
            'ds_servico' => 'Esse serviço é apenas um teste',
            'valor' => '50.00',
            'ds_tempo' => '30',
            'id_empresa' => $dados['id_empresa'],
            'dt_criacao' => $dados['dt_criacao'],
            'in_ativo' => true,
        ];
        $servico = Servico::create($servicoDados);

        // Atribuir o serviço teste ao usuário
        $servicoUsuarioDados = [
            'id_servico' => $servico->id_servico,
            'id_usuario' => $usuario->id_usuario,
            'id_empresa' => $dados['id_empresa'],
        ];
        ServicoUsuario::create($servicoUsuarioDados);

        // Criar o cliente teste
        $clienteDados = [
            'no_cliente' => 'Cliente teste',
            'tel_cliente' => '(00) 00000-0000',
            'id_empresa' => $dados['id_empresa'],
            'dt_criacao' => $dados['dt_criacao'],
        ];
        $cliente = Cliente::create($clienteDados);

        // Calcular data de serviço como amanhã
        $dataServico = Carbon::tomorrow()->format('Y-m-d');

        // Criar o agendamento teste
        $agendamentoDados = [
            'id_servico' => $servico->id_servico,
            'id_usuario' => $usuario->id_usuario,
            'id_empresa' => $dados['id_empresa'],
            'id_cliente' => $cliente->id_cliente,
            'dt_servico' => $dataServico,
            'hr_servico' => '08:00:00',
            'in_lembrete' => true,
            'in_lembrete24' => true,
            'dt_criacao' => $dados['dt_criacao'],
        ];
        Agenda::create($agendamentoDados);

        $mensagem = "Seja bem-vindo(a), $usuario->no_usuario! Sua conta foi criada com sucesso. Foram adicionados um serviço de teste, um cliente teste e um agendamento de teste para sua análise inicial. Fique à vontade para explorar e configurar sua conta conforme necessário. Em caso de dúvidas ou necessidade de suporte, entre em contato conosco. Estamos aqui para ajudar!";



        $notificacao = Notificacao::create([
            'id_empresa' => $dados['id_empresa'],
            'ds_tipo_evento' => "Seja bem-vindo(a), $usuario->no_usuario!",
            'ds_mensagem' => $mensagem,
            'dt_criacao' => $dados['dt_criacao']
        ]);

        NotificacaoUsuario::create([
            'id_notificacao' => $notificacao->id_notificacao,
            'id_empresa' => $dados['id_empresa'],
            'id_usuario' => $usuario->id_usuario,
            'in_visualizado' => false,
            'dt_criacao' => $dados['dt_criacao']
        ]);
    }
}
