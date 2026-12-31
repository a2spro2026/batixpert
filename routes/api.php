<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ChargeApiController;
use App\Http\Controllers\Api\ChantierApiController;
use App\Http\Controllers\Api\ChauffeurApiController;
use App\Http\Controllers\Api\ClientOrderApiController;
use App\Http\Controllers\Api\ClientPaymentApiController;
use App\Http\Controllers\Api\ClientReleveApiController;
use App\Http\Controllers\Api\ClientRelanceApiController;
use App\Http\Controllers\Api\ProspectApiController;
use App\Http\Controllers\Api\PublicProspectController;
use App\Http\Controllers\Api\PublicSiteStatsController;
use App\Http\Controllers\Api\SiteStatsApiController;
use App\Http\Controllers\Api\ClientPortalApiController;
use App\Http\Controllers\Api\PartnerApiController;
use App\Http\Controllers\Api\PartnerGestionApiController;
use App\Http\Controllers\Api\ClientApiController;
use App\Http\Controllers\Api\DashboardAnnualApiController;
use App\Http\Controllers\Api\DashboardApiController;
use App\Http\Controllers\Api\DocumentApiController;
use App\Http\Controllers\Api\EmployeeApiController;
use App\Http\Controllers\Api\ExpenseApiController;
use App\Http\Controllers\Api\GhitaApiController;
use App\Http\Controllers\Api\InvoicePaymentApiController;
use App\Http\Controllers\Api\ProductApiController;
use App\Http\Controllers\Api\PurchaseOrderApiController;
use App\Http\Controllers\Api\ReportApiController;
use App\Http\Controllers\Api\SaleOrderApiController;
use App\Http\Controllers\Api\SupplierInvoiceApiController;
use App\Http\Controllers\Api\ClientInvoiceApiController;
use App\Http\Controllers\Api\SupplierPaymentApiController;
use App\Http\Controllers\Api\SupplierReleveApiController;
use App\Http\Controllers\Api\SupplierReliquatApiController;
use App\Http\Controllers\Api\SupplierAnalysisApiController;
use App\Http\Controllers\Api\ProfitabilityApiController;
use App\Http\Controllers\Api\QuoteApiController;
use App\Http\Controllers\Api\SupplierApiController;
use App\Http\Controllers\Api\StockMouvementApiController;
use App\Http\Controllers\Api\TacheApiController;
use App\Http\Controllers\Api\TaskApiController;
use App\Http\Controllers\Api\TransactionApiController;
use App\Http\Controllers\Api\UserApiController;
use App\Http\Controllers\Api\UserAuthorizationApiController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

