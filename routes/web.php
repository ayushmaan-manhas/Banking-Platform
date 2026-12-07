<?php

use Illuminate\Support\Facades\Route;

// /.well-known/jwks.json is registered in bootstrap/app.php (no session middleware).

// Everything else is the React single-page app; react-router handles the URL.
Route::view('/{path?}', 'app')
    ->where('path', '^(?!api/|\.well-known/|up$).*$')
    ->name('spa');
