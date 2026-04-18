<?php
require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

global $pdo;
$pdo = getPDO();

$script = $_SERVER['SCRIPT_NAME'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = substr($uri, strlen($script));
$path = trim($path, '/');
$segments = array_filter(explode('/', $path), fn($segment) => strlen($segment) > 0);
$segments = array_values($segments);

$resource = $segments[0] ?? '';
$action = $segments[1] ?? null;
$id = $segments[1] ?? null;

function respond($data, int $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json');
    echo json_encode($data);
    exit;
}

function errorResponse(string $message, int $status = 400) {
    respond(['error' => $message], $status);
}

function requestBody(): array {
    $body = file_get_contents('php://input');
    if (!$body) {
        return [];
    }
    $decoded = json_decode($body, true);
    return is_array($decoded) ? $decoded : [];
}

switch ($resource) {
    case 'users':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $user = getUserById($pdo, $action);
                if (!$user) {
                    errorResponse('User not found', 404);
                }
                respond($user);
            }
            respond(getAllUsers($pdo));
        }

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action) {
                if (!is_array($body)) {
                    errorResponse('Invalid user data', 400);
                }
                if (!updateUser($pdo, $action, $body)) {
                    errorResponse('User not found or invalid data', 404);
                }
                respond(getUserById($pdo, $action));
            }

            $name = trim($body['name'] ?? '');
            $email = trim($body['email'] ?? '');
            $password = $body['password'] ?? '';
            if (!$name || !$email || !$password) {
                errorResponse('Name, email, and password are required to create a user', 400);
            }
            $user = createUser(
                $pdo,
                $name,
                $email,
                $password,
                $body['role'] ?? 'User',
                $body['officeId'] ?? null,
                $body['teamId'] ?? null,
                $body['agentId'] ?? null,
                $body['status'] ?? 'active',
                $body['kycStatus'] ?? 'Pending',
                $body['kycNotes'] ?? null,
                $body['balances'] ?? [],
                $body['phone'] ?? null,
                $body['country'] ?? null,
                $body['language'] ?? null,
                $body['funnel'] ?? null,
                $body['affiliate'] ?? null,
                $body['registeredDate'] ?? null,
                $body['lastContactedAt'] ?? null,
                $body['loginLink'] ?? ''
            );
            respond($user, 201);
        }

        if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $action) {
            if (!deleteUser($pdo, $action)) {
                errorResponse('User not found', 404);
            }
            respond(['success' => true]);
        }

        errorResponse('Method not allowed', 405);
        break;

    case 'crypto-data':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            errorResponse('Method not allowed', 405);
        }
        respond(getCryptoData($pdo));
        break;

    case 'transaction-data':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $userId = $_GET['userId'] ?? '';
            respond(getTransactionData($pdo, $userId));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action) {
                if (!updateTransaction($pdo, $action, $body)) {
                    errorResponse('Transaction not found or invalid data', 404);
                }
                respond(['success' => true]);
            }
            $userId = trim($body['userId'] ?? '');
            if (!$userId) {
                errorResponse('userId is required', 400);
            }
            $txn = createManualTransaction($pdo, $userId, $body);
            respond($txn, 201);
        }
        if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $action) {
            if (!deleteTransaction($pdo, $action)) {
                errorResponse('Transaction not found', 404);
            }
            respond(['success' => true]);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'card-data':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            errorResponse('Method not allowed', 405);
        }
        respond(getCardData($pdo));
        break;

    case 'cards':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $card = getCardById($pdo, $action);
                if (!$card) {
                    errorResponse('Card not found', 404);
                }
                respond($card);
            }
            respond(getCardData($pdo));
        }

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action) {
                if (!is_array($body)) {
                    errorResponse('Invalid card data', 400);
                }
                if (!updateCard($pdo, $action, $body)) {
                    errorResponse('Card not found or invalid data', 404);
                }
                respond(getCardById($pdo, $action));
            }

            if (!is_array($body)) {
                errorResponse('Invalid card data', 400);
            }
            if (empty($body['userId']) || empty($body['cardNumber']) || empty($body['expiry'])) {
                errorResponse('userId, cardNumber, and expiry are required to create a card', 400);
            }
            respond(createCard($pdo, $body), 201);
        }

        if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $action) {
            if (!deleteCard($pdo, $action)) {
                errorResponse('Card not found', 404);
            }
            respond(['success' => true]);
        }

        errorResponse('Method not allowed', 405);
        break;

    case 'notifications':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            respond(getNotifications($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'read') {
            $body = requestBody();
            $notificationId = trim($body['id'] ?? '');
            if (!$notificationId) {
                errorResponse('Notification id is required', 400);
            }
            if (!markNotificationRead($pdo, $notificationId)) {
                errorResponse('Notification not found', 404);
            }
            respond(['success' => true]);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'user-settings':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $userId = $_GET['userId'] ?? null;
            if (!$userId) {
                errorResponse('Missing userId query parameter', 400);
            }
            respond(getUserSettings($pdo, $userId));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $userId = trim($body['userId'] ?? '');
            if (!$userId) {
                errorResponse('Missing userId', 400);
            }
            $settings = $body['settings'] ?? [];
            if (!is_array($settings)) {
                errorResponse('Settings must be an object', 400);
            }
            respond(updateUserSettings($pdo, $userId, $settings));
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'platform-settings':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            errorResponse('Method not allowed', 405);
        }
        respond(getPlatformSettings($pdo));
        break;

    case 'offices':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $office = fetchOne($pdo, 'SELECT id, name, manager_id AS managerId FROM offices WHERE id = :id', [':id' => $action]);
                if (!$office) {
                    errorResponse('Office not found', 404);
                }
                respond($office);
            }
            respond(getOffices($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $name = trim($body['name'] ?? '');
            $managerId = trim($body['managerId'] ?? '');
            if (!$name || !$managerId) {
                errorResponse('Office name and managerId are required', 400);
            }
            respond(createOffice($pdo, $name, $managerId), 201);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'teams':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $team = fetchOne($pdo, 'SELECT id, office_id AS officeId, leader_id AS leaderId, name, max_size AS maxSize FROM teams WHERE id = :id', [':id' => $action]);
                if (!$team) {
                    errorResponse('Team not found', 404);
                }
                respond($team);
            }
            respond(getTeams($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $officeId = trim($body['officeId'] ?? '');
            $leaderId = trim($body['leaderId'] ?? '');
            $name = trim($body['name'] ?? '');
            $maxSize = intval($body['maxSize'] ?? 8);
            if (!$officeId || !$leaderId || !$name) {
                errorResponse('officeId, leaderId, and name are required', 400);
            }
            respond(createTeam($pdo, $officeId, $leaderId, $name, $maxSize), 201);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'leads':
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            if ($action) {
                $lead = getLeadById($pdo, $action);
                if (!$lead) {
                    errorResponse('Lead not found', 404);
                }
                respond($lead);
            }
            respond(getLeads($pdo));
        }
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            if ($action === 'bulk-import') {
                $leads = $body['leads'] ?? [];
                if (!is_array($leads) || empty($leads)) {
                    errorResponse('leads array is required', 400);
                }
                $created = [];
                foreach ($leads as $leadData) {
                    if (!empty($leadData['email']) || !empty($leadData['phone'])) {
                        $created[] = createLead($pdo, $leadData);
                    }
                }
                respond(['success' => true, 'created' => count($created), 'leads' => $created], 201);
            }
            if ($action === 'bulk-assign') {
                $leadIds = $body['leadIds'] ?? [];
                $agentId = $body['agentId'] ?? '';
                $officeId = $body['officeId'] ?? '';
                $teamId = $body['teamId'] ?? '';
                if (!is_array($leadIds) || empty($leadIds) || !$agentId) {
                    errorResponse('leadIds and agentId are required', 400);
                }
                foreach ($leadIds as $lid) {
                    $updates = ['assignedToAgent' => $agentId];
                    if ($officeId) $updates['assignedToOffice'] = $officeId;
                    if ($teamId) $updates['assignedToTeam'] = $teamId;
                    updateLead($pdo, $lid, $updates);
                }
                respond(['success' => true, 'assigned' => count($leadIds)]);
            }
            if ($action) {
                if (!is_array($body)) {
                    errorResponse('Invalid lead data', 400);
                }
                if (!updateLead($pdo, $action, $body)) {
                    errorResponse('Lead not found or invalid data', 404);
                }
                respond(getLeadById($pdo, $action));
            }
            if (!is_array($body)) {
                errorResponse('Invalid lead data', 400);
            }
            respond(createLead($pdo, $body), 201);
        }
        if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $action) {
            if (!deleteLead($pdo, $action)) {
                errorResponse('Lead not found', 404);
            }
            respond(['success' => true]);
        }
        errorResponse('Method not allowed', 405);
        break;

    case 'auth':
        if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $email = trim($body['email'] ?? '');
            $password = $body['password'] ?? '';
            if (!$email || !$password) {
                errorResponse('Email and password are required', 400);
            }

            $user = getUserByEmail($pdo, $email);
            if ($user && $user['password'] === $password) {
                unset($user['password']);
                respond($user);
            }

            $lead = getLeadByEmail($pdo, $email);
            if (!$lead || ($lead['clientPassword'] ?? '') !== $password) {
                errorResponse('Invalid email or password', 401);
            }

            respond([
                'id' => $lead['id'],
                'name' => $lead['name'] ?: trim(($lead['firstName'] ?? '') . ' ' . ($lead['lastName'] ?? '')),
                'email' => $lead['email'],
                'phone' => $lead['phone'] ?? null,
                'role' => 'User',
                'status' => $lead['accountStatus'] ?? 'active',
                'kycStatus' => $lead['kycStatus'] ?? 'not submitted',
                'balances' => $lead['balances'] ?? [],
                'balanceHistory' => $lead['balanceHistory'] ?? [],
                'registeredDate' => $lead['registeredDate'] ?? null,
                'leadId' => $lead['id'],
            ]);
        }

        if ($action === 'register' && $_SERVER['REQUEST_METHOD'] === 'POST') {
            $body = requestBody();
            $name = trim($body['name'] ?? '');
            $email = trim($body['email'] ?? '');
            $password = $body['password'] ?? '';
            if (!$name || !$email || !$password) {
                errorResponse('Name, email, and password are required', 400);
            }

            $existingUser = getUserByEmail($pdo, $email);
            $existingLead = getLeadByEmail($pdo, $email);
            if ($existingUser || $existingLead) {
                errorResponse('That email is already registered.', 409);
            }

            $lead = createLead($pdo, [
                'name' => $name,
                'email' => $email,
                'clientPassword' => $password,
                'status' => 'active',
                'stage' => 'New',
                'registeredDate' => date('Y-m-d'),
            ]);

            respond([
                'id' => $lead['id'],
                'name' => $lead['name'],
                'email' => $lead['email'],
                'phone' => $lead['phone'] ?? null,
                'role' => 'Lead',
                'status' => $lead['accountStatus'] ?? 'active',
                'kycStatus' => $lead['kycStatus'] ?? 'not submitted',
                'balances' => $lead['balances'] ?? [],
                'balanceHistory' => $lead['balanceHistory'] ?? [],
                'registeredDate' => $lead['registeredDate'] ?? null,
                'leadId' => $lead['id'],
            ], 201);
        }

        errorResponse('Auth endpoint not found', 404);
        break;

    case 'card-request':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        if (!$userId) {
            errorResponse('userId is required', 400);
        }
        $cardDetails = $body['cardDetails'] ?? [];
        if (!is_array($cardDetails)) {
            errorResponse('cardDetails must be an object', 400);
        }
        respond(['cards' => addCardRequest($pdo, $userId, $cardDetails)]);
        break;

    case 'deposit':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        $asset = trim($body['asset'] ?? '');
        $amount = floatval($body['amount'] ?? 0);
        if (!$userId || !$asset || $amount <= 0) {
            errorResponse('userId, asset, and amount are required', 400);
        }
        $fee = trim($body['fee'] ?? '0');
        $transactions = addTransaction($pdo, $userId, $asset, $amount, 'Deposit', $fee, 'Completed');
        respond(['success' => true, 'transactions' => $transactions]);
        break;

    case 'withdraw':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        $asset = trim($body['asset'] ?? '');
        $amount = floatval($body['amount'] ?? 0);
        if (!$userId || !$asset || $amount <= 0) {
            errorResponse('userId, asset, and amount are required', 400);
        }
        $fee = trim($body['fee'] ?? '0');
        $address = trim($body['address'] ?? '');
        $transactions = addTransaction($pdo, $userId, $asset, $amount, 'Withdrawal', $fee, 'Pending', $address);
        respond(['success' => true, 'transactions' => $transactions]);
        break;

    case 'change-password':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            errorResponse('Method not allowed', 405);
        }
        $body = requestBody();
        $userId = trim($body['userId'] ?? '');
        $currentPassword = $body['currentPassword'] ?? '';
        $newPassword = $body['newPassword'] ?? '';
        if (!$userId || !$currentPassword || !$newPassword) {
            errorResponse('userId, currentPassword, and newPassword are required', 400);
        }
        if (!updateUserPassword($pdo, $userId, $currentPassword, $newPassword)) {
            errorResponse('Invalid current password or user not found', 400);
        }
        respond(['success' => true]);
        break;

    case 'market-quote':
        $symbol = $_GET['symbol'] ?? '';
        if (!$symbol || strlen($symbol) > 30) { errorResponse('invalid symbol'); }
        $yahooUrl = 'https://query1.finance.yahoo.com/v8/finance/chart/' . urlencode($symbol) . '?interval=1m&range=1d';
        $raw = false;
        if (function_exists('curl_init')) {
            $ch = curl_init($yahooUrl);
            curl_setopt_array($ch, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 8,
                CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                CURLOPT_HTTPHEADER => ['Accept: application/json', 'Accept-Language: en-US,en;q=0.9'],
                CURLOPT_SSL_VERIFYPEER => false,
                CURLOPT_FOLLOWLOCATION => true,
            ]);
            $raw = curl_exec($ch);
            curl_close($ch);
        }
        if (!$raw) {
            $opts = ['http' => ['method' => 'GET', 'header' => "User-Agent: Mozilla/5.0\r\nAccept: application/json\r\n", 'timeout' => 8, 'ignore_errors' => true]];
            $raw = @file_get_contents($yahooUrl, false, stream_context_create($opts));
        }
        if (!$raw) { errorResponse('Failed to fetch market data', 503); }
        $parsed = json_decode($raw, true);
        $meta = $parsed['chart']['result'][0]['meta'] ?? null;
        if (!$meta) { errorResponse('No market data available', 503); }
        $price = (float)($meta['regularMarketPrice'] ?? 0);
        $prevClose = (float)($meta['chartPreviousClose'] ?? $meta['regularMarketPreviousClose'] ?? $price);
        $change = $prevClose > 0 ? (($price - $prevClose) / $prevClose * 100) : 0;
        respond([
            'price'       => $price,
            'previousClose' => $prevClose,
            'change24h'   => round($change, 4),
            'high24h'     => (float)($meta['regularMarketDayHigh'] ?? $price),
            'low24h'      => (float)($meta['regularMarketDayLow'] ?? $price),
            'volume'      => (int)($meta['regularMarketVolume'] ?? 0),
            'currency'    => $meta['currency'] ?? 'USD',
            'marketState' => $meta['marketState'] ?? 'REGULAR',
        ]);
        break;

    default:
        errorResponse('Endpoint not found', 404);
}
