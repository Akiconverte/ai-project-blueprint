<?php

namespace App\Services;

use App\Interfaces\MenuServiceInterface;
use App\Repositories\MenuRepository;

class MenuService extends BaseService implements MenuServiceInterface
{
    protected $menu;

    public function __construct(MenuRepository $menu)
    {
        parent::__construct($menu);
        $this->menu = $menu;
    }

    public function search(array $attributes)
    {
        return $this->repository->search($attributes);
    }
}
