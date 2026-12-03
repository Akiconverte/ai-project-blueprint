<?php

use App\Http\Controllers\AgendaController;
use App\Http\Controllers\ApiCnpjForController;
use App\Http\Controllers\UploadController;
use App\Http\Controllers\AssasController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BloquearAgendaController;
use App\Http\Controllers\CargoController;
use App\Http\Controllers\CategoriaProdutoController;
use App\Http\Controllers\CategoriaServicoController;
use App\Http\Controllers\ClienteController;
use App\Http\Controllers\ComandasController;
use App\Http\Controllers\CompraController;
use App\Http\Controllers\ContasAPagarController;
use App\Http\Controllers\ContasAReceberController;
use App\Http\Controllers\EmpresaController;
use App\Http\Controllers\EmpresaItensController;
use App\Http\Controllers\FormaPagamentoController;
use App\Http\Controllers\FornecedorController;
use App\Http\Controllers\HorariosFuncionariosController;
use App\Http\Controllers\KiwifyController;
use App\Http\Controllers\MenuController;
use App\Http\Controllers\MercadoPagoController;
use App\Http\Controllers\NotificacaoUsuarioController;
use App\Http\Controllers\ProdutoController;
use App\Http\Controllers\SaidaProController;
use App\Http\Controllers\ServicoController;
use App\Http\Controllers\ServicoUsuarioController;
use App\Http\Controllers\UsuarioController;
use App\Http\Controllers\VendaController;
use App\Http\Controllers\PedidoLojaController;
use App\Http\Controllers\AdminEmpresaController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
    return $request->user();
});

//Rotas de empresa
Route::middleware('jwt.auth')->prefix('empresa')->group(function () {
    Route::get('/', [EmpresaController::class, 'index'])->name('empresa.index');
    Route::get('/getAllById', [EmpresaController::class, 'getAllById'])->name('empresa.getAllById');
    Route::get('/search', [EmpresaController::class, 'search'])->name('empresa.search');
    Route::get('/searchRetorno', [EmpresaController::class, 'searchRetorno'])->name('empresa.searchRetorno');
    Route::get('/searchEmp', [EmpresaController::class, 'searchEmp'])->name('empresa.searchEmp')->withoutMiddleware(['jwt.auth']);
    Route::get('/searchAPagar', [EmpresaController::class, 'searchAPagar'])->name('empresa.searchAPagar');
    Route::get('/searchAReceber', [EmpresaController::class, 'searchAReceber'])->name('empresa.searchAReceber');
    Route::post('/create', [EmpresaController::class, 'create'])->name('empresa.create')->withoutMiddleware(['jwt.auth']);
    Route::get('/{empresa}', [EmpresaController::class, 'getById'])->name('empresa.getById');
    Route::put('/update/{empresa}', [EmpresaController::class, 'update'])->name('empresa.update');
    Route::delete('/delete/{empresa}', [EmpresaController::class, 'destroy'])->name('empresa.destroy');
});

//Rotas de empresa_itens
Route::middleware('jwt.auth')->prefix('empresaItens')->group(function () {
    Route::get('/', [EmpresaItensController::class, 'index'])->name('empresaItens.index');
    Route::get('/search', [EmpresaItensController::class, 'search'])->name('empresaItens.search');
    Route::post('/create', [EmpresaItensController::class, 'create'])->name('empresaItens.create');
    Route::get('/{empresaItens}', [EmpresaItensController::class, 'getById'])->name('empresaItens.getById')->withoutMiddleware(['jwt.auth']);
    Route::put('/update/{empresaItens}', [EmpresaItensController::class, 'update'])->name('empresaItens.update');
    Route::delete('/delete/{empresaItens}', [EmpresaItensController::class, 'destroy'])->name('empresaItens.destroy');
});

//Rotas de autenticação
Route::controller(AuthController::class)->prefix('auth')->group(function () {
    Route::post('/', 'index');
    Route::post('logout', 'logout')->middleware('jwt.auth');
    Route::post('refresh', 'refresh')->middleware('jwt.auth');
    Route::post('me', 'me')->middleware('jwt.auth');
    Route::post('/gerarSuperAdmin', [AuthController::class, 'gerarSuperAdmin']);
    Route::post('/onboarding/provision', [\App\Http\Controllers\OnboardingController::class, 'provision']);
});

