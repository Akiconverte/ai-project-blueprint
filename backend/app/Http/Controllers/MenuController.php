<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Http\Requests\UpdateMenuRequest;
use App\Models\Menu;
use App\Services\MenuService;
use Exception;
use Illuminate\Http\Request;

class MenuController extends Controller
{


    protected $menuService;

    /**
     * Construtor da classe
     *
     * @param menuService $menuService
     */
    public function __construct(MenuService $menuService)
    {
        $this->menuService = $menuService;
    }


    public function getMenu(Menu $menu)
    {
        $menuItems = $menu->getMenuItems();

        return response()->json($menuItems);
    }


    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function search(Request $request)
    {
        try {
            $response =  $this->menuService->search($request->query() ?? []);
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateMenuRequest  $request
     * @param  \App\Models\Menu  $menu
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateMenuRequest $request, menu $menu)
    {
        try {
            $menus = $request->input('menus');

            foreach ($menus as $menuData) {
                $menu = Menu::findOrFail($menuData['id_menu_usuario']);
                $menu->update(['in_ativo' => $menuData['in_ativo']]);
            }

            return response()->json(['message' => 'Menus updated successfully'], 200);
        } catch (Exception $e) {
            return response()->json(['error' => 'Failed to update menus'], 500);
        }
    }
}