// Site vitrine : formulaire « Contactez-nous » (public, limité anti-spam).
Route::post('/public/prospects', [PublicProspectController::class, 'store'])->middleware('throttle:8,10');
Route::post('/public/site-stats', [PublicSiteStatsController::class, 'hit'])->middleware('throttle:60,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);

    Route::middleware('client.portal')->prefix('portal')->group(function () {
        Route::get('/orders', [ClientPortalApiController::class, 'orders']);
        Route::get('/orders/{sales_order}/payments', [ClientPortalApiController::class, 'orderPayments']);
        Route::get('/orders/{sales_order}', [ClientPortalApiController::class, 'showOrder']);
        Route::get('/payments', [ClientPortalApiController::class, 'payments']);
        Route::get('/payments/{client_payment}', [ClientPortalApiController::class, 'showPayment']);
        Route::get('/balance', [ClientPortalApiController::class, 'balance']);
        Route::get('/releve', [ClientPortalApiController::class, 'releve']);

        Route::prefix('gestion')->controller(PartnerGestionApiController::class)->group(function () {
            Route::get('stock', 'stock');

            Route::prefix('{flow}')->whereIn('flow', ['achats', 'ventes'])->group(function () {
                Route::get('balance', 'balance');
                Route::post('operations', 'storeOperation');
                Route::post('operations/{id}/reglements', 'payOperation')->whereNumber('id');
                foreach (['operations' => 'Operation', 'reglements' => 'Reglement'] as $path => $name) {
                    Route::get($path, $path);
                    Route::put("{$path}/{id}", "update{$name}")->whereNumber('id');
                    Route::delete("{$path}/{id}", "destroy{$name}")->whereNumber('id');
                }
            });
        });
    });

    Route::middleware('staff')->group(function () {
    Route::get('/ghita', [GhitaApiController::class, 'intro']);
    Route::post('/ghita', [GhitaApiController::class, 'ask']);

    Route::get('/dashboard', [DashboardApiController::class, 'index']);
    Route::get('/dashboard/chart', [DashboardApiController::class, 'chart']);
    Route::get('/dashboard/tables', [DashboardApiController::class, 'tables']);
    Route::get('/dashboard/annual', [DashboardAnnualApiController::class, 'index']);

    Route::apiResource('chantiers', ChantierApiController::class);
    Route::post('chantiers/{chantier}/archive', [ChantierApiController::class, 'archive']);

    Route::apiResource('clients', ClientApiController::class);
    Route::get('clients/{client}/plafond', [ClientApiController::class, 'plafond']);
    Route::get('client-payments/meta', [ClientPaymentApiController::class, 'meta']);
    Route::get('client-payments/orders', [ClientPaymentApiController::class, 'orders']);
    Route::patch('client-payments/orders/{sales_order}/action', [ClientPaymentApiController::class, 'updateAction']);
    Route::get('client-payments', [ClientPaymentApiController::class, 'index']);
    Route::post('client-payments', [ClientPaymentApiController::class, 'store']);
    Route::get('client-payments/{client_payment}', [ClientPaymentApiController::class, 'show']);
    Route::put('client-payments/{client_payment}', [ClientPaymentApiController::class, 'update']);
    Route::patch('client-payments/{client_payment}/statut', [ClientPaymentApiController::class, 'updateStatut']);
    Route::delete('client-payments/{client_payment}', [ClientPaymentApiController::class, 'destroy']);
    Route::get('client-orders/balance', [ClientOrderApiController::class, 'balance']);
    Route::apiResource('client-orders', ClientOrderApiController::class)->only(['index', 'show']);
    Route::apiResource('quotes', QuoteApiController::class);
    Route::post('quotes/{quote}/send', [QuoteApiController::class, 'send']);
    Route::post('quotes/{quote}/validate', [QuoteApiController::class, 'validateQuote']);
    Route::apiResource('suppliers', SupplierApiController::class);
    Route::apiResource('products', ProductApiController::class);
    Route::get('stock-mouvements', [StockMouvementApiController::class, 'index']);
    Route::get('purchase-orders/balance', [PurchaseOrderApiController::class, 'balance']);
    Route::get('purchase-orders/balance-clients', [PurchaseOrderApiController::class, 'balanceClients']);
    Route::get('supplier-releve/clients', [SupplierReleveApiController::class, 'clients']);
    Route::get('supplier-releve', [SupplierReleveApiController::class, 'index']);
    Route::get('supplier-reliquats', [SupplierReliquatApiController::class, 'index']);
    Route::get('supplier-analysis', [SupplierAnalysisApiController::class, 'index']);
    Route::get('supplier-analysis/surplus', [SupplierAnalysisApiController::class, 'surplus']);
    Route::post('supplier-analysis/surplus/{supplier_payment}', [SupplierAnalysisApiController::class, 'refund']);
    Route::get('profitability', [ProfitabilityApiController::class, 'index']);
    Route::get('client-releve', [ClientReleveApiController::class, 'index']);
    Route::get('site-stats', [SiteStatsApiController::class, 'index']);
    Route::get('prospects', [ProspectApiController::class, 'index']);
    Route::post('prospects/{prospect}/valider', [ProspectApiController::class, 'valider']);
    Route::post('prospects/{prospect}/refuser', [ProspectApiController::class, 'refuser']);
    Route::post('prospects/{prospect}/reactiver', [ProspectApiController::class, 'reactiver']);
    Route::get('client-relances/meta', [ClientRelanceApiController::class, 'meta']);
    Route::get('client-relances/notifications', [ClientRelanceApiController::class, 'notifications']);
    Route::apiResource('client-relances', ClientRelanceApiController::class)
        ->parameters(['client-relances' => 'clientRelance'])
        ->only(['index', 'store', 'update', 'destroy']);
    Route::apiResource('purchase-orders', PurchaseOrderApiController::class);
    Route::post('purchase-orders/{purchase_order}/validate', [PurchaseOrderApiController::class, 'validateOrder']);
    Route::apiResource('sales-orders', SaleOrderApiController::class);
    Route::post('sales-orders/{sales_order}/validate', [SaleOrderApiController::class, 'validateOrder']);

    Route::get('invoice-payments/invoices', [InvoicePaymentApiController::class, 'invoices']);
    Route::apiResource('invoice-payments', InvoicePaymentApiController::class)
        ->parameters(['invoice-payments' => 'invoicePayment'])
        ->only(['index', 'store', 'update', 'destroy']);

    Route::get('supplier-invoices/stock', [SupplierInvoiceApiController::class, 'stock']);
    Route::post('supplier-invoices/stock/adjust', [SupplierInvoiceApiController::class, 'adjustStock']);
    Route::post('supplier-invoices/stock/items', [SupplierInvoiceApiController::class, 'addStockItem']);
    Route::get('supplier-invoices/meta', [SupplierInvoiceApiController::class, 'meta']);
    Route::apiResource('supplier-invoices', SupplierInvoiceApiController::class);

    Route::get('client-invoices/meta', [ClientInvoiceApiController::class, 'meta']);
    Route::get('client-invoices/next-reference', [ClientInvoiceApiController::class, 'nextReference']);
    Route::apiResource('client-invoices', ClientInvoiceApiController::class)->only(['index', 'store', 'show', 'update', 'destroy']);

    Route::get('supplier-payments/meta', [SupplierPaymentApiController::class, 'meta']);
    Route::get('supplier-payments/orders', [SupplierPaymentApiController::class, 'orders']);
    Route::patch('supplier-payments/orders/{purchase_order}/action', [SupplierPaymentApiController::class, 'updateAction']);
    Route::get('supplier-payments', [SupplierPaymentApiController::class, 'index']);
    Route::post('supplier-payments', [SupplierPaymentApiController::class, 'store']);
    Route::get('supplier-payments/{supplier_payment}', [SupplierPaymentApiController::class, 'show']);
    Route::put('supplier-payments/{supplier_payment}', [SupplierPaymentApiController::class, 'update']);
    Route::patch('supplier-payments/{supplier_payment}/statut', [SupplierPaymentApiController::class, 'updateStatut']);
    Route::delete('supplier-payments/{supplier_payment}', [SupplierPaymentApiController::class, 'destroy']);

    Route::apiResource('employees', EmployeeApiController::class);
    Route::apiResource('expenses', ExpenseApiController::class);
    Route::get('charges/meta', [ChargeApiController::class, 'meta']);
    Route::apiResource('charges', ChargeApiController::class);
    Route::apiResource('transactions', TransactionApiController::class)
        ->parameters(['transactions' => 'monetary_transaction']);
    Route::apiResource('documents', DocumentApiController::class)->except(['update']);
    Route::get('documents/{document}/download', [DocumentApiController::class, 'download']);

    Route::get('/tasks', [TaskApiController::class, 'index']);
    Route::get('/tasks/overdue', [TaskApiController::class, 'overdue']);
    Route::post('/tasks', [TaskApiController::class, 'store']);
    Route::put('/tasks/{task}', [TaskApiController::class, 'update']);

    Route::get('taches/meta', [TacheApiController::class, 'meta']);
    Route::get('taches/rappels', [TacheApiController::class, 'rappels']);
    Route::patch('taches/{tache}/statut', [TacheApiController::class, 'updateStatut']);
    Route::post('taches/{tache}/reglements', [TacheApiController::class, 'addReglement']);
    Route::post('taches/{tache}/attachments', [TacheApiController::class, 'uploadAttachments']);
    Route::delete('taches/{tache}/attachments/{attachment}', [TacheApiController::class, 'destroyAttachment']);
    Route::apiResource('taches', TacheApiController::class)
        ->parameters(['taches' => 'tache'])
        ->only(['index', 'store', 'update', 'destroy']);

    Route::get('user-authorizations', [UserAuthorizationApiController::class, 'index']);
    Route::get('user-authorizations/menu', [UserAuthorizationApiController::class, 'menu']);
    Route::put('users/{user}/authorizations', [UserAuthorizationApiController::class, 'update']);
    Route::put('partners/{client}/authorizations', [UserAuthorizationApiController::class, 'updatePartner']);
    Route::patch('users/{user}/suspend', [UserApiController::class, 'suspend']);
    Route::get('partners', [PartnerApiController::class, 'index']);
    Route::post('partners', [PartnerApiController::class, 'store']);
    Route::put('partners/{client}', [PartnerApiController::class, 'update']);
    Route::patch('partners/{client}/suspend', [PartnerApiController::class, 'suspend']);
    Route::delete('partners/{client}', [PartnerApiController::class, 'destroy']);
    Route::apiResource('users', UserApiController::class);
    Route::get('chauffeurs', [ChauffeurApiController::class, 'index']);

    Route::get('/reports/financial', [ReportApiController::class, 'financial']);
    Route::get('/reports/export/{type}', [ReportApiController::class, 'export']);
    });
});