//Rotas do menu
Route::middleware('jwt.auth')->prefix('menu')->group(function () {
    Route::get('/', [MenuController::class, 'getMenu'])->name('menu.getMenu');
    Route::get('/search', [MenuController::class, 'search'])->name('menu.search');
    Route::put('/update', [MenuController::class, 'update'])->name('menu.update');
});

//Rotas de Usuario
Route::middleware('jwt.auth')->prefix('usuario')->group(function () {
    Route::get('/', [UsuarioController::class, 'index'])->name('usuario.index');
    Route::get('/searchEmp', [UsuarioController::class, 'searchEmp'])->name('cargo.searchEmp')->withoutMiddleware(['jwt.auth']);
    Route::get('/getSelect', [UsuarioController::class, 'getSelect'])->name('usuario.getSelect');
    Route::get('/getUser', [UsuarioController::class, 'getUser'])->name('usuario.getUser');
    Route::post('/create', [UsuarioController::class, 'create'])->name('usuario.create');
    Route::post('/create2', [UsuarioController::class, 'create2'])->name('usuario.create2')->withoutMiddleware(['jwt.auth']);
    Route::get('/{usuario}', [UsuarioController::class, 'getById'])->name('usuario.getById');
    Route::put('/update/{usuario}', [UsuarioController::class, 'update'])->name('usuario.update');
    Route::delete('/delete/{usuario}', [UsuarioController::class, 'destroy'])->name('usuario.destroy');
});

//Rotas de cargos
Route::middleware('jwt.auth')->prefix('cargo')->group(function () {
    Route::get('/', [CargoController::class, 'index'])->name('cargo.index');
    Route::get('/search', [CargoController::class, 'search'])->name('cargo.search');
    Route::post('/create', [CargoController::class, 'create'])->name('cargo.create');
    Route::get('/{cargo}', [CargoController::class, 'getById'])->name('cargo.getById');
    Route::put('/update/{cargo}', [CargoController::class, 'update'])->name('cargo.update');
    Route::delete('/delete/{cargo}', [CargoController::class, 'destroy'])->name('cargo.destroy');
});


//Rotas de Fornecedor
Route::middleware('jwt.auth')->prefix('fornecedor')->group(function () {
    Route::get('/', [FornecedorController::class, 'index'])->name('fornecedor.index');
    Route::get('/getSelect', [FornecedorController::class, 'getSelect'])->name('fornecedor.getSelect');
    Route::post('/create', [FornecedorController::class, 'create'])->name('fornecedor.create');
    Route::get('/{fornecedor}', [FornecedorController::class, 'getById'])->name('fornecedor.getById');
    Route::put('/update/{fornecedor}', [FornecedorController::class, 'update'])->name('fornecedor.update');
    Route::delete('/delete/{fornecedor}', [FornecedorController::class, 'destroy'])->name('fornecedor.destroy');
});

//Rotas de Horário
Route::middleware('jwt.auth')->prefix('horariosFuncionario')->group(function () {
    Route::get('/', [HorariosFuncionariosController::class, 'index'])->name('horariosFuncionario.index');
    Route::post('/create', [HorariosFuncionariosController::class, 'create'])->name('horariosFuncionario.create');
    Route::get('/{horariosFuncionario}', [HorariosFuncionariosController::class, 'getById'])->name('horariosFuncionario.getById');
    Route::get('/getAllId/{horariosFuncionario}', [HorariosFuncionariosController::class, 'getAllId'])->name('horariosFuncionario.getAllId');
    Route::put('/update/{horariosFuncionario}', [HorariosFuncionariosController::class, 'update'])->name('horariosFuncionario.update');
    Route::delete('/delete/{horariosFuncionario}', [HorariosFuncionariosController::class, 'destroy'])->name('horariosFuncionario.destroy');
});


