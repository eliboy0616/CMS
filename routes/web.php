<?php


use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\JobOrderController;

// Ends the session when the browser tab is closed (called via sendBeacon)
Route::post('/session-end', function () {
    Auth::logout();
    request()->session()->invalidate();
    request()->session()->regenerateToken();
    return response()->noContent();
})->middleware('web')->name('session.end');

Route::redirect('/', '/login')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    // Profile Settings
    Route::get('settings/profile', [\App\Http\Controllers\Settings\ProfileController::class, 'edit'])
        ->name('profile.edit');
    Route::patch('settings/profile', [\App\Http\Controllers\Settings\ProfileController::class, 'update'])
        ->name('profile.update');
    Route::delete('settings/profile', [\App\Http\Controllers\Settings\ProfileController::class, 'destroy'])
        ->name('profile.destroy');

    Route::get('/joborder', [JobOrderController::class, 'index'])
        ->name('joborder.index');
});

Route::get('/joborder/photo/{bioId}', [JobOrderController::class, 'getPhoto']);

Route::get('/joborder/attachments', [JobOrderController::class, 'getAttachments']);

Route::post(
    '/joborder/{ticket}/comments',
    [JobOrderController::class, 'storeComment']
);

Route::post('/joborder/{ticket}/accept', [JobOrderController::class, 'accept'])
    ->name('joborder.accept');

Route::get(
    '/imiss-personnel',
    [JobOrderController::class, 'getImissPersonnel']
);

Route::post('/joborder/{ticket}/for-review', [JobOrderController::class, 'forReview']);
Route::post(
    '/job-order/{ticketId}/remarks',
    [JobOrderController::class, 'saveRemarks']
)->name('job-order.remarks');
Route::post(
    '/joborder/{ticketId}/finish',
    [JobOrderController::class, 'finishJob']
);
Route::post(
    '/joborder/{ticket}/mark-read',
    [JobOrderController::class, 'markCommentsRead']
);