//Rotas de serviços
Route::middleware('jwt.auth')->prefix('servico')->group(function () {
    Route::get('/', [ServicoController::class, 'index'])->name('servico.index');
    Route::get('/search', [ServicoController::class, 'search'])->name('servico.search');
    Route::get('/searchEmp', [ServicoController::class, 'searchEmp'])->name('servico.searchEmp')->withoutMiddleware(['jwt.auth']);
    Route::get('/getSelect', [ServicoController::class, 'getSelect'])->name('servico.getSelect');
    Route::post('/create', [ServicoController::class, 'create'])->name('servico.create');
    Route::get('/{servico}', [ServicoController::class, 'getById'])->name('servico.getById');
    Route::get('/getAllId/{servico}', [ServicoController::class, 'getAllId'])->name('servico.getAllId');
    Route::put('/update/{servico}', [ServicoController::class, 'update'])->name('servico.update');
    Route::delete('/delete/{servico}', [ServicoController::class, 'destroy'])->name('servico.destroy');
});


//Rotas de categoriaServico
Route::middleware('jwt.auth')->prefix('categoriaServico')->group(function () {
    Route::get('/', [CategoriaServicoController::class, 'index'])->name('categoriaServico.index');
    Route::get('/search', [CategoriaServicoController::class, 'search'])->name('categoriaServico.search');
    Route::get('/getSelect', [CategoriaServicoController::class, 'getSelect'])->name('categoriaServico.getSelect');
    Route::post('/create', [CategoriaServicoController::class, 'create'])->name('categoriaServico.create');
    Route::get('/{categoriaServico}', [CategoriaServicoController::class, 'getById'])->name('categoriaServico.getById');
    Route::get('/getAllId/{categoriaServico}', [CategoriaServicoController::class, 'getAllId'])->name('categoriaServico.getAllId');
    Route::put('/update/{categoriaServico}', [CategoriaServicoController::class, 'update'])->name('categoriaServico.update');
    Route::delete('/delete/{categoriaServico}', [CategoriaServicoController::class, 'destroy'])->name('categoriaServico.destroy');
});


//Rotas de serviço usuario
Route::middleware('jwt.auth')->prefix('servicoUsuario')->group(function () {
    Route::get('/', [ServicoUsuarioController::class, 'index'])->name('servicoUsuario.index');
    Route::get('/search', [ServicoUsuarioController::class, 'search'])->name('servicoUsuario.search');
    Route::get('/searchEmp', [ServicoUsuarioController::class, 'searchEmp'])->name('servicoUsuario.searchEmp')->withoutMiddleware(['jwt.auth']);
    Route::get('/getSelect', [ServicoUsuarioController::class, 'getSelect'])->name('servicoUsuario.getSelect');
    Route::post('/create', [ServicoUsuarioController::class, 'create'])->name('servicoUsuario.create');
    Route::get('/{servicoUsuario}', [ServicoUsuarioController::class, 'getById'])->name('servicoUsuario.getById');
    Route::get('/getAllId/{servicoUsuario}', [ServicoUsuarioController::class, 'getAllId'])->name('servicoUsuario.getAllId');
    Route::put('/update/{servicoUsuario}', [ServicoUsuarioController::class, 'update'])->name('servicoUsuario.update');
    Route::delete('/delete/{servicoUsuario}', [ServicoUsuarioController::class, 'destroy'])->name('servicoUsuario.destroy');
});


//Rotas de cliente
Route::prefix('cliente/auth')->group(function () {
    Route::post('/check', [\App\Http\Controllers\ClienteAuthController::class, 'checkStatus']);
    Route::post('/verify-otp', [\App\Http\Controllers\ClienteAuthController::class, 'verifyOtp']);
    Route::post('/create-password', [\App\Http\Controllers\ClienteAuthController::class, 'createPassword']);
    Route::post('/login-password', [\App\Http\Controllers\ClienteAuthController::class, 'loginPassword']);
});

Route::middleware('jwt.auth')->prefix('cliente')->group(function () {
    Route::get('/', [ClienteController::class, 'index'])->name('cliente.index');
    Route::get('/search', [ClienteController::class, 'search'])->name('cliente.search');
    Route::get('/getCli', [ClienteController::class, 'getCli'])->name('cliente.getCli')->withoutMiddleware(['jwt.auth']);
    Route::post('/searchEmp', [ClienteController::class, 'searchEmp'])->name('cliente.searchEmp')->withoutMiddleware(['jwt.auth']);
    Route::get('/searchRetorno', [ClienteController::class, 'searchRetorno'])->name('cliente.searchRetorno');
    Route::get('/getSelect', [ClienteController::class, 'getSelect'])->name('cliente.getSelect');
    Route::post('/create', [ClienteController::class, 'create'])->name('cliente.create');
    Route::get('/{cliente}', [ClienteController::class, 'getById'])->name('cliente.getById');
    Route::get('/getAllId/{cliente}', [ClienteController::class, 'getAllId'])->name('cliente.getAllId');
    Route::put('/update/{cliente}', [ClienteController::class, 'update'])->name('cliente.update');
    Route::delete('/delete/{cliente}', [ClienteController::class, 'destroy'])->name('cliente.destroy');
});



//Rotas de produto
Route::middleware('jwt.auth')->prefix('produto')->group(function () {
    Route::get('/', [ProdutoController::class, 'index'])->name('produto.index');
    Route::get('/search', [ProdutoController::class, 'search'])->name('produto.search');
    Route::get('/searchRetorno', [ProdutoController::class, 'searchRetorno'])->name('produto.searchRetorno');
    Route::get('/searchEmp', [ProdutoController::class, 'searchEmp'])->name('produto.searchEmp')->withoutMiddleware(['jwt.auth']);
    Route::get('/getSelect', [produtoController::class, 'getSelect'])->name('produto.getSelect');
    Route::post('/create', [ProdutoController::class, 'create'])->name('produto.create');
    Route::get('/{produto}', [ProdutoController::class, 'getById'])->name('produto.getById');
    Route::get('/getAllId/{produto}', [ProdutoController::class, 'getAllId'])->name('produto.getAllId');
    Route::put('/update/{produto}', [ProdutoController::class, 'update'])->name('produto.update');
    Route::delete('/delete/{produto}', [ProdutoController::class, 'destroy'])->name('produto.destroy');
});



//Rotas de saida produto
Route::middleware('jwt.auth')->prefix('saidaPro')->group(function () {
    Route::get('/', [SaidaProController::class, 'index'])->name('saidaPro.index');
    Route::get('/search', [SaidaProController::class, 'search'])->name('saidaPro.search');
    Route::post('/create', [SaidaProController::class, 'create'])->name('saidaPro.create');
});



//Rotas de categoriaProduto
Route::middleware('jwt.auth')->prefix('categoriaProduto')->group(function () {
    Route::get('/', [CategoriaProdutoController::class, 'index'])->name('categoriaProduto.index');
    Route::get('/search', [CategoriaProdutoController::class, 'search'])->name('categoriaProduto.search');
    Route::get('/getSelect', [CategoriaProdutoController::class, 'getSelect'])->name('categoriaProduto.getSelect');
    Route::post('/create', [CategoriaProdutoController::class, 'create'])->name('categoriaProduto.create');
    Route::get('/{categoriaProduto}', [CategoriaProdutoController::class, 'getById'])->name('categoriaProduto.getById');
    Route::get('/getAllId/{categoriaProduto}', [CategoriaProdutoController::class, 'getAllId'])->name('categoriaProduto.getAllId');
    Route::put('/update/{categoriaProduto}', [CategoriaProdutoController::class, 'update'])->name('categoriaProduto.update');
    Route::delete('/delete/{categoriaProduto}', [CategoriaProdutoController::class, 'destroy'])->name('categoriaProduto.destroy');
});


//Rotas de venda
Route::middleware('jwt.auth')->prefix('venda')->group(function () {
    Route::get('/', [VendaController::class, 'index'])->name('venda.index');
    Route::get('/search', [VendaController::class, 'search'])->name('venda.search');
    Route::get('/searchVendaComanda', [VendaController::class, 'searchVendaComanda'])->name('venda.searchVendaComanda');
    Route::get('/generateReport', [VendaController::class, 'generateReport'])->name('venda.generateReport');
    Route::get('/getSelect', [vendaController::class, 'getSelect'])->name('venda.getSelect');
    Route::post('/create', [VendaController::class, 'create'])->name('venda.create');
    Route::post('/create2', [VendaController::class, 'create2'])->name('venda.create2')->withoutMiddleware(['jwt.auth']);
    Route::get('/{venda}', [VendaController::class, 'getById'])->name('venda.getById');
    Route::get('/getAllId/{venda}', [VendaController::class, 'getAllId'])->name('venda.getAllId');
    Route::put('/update/{venda}', [VendaController::class, 'update'])->name('venda.update');
    Route::delete('/delete/{venda}', [VendaController::class, 'destroy'])->name('venda.destroy');
});

// Rotas de E-commerce (Pedidos da Loja)
Route::prefix('pedidoLoja')->group(function () {
    Route::post('/checkout', [PedidoLojaController::class, 'checkout'])->name('pedidoLoja.checkout');
    Route::get('/status/{id}', [PedidoLojaController::class, 'statusPagamento'])->name('pedidoLoja.statusPagamento');

    // Área do Cliente Final (sem JWT, envia idEmpresa e email)
    Route::post('/cliente', [PedidoLojaController::class, 'getPedidosCliente'])->name('pedidoLoja.cliente');

    // Painel do Salão (com JWT)
    Route::middleware('jwt.auth')->group(function () {
        Route::get('/empresa', [PedidoLojaController::class, 'getPedidosEmpresa'])->name('pedidoLoja.empresa');
        Route::put('/updateStatusEntrega/{id}', [PedidoLojaController::class, 'updateStatusEntrega'])->name('pedidoLoja.updateStatusEntrega');
    });
});

//Rotas de agenda
Route::middleware('jwt.auth')->prefix('agenda')->group(function () {
    Route::get('/', [AgendaController::class, 'index'])->name('agenda.index');
    Route::get('/search', [AgendaController::class, 'search'])->name('agenda.search');
    Route::get('/searchEmp', [AgendaController::class, 'searchEmp'])->name('agenda.searchEmp')->withoutMiddleware(['jwt.auth']);
    Route::get('/searchRetorno', [AgendaController::class, 'searchRetorno'])->name('agenda.searchRetorno')->withoutMiddleware(['jwt.auth']);

    Route::get('/searchById', [AgendaController::class, 'searchById'])->name('agenda.searchById');
    Route::get('/searchAgendaComanda', [AgendaController::class, 'searchAgendaComanda'])->name('agenda.searchAgendaComanda');
    Route::get('/searchCalendario', [AgendaController::class, 'searchCalendario'])->name('agenda.searchCalendario');
    Route::get('/searchCalendarioById', [AgendaController::class, 'searchCalendarioById'])->name('agenda.searchCalendarioById');
    Route::get('/getData', [AgendaController::class, 'getData'])->name('agenda.getData');
    Route::get('/getSelect', [AgendaController::class, 'getSelect'])->name('agenda.getSelect');
    Route::post('/create', [AgendaController::class, 'create'])->name('agenda.create');
    Route::post('/create2', [AgendaController::class, 'create2'])->name('agenda.create2')->withoutMiddleware(['jwt.auth']);
    Route::get('/{agenda}', [AgendaController::class, 'getById'])->name('agenda.getById');
    Route::get('/getAllId/{agenda}', [AgendaController::class, 'getAllId'])->name('agenda.getAllId');
    Route::put('/update/{agenda}', [AgendaController::class, 'update'])->name('agenda.update');
    Route::put('/update2/{agenda}', [AgendaController::class, 'update2'])->name('agenda.update2')->withoutMiddleware(['jwt.auth']);
    Route::delete('/delete/{agenda}', [AgendaController::class, 'destroy'])->name('agenda.destroy');
});

Route::get('/getStatusPagamento', [AgendaController::class, 'getStatusPagamento']);

//Rotas de Forma de pagamento
Route::middleware('jwt.auth')->prefix('formaPagamento')->group(function () {
    Route::get('/', [FormaPagamentoController::class, 'index'])->name('formaPagamento.index');
    Route::get('/search', [FormaPagamentoController::class, 'search'])->name('formaPagamento.search');
    Route::get('/getSelect', [FormaPagamentoController::class, 'getSelect'])->name('formaPagamento.getSelect');
    Route::post('/create', [FormaPagamentoController::class, 'create'])->name('formaPagamento.create');
    Route::get('/{formaPagamento}', [FormaPagamentoController::class, 'getById'])->name('formaPagamento.getById');
    Route::get('/getAllId/{formaPagamento}', [FormaPagamentoController::class, 'getAllId'])->name('formaPagamento.getAllId');
    Route::put('/update/{formaPagamento}', [FormaPagamentoController::class, 'update'])->name('formaPagamento.update');
    Route::delete('/delete/{formaPagamento}', [FormaPagamentoController::class, 'destroy'])->name('formaPagamento.destroy');
});

//Rotas de compra
Route::middleware('jwt.auth')->prefix('compra')->group(function () {
    Route::get('/', [CompraController::class, 'index'])->name('compra.index');
    Route::get('/search', [CompraController::class, 'search'])->name('compra.search');
    Route::get('/generateReport', [CompraController::class, 'generateReport'])->name('compra.generateReport');
    Route::get('/getSelect', [CompraController::class, 'getSelect'])->name('compra.getSelect');
    Route::post('/create', [CompraController::class, 'create'])->name('compra.create');
    Route::get('/{compra}', [CompraController::class, 'getById'])->name('compra.getById');
    Route::get('/getAllId/{compra}', [CompraController::class, 'getAllId'])->name('compra.getAllId');
    Route::put('/update/{compra}', [CompraController::class, 'update'])->name('compra.update');
    Route::delete('/delete/{compra}', [CompraController::class, 'destroy'])->name('compra.destroy');
});


//Rotas de contas a pagar
Route::middleware('jwt.auth')->prefix('contasAPagar')->group(function () {
    Route::get('/', [ContasAPagarController::class, 'index'])->name('contasAPagar.index');
    Route::get('/getAllById', [ContasAPagarController::class, 'getAllById'])->name('contasAPagar.getAllById');
    Route::get('/search', [ContasAPagarController::class, 'search'])->name('contasAPagar.search');
    Route::get('/generateReport', [ContasAPagarController::class, 'generateReport'])->name('contasAPagar.generateReport');
    Route::get('/searchComissao', [ContasAPagarController::class, 'searchComissao'])->name('contasAPagar.searchComissao');
    Route::get('/searchById', [ContasAPagarController::class, 'searchById'])->name('contasAPagar.searchById');
    Route::get('/getSelect', [ContasAPagarController::class, 'getSelect'])->name('contasAPagar.getSelect');
    Route::post('/create', [ContasAPagarController::class, 'create'])->name('contasAPagar.create');
    Route::get('/{contasAPagar}', [ContasAPagarController::class, 'getById'])->name('contasAPagar.getById');
    Route::get('/getAllId/{contasAPagar}', [ContasAPagarController::class, 'getAllId'])->name('contasAPagar.getAllId');
    Route::put('/update/{contasAPagar}', [ContasAPagarController::class, 'update'])->name('contasAPagar.update');
    Route::delete('/delete/{contasAPagar}', [ContasAPagarController::class, 'destroy'])->name('contasAPagar.destroy');
});


//Rotas de contas a receber
Route::middleware('jwt.auth')->prefix('contasAReceber')->group(function () {
    Route::get('/', [ContasAReceberController::class, 'index'])->name('contasAReceber.index');
    Route::get('/search', [ContasAReceberController::class, 'search'])->name('contasAReceber.search');
    Route::get('/generateReport', [ContasAReceberController::class, 'generateReport'])->name('contasAReceber.generateReport');
    Route::get('/getSelect', [ContasAReceberController::class, 'getSelect'])->name('contasAReceber.getSelect');
    Route::post('/create', [ContasAReceberController::class, 'create'])->name('contasAReceber.create');
    Route::get('/{contasAReceber}', [ContasAReceberController::class, 'getById'])->name('contasAReceber.getById');
    Route::get('/getAllId/{contasAReceber}', [ContasAReceberController::class, 'getAllId'])->name('contasAReceber.getAllId');
    Route::put('/update/{contasAReceber}', [ContasAReceberController::class, 'update'])->name('contasAReceber.update');
    Route::delete('/delete/{contasAReceber}', [ContasAReceberController::class, 'destroy'])->name('contasAReceber.destroy');
});


//Rotas da comandas
Route::middleware('jwt.auth')->prefix('comandas')->group(function () {
    Route::get('/', [ComandasController::class, 'index'])->name('comandas.index');
    Route::get('/search', [ComandasController::class, 'search'])->name('comandas.search');
    Route::get('/searchById', [ComandasController::class, 'searchById'])->name('comandas.searchById');
    Route::get('/getSelect', [ComandasController::class, 'getSelect'])->name('comandas.getSelect');
    Route::post('/create', [ComandasController::class, 'create'])->name('comandas.create');
    Route::get('/{comandas}', [ComandasController::class, 'getById'])->name('comandas.getById');
    Route::get('/getAllId/{comandas}', [ComandasController::class, 'getAllId'])->name('comandas.getAllId');
    Route::put('/update/{comandas}', [ComandasController::class, 'update'])->name('comandas.update');
    Route::delete('/delete/{comandas}', [ComandasController::class, 'destroy'])->name('comandas.destroy');
});


//Rotas da bloquearAgenda
Route::middleware('jwt.auth')->prefix('bloquearAgenda')->group(function () {
    Route::get('/', [BloquearAgendaController::class, 'index'])->name('bloquearAgenda.index');
    Route::get('/search', [BloquearAgendaController::class, 'search'])->name('bloquearAgenda.search');
    Route::get('/searchById', [BloquearAgendaController::class, 'searchById'])->name('bloquearAgenda.searchById');
    Route::get('/getSelect', [BloquearAgendaController::class, 'getSelect'])->name('bloquearAgenda.getSelect');
    Route::post('/create', [BloquearAgendaController::class, 'create'])->name('bloquearAgenda.create');
    Route::get('/{bloquearAgenda}', [BloquearAgendaController::class, 'getById'])->name('bloquearAgenda.getById');
    Route::get('/getAllId/{bloquearAgenda}', [BloquearAgendaController::class, 'getAllId'])->name('bloquearAgenda.getAllId');
    Route::put('/update/{bloquearAgenda}', [BloquearAgendaController::class, 'update'])->name('bloquearAgenda.update');
    Route::delete('/delete/{bloquearAgenda}', [BloquearAgendaController::class, 'destroy'])->name('bloquearAgenda.destroy');
});



//Rotas da mercadoPago
Route::middleware('jwt.auth')->prefix('mercadoPago')->group(function () {
    Route::get('/', [MercadoPagoController::class, 'index'])->name('mercadoPago.index');
    Route::get('/search', [MercadoPagoController::class, 'search'])->name('mercadoPago.search')->withoutMiddleware(['jwt.auth']);
    Route::post('/create', [MercadoPagoController::class, 'create'])->name('mercadoPago.create');
    Route::post('/createSubscription', [MercadoPagoController::class, 'createSubscription'])->name('mercadopago.createSubscription')->withoutMiddleware(['jwt.auth']);
    Route::post('/processPayment', [MercadoPagoController::class, 'processPayment'])->name('mercadopago.processPayment')->withoutMiddleware(['jwt.auth']);
    Route::post('/webhookMercadopago', [MercadoPagoController::class, 'webhook'])->name('mercadopago.webhook')->withoutMiddleware(['jwt.auth']);
    Route::post('/pagamentos/gerar', [MercadoPagoController::class, 'gerarPagamento'])->name('pagamentos.gerar')->withoutMiddleware(['jwt.auth']);
    Route::post('/gerarPix', [MercadoPagoController::class, 'gerarPix'])->name('mercadoPago.gerarPix')->withoutMiddleware(['jwt.auth']);
    Route::post('/gerarPixProduto', [MercadoPagoController::class, 'gerarPixProduto'])->name('mercadoPago.gerarPixProduto')->withoutMiddleware(['jwt.auth']);
    Route::post('/processUserData', [MercadoPagoController::class, 'processUserData'])->name('mercadoPago.processUserData');
    Route::get('/{mercadoPago}', [MercadoPagoController::class, 'getById'])->name('mercadoPago.getById');
    Route::get('/getAllId/{mercadoPago}', [MercadoPagoController::class, 'getAllId'])->name('mercadoPago.getAllId');
    Route::put('/update/{mercadoPago}', [MercadoPagoController::class, 'update'])->name('mercadoPago.update');
    Route::delete('/delete/{mercadoPago}', [MercadoPagoController::class, 'destroy'])->name('mercadoPago.destroy');
});


//Rotas da notificaçoes Usuarios
Route::middleware('jwt.auth')->prefix('notificacaoUsuario')->group(function () {
    Route::get('/', [NotificacaoUsuarioController::class, 'index'])->name('notificacaoUsuario.index');
    Route::get('/search', [NotificacaoUsuarioController::class, 'search'])->name('notificacaoUsuario.search');
    Route::post('/create', [NotificacaoUsuarioController::class, 'create'])->name('notificacaoUsuario.create');
    Route::get('/getAllId/{notificacaoUsuario}', [NotificacaoUsuarioController::class, 'getAllId'])->name('notificacaoUsuario.getAllId');
    Route::put('/update/{notificacaoUsuario}', [NotificacaoUsuarioController::class, 'update'])->name('notificacaoUsuario.update');
    Route::delete('/delete/{notificacaoUsuario}', [NotificacaoUsuarioController::class, 'destroy'])->name('notificacaoUsuario.destroy');
});


//Rotas do Assas
Route::prefix('assas')->group(function () {
    Route::post('/subscriptions', [AssasController::class, 'createSubscription'])->name('assas.createSubscription');
    Route::put('/updateSubscriptions/{subscriptionId}', [AssasController::class, 'updateSubscription'])->name('assas.updateSubscription');
    Route::get('/subscriptions/{subscriptionId}/payments', [AssasController::class, 'getPayment'])->name('assas.getPayment');
    Route::post('/customers', [AssasController::class, 'createCustomer'])->name('assas.createCustomer');
    Route::post('/handleAsaasWebhook', [AssasController::class, 'handleAsaasWebhook'])->name('assas.handleAsaasWebhook');
});

Route::get('/cnpj/{cnpj}', [ApiCnpjForController::class, 'fetchFornecedorData']);

//Rotas de Upload
Route::prefix('upload')->group(function () {
    Route::post('/', [UploadController::class, 'upload'])->name('upload.file');
    Route::post('/delete', [UploadController::class, 'delete'])->name('upload.delete');
});

// Rotas de Administração (Retaguarda)
Route::middleware(['jwt.auth', 'admin'])->prefix('admin')->group(function () {
    Route::get('/empresas', [AdminEmpresaController::class, 'index']);
    Route::put('/empresas/{id}/plano', [AdminEmpresaController::class, 'updatePlan']);
});

// Rotas do Whatsapp Integration (Evolution API)
Route::middleware('jwt.auth')->prefix('whatsapp')->group(function () {
    Route::post('/connect', [\App\Http\Controllers\WhatsappIntegrationController::class, 'connect']);
    Route::get('/status', [\App\Http\Controllers\WhatsappIntegrationController::class, 'status']);
    Route::get('/qrcode', [\App\Http\Controllers\WhatsappIntegrationController::class, 'qrcode']);
    Route::delete('/disconnect', [\App\Http\Controllers\WhatsappIntegrationController::class, 'disconnect']);
});

// Webhooks Evolution GO (Sem autenticação JWT)
Route::post('/webhooks/evogo', [\App\Http\Controllers\EvoGoWebhookController::class, 'handle']);

// Rotas de Retenção (Clientes Sumidos)
Route::middleware('jwt.auth')->prefix('retencao')->group(function () {
    Route::get('/sumidos', [\App\Http\Controllers\RetencaoController::class, 'sumidos'])->name('retencao.sumidos');
});
