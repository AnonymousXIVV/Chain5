<?php

function getDatabasePath() {
    return __DIR__ . '/database.sqlite';
}

function getPDO() {
    static $pdo = null;

    if ($pdo !== null) {
        return $pdo;
    }

    $path = getDatabasePath();
    $isNew = !file_exists($path);
    $pdo = new PDO('sqlite:' . $path);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);

    if ($isNew) {
        initDatabase($pdo);
    }

    ensureSchema($pdo);
    ensureFullySeeded($pdo);

    return $pdo;
}

function ensureSchema(PDO $pdo) {
    $tables = array_column(fetchAll($pdo, "SELECT name FROM sqlite_master WHERE type='table'"), 'name');
    if (!in_array('system_flags', $tables, true)) {
        $pdo->exec("CREATE TABLE system_flags (key TEXT PRIMARY KEY, value TEXT)");
    }
    if (!in_array('offices', $tables, true)) {
        $pdo->exec("CREATE TABLE offices (id TEXT PRIMARY KEY, name TEXT NOT NULL, manager_id TEXT)");
    }
    if (!in_array('teams', $tables, true)) {
        $pdo->exec("CREATE TABLE teams (id TEXT PRIMARY KEY, office_id TEXT NOT NULL, leader_id TEXT, name TEXT NOT NULL, max_size INTEGER NOT NULL DEFAULT 8)");
    }
    if (!in_array('leads', $tables, true)) {
        $pdo->exec("CREATE TABLE leads (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, first_name TEXT, last_name TEXT,
            phone TEXT, email TEXT, country TEXT, country_code TEXT, stage TEXT,
            comment TEXT, assigned_to_office TEXT, assigned_to_team TEXT,
            assigned_to_agent TEXT, assigned_by TEXT, funnel TEXT, affiliate TEXT,
            last_comment_date TEXT, registered_date TEXT, comment_history_json TEXT,
            is_online INTEGER, client_password TEXT, chat_messages_json TEXT,
            deposit_record_json TEXT, withdrawal_record_json TEXT, activity_record_json TEXT,
            balances_json TEXT, balance_history_json TEXT, account_status TEXT, kyc_status TEXT, status TEXT
        )");
    }

    $existingLeads = array_column(fetchAll($pdo, 'PRAGMA table_info(leads)'), 'name');
    $leadColumnsToAdd = [
        'balances_json TEXT',
        'balance_history_json TEXT',
        'account_status TEXT NOT NULL DEFAULT \'active\'',
        'kyc_status TEXT NOT NULL DEFAULT \'not submitted\'',
    ];
    foreach ($leadColumnsToAdd as $columnDef) {
        $columnName = explode(' ', $columnDef)[0];
        if (!in_array($columnName, $existingLeads, true)) {
            $pdo->exec("ALTER TABLE leads ADD COLUMN $columnDef");
        }
    }

    $existingUsers = array_column(fetchAll($pdo, 'PRAGMA table_info(users)'), 'name');
    $columnsToAdd = [
        'is_logged_in INTEGER NOT NULL DEFAULT 0',
        'status TEXT NOT NULL DEFAULT \'active\'',
        'kyc_status TEXT NOT NULL DEFAULT \'Pending\'',
        'kyc_notes TEXT',
        'lead_status TEXT',
        'last_login TEXT',
        'balances_json TEXT',
        'agent_id TEXT',
        'phone TEXT',
        'country TEXT',
        'language TEXT',
        'funnel TEXT',
        'affiliate TEXT',
        'registered_date TEXT',
        'last_contacted_at TEXT',
    ];

    foreach ($columnsToAdd as $columnDef) {
        $columnName = explode(' ', $columnDef)[0];
        if (!in_array($columnName, $existingUsers, true)) {
            $pdo->exec("ALTER TABLE users ADD COLUMN $columnDef");
        }
    }

    $existingCards = array_column(fetchAll($pdo, 'PRAGMA table_info(cards)'), 'name');
    if (!in_array('cardholder_name', $existingCards, true)) {
        $pdo->exec('ALTER TABLE cards ADD COLUMN cardholder_name TEXT');
    }
    if (!in_array('limits_json', $existingCards, true)) {
        $pdo->exec('ALTER TABLE cards ADD COLUMN limits_json TEXT');
    }

    $existingTxn = array_column(fetchAll($pdo, 'PRAGMA table_info(transactions)'), 'name');
    if (!in_array('user_id', $existingTxn, true)) {
        $pdo->exec('ALTER TABLE transactions ADD COLUMN user_id TEXT');
    }
    if (!in_array('description', $existingTxn, true)) {
        $pdo->exec('ALTER TABLE transactions ADD COLUMN description TEXT');
    }
}

function ensureFullySeeded(PDO $pdo) {
    $pdo->exec('PRAGMA busy_timeout = 15000');
    $flag = fetchOne($pdo, "SELECT value FROM system_flags WHERE key = 'full_seed_v1'");
    if ($flag) {
        return;
    }
    $pdo->beginTransaction();
    $flag = fetchOne($pdo, "SELECT value FROM system_flags WHERE key = 'full_seed_v1'");
    if ($flag) {
        $pdo->rollBack();
        return;
    }
    $pdo->prepare("INSERT OR REPLACE INTO system_flags (key, value) VALUES ('full_seed_v1', '1')")->execute();
    $pdo->commit();
    seedFullDatabase($pdo);
}

function seedFullDatabase(PDO $pdo) {
    set_time_limit(120);

    $firstNames = [
        'James','Mary','John','Patricia','Robert','Jennifer','Michael','Linda','William','Barbara',
        'David','Susan','Richard','Jessica','Joseph','Sarah','Thomas','Karen','Charles','Lisa',
        'Christopher','Nancy','Daniel','Betty','Matthew','Margaret','Anthony','Sandra','Mark','Ashley',
        'Donald','Dorothy','Steven','Kimberly','Paul','Emily','Andrew','Donna','Joshua','Michelle',
        'Kenneth','Carol','Kevin','Amanda','Brian','Melissa','George','Deborah','Timothy','Stephanie',
        'Ronald','Rebecca','Edward','Sharon','Jason','Laura','Jeffrey','Cynthia','Ryan','Kathleen',
        'Jacob','Amy','Gary','Angela','Nicholas','Shirley','Eric','Anna','Jonathan','Brenda',
        'Stephen','Emma','Larry','Nicole','Justin','Helen','Scott','Samantha','Brandon','Katherine',
        'Frank','Christine','Benjamin','Debra','Raymond','Rachel','Gregory','Carolyn','Samuel','Janet',
        'Patrick','Maria','Alexander','Olivia','Jack','Heather','Dennis','Teresa','Jerry','Gloria',
    ];
    $lastNames = [
        'Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez',
        'Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin',
        'Lee','Perez','Thompson','White','Harris','Sanchez','Clark','Ramirez','Lewis','Robinson',
        'Walker','Young','Allen','King','Wright','Scott','Torres','Nguyen','Hill','Flores',
        'Green','Adams','Nelson','Baker','Hall','Rivera','Campbell','Mitchell','Carter','Roberts',
        'Gomez','Phillips','Evans','Turner','Diaz','Parker','Cruz','Edwards','Collins','Reyes',
        'Stewart','Morris','Morales','Murphy','Cook','Rogers','Gutierrez','Ortiz','Morgan','Cooper',
        'Peterson','Bailey','Reed','Kelly','Howard','Ramos','Kim','Cox','Ward','Richardson',
        'Watson','Brooks','Chavez','Wood','James','Bennett','Gray','Mendoza','Ruiz','Hughes',
        'Price','Alvarez','Castillo','Sanders','Patel','Myers','Long','Ross','Foster','Jimenez',
    ];

    $leadStatuses = ['New','In Line','No Answer','Deposit','Failed Deposit',"Didn't Register",'Not Interested','Low Potential','NA1','NA2','NA3','Never Answer','No Potential','Wrong Person','Wrong Number','Call Back'];
    $countries = [
        ['name' => 'United States',  'code' => 'US', 'phone' => '+1'],
        ['name' => 'United Kingdom', 'code' => 'GB', 'phone' => '+44'],
        ['name' => 'Canada',         'code' => 'CA', 'phone' => '+1'],
        ['name' => 'Australia',      'code' => 'AU', 'phone' => '+61'],
        ['name' => 'Germany',        'code' => 'DE', 'phone' => '+49'],
        ['name' => 'France',         'code' => 'FR', 'phone' => '+33'],
        ['name' => 'Spain',          'code' => 'ES', 'phone' => '+34'],
        ['name' => 'Italy',          'code' => 'IT', 'phone' => '+39'],
        ['name' => 'Netherlands',    'code' => 'NL', 'phone' => '+31'],
        ['name' => 'Sweden',         'code' => 'SE', 'phone' => '+46'],
        ['name' => 'Norway',         'code' => 'NO', 'phone' => '+47'],
        ['name' => 'Switzerland',    'code' => 'CH', 'phone' => '+41'],
        ['name' => 'Poland',         'code' => 'PL', 'phone' => '+48'],
        ['name' => 'Brazil',         'code' => 'BR', 'phone' => '+55'],
        ['name' => 'Mexico',         'code' => 'MX', 'phone' => '+52'],
        ['name' => 'India',          'code' => 'IN', 'phone' => '+91'],
        ['name' => 'Japan',          'code' => 'JP', 'phone' => '+81'],
        ['name' => 'South Korea',    'code' => 'KR', 'phone' => '+82'],
        ['name' => 'South Africa',   'code' => 'ZA', 'phone' => '+27'],
        ['name' => 'New Zealand',    'code' => 'NZ', 'phone' => '+64'],
    ];
    $funnels    = ['Inbound','Outbound','Referral','Cold Call','Social Media','Email Campaign','Webinar','Partnership'];
    $affiliates = ['Affiliate A','Affiliate B','Affiliate C','Affiliate D','Affiliate E','Affiliate F'];
    $officeManagerNames = ['Office Manager 1','Office Manager 2','Office Manager 3','Office Manager 4'];

    $nFirst = count($firstNames);
    $nLast  = count($lastNames);

    $pdo->beginTransaction();

    $pdo->exec('DELETE FROM leads');
    $pdo->exec('DELETE FROM teams');
    $pdo->exec('DELETE FROM offices');
    $pdo->exec("DELETE FROM users WHERE role IN ('Office Manager','Team Leader','Agent')");

    $stmtOffice = $pdo->prepare('INSERT OR REPLACE INTO offices (id, name, manager_id) VALUES (:id, :name, :manager_id)');
    $stmtTeam   = $pdo->prepare('INSERT OR REPLACE INTO teams (id, office_id, leader_id, name, max_size) VALUES (:id, :office_id, :leader_id, :name, :max_size)');
    $stmtUser   = $pdo->prepare('INSERT OR REPLACE INTO users (id, name, email, password, currency, timezone, show_card_balance, online_status, is_logged_in, role, status, kyc_status, office_id, team_id, login_link) VALUES (:id, :name, :email, :password, :currency, :timezone, 1, 1, 0, :role, :status, :kyc_status, :office_id, :team_id, :login_link)');
    $stmtLead   = $pdo->prepare('INSERT OR REPLACE INTO leads (id, name, first_name, last_name, phone, email, country, country_code, stage, comment, assigned_to_office, assigned_to_team, assigned_to_agent, assigned_by, funnel, affiliate, last_comment_date, registered_date, comment_history_json, is_online, client_password, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, status) VALUES (:id, :name, :first_name, :last_name, :phone, :email, :country, :country_code, :stage, :comment, :assigned_to_office, :assigned_to_team, :assigned_to_agent, :assigned_by, :funnel, :affiliate, :last_comment_date, :registered_date, :comment_history_json, 0, \'\', \'[]\', :deposit_record_json, \'null\', :activity_record_json, \'active\')');

    $origin = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost');

    for ($o = 1; $o <= 4; $o++) {
        $officeId  = "office-{$o}";
        $managerId = "office-{$o}-manager";

        $stmtOffice->execute([':id' => $officeId, ':name' => "Office {$o}", ':manager_id' => $managerId]);

        $stmtUser->execute([
            ':id'         => $managerId,
            ':name'       => $officeManagerNames[$o - 1],
            ':email'      => "office{$o}@company.com",
            ':password'   => "office{$o}123",
            ':currency'   => 'USD',
            ':timezone'   => 'UTC',
            ':role'       => 'Office Manager',
            ':status'     => 'active',
            ':kyc_status' => 'Pending',
            ':office_id'  => $officeId,
            ':team_id'    => null,
            ':login_link' => "{$origin}/admin/office-manager/{$managerId}",
        ]);

        for ($t = 0; $t < 5; $t++) {
            $teamLetter = chr(65 + $t);
            $teamId     = "office-{$o}-team-{$teamLetter}";
            $leaderId   = "office-{$o}-leader-{$teamLetter}";

            $stmtTeam->execute([':id' => $teamId, ':office_id' => $officeId, ':leader_id' => $leaderId, ':name' => "Team {$teamLetter}", ':max_size' => 8]);

            $stmtUser->execute([
                ':id'         => $leaderId,
                ':name'       => "Team Leader {$teamLetter} (Office {$o})",
                ':email'      => "team{$officeId}{$teamLetter}@company.com",
                ':password'   => "leader{$o}{$t}pass",
                ':currency'   => 'USD',
                ':timezone'   => 'UTC',
                ':role'       => 'Team Leader',
                ':status'     => 'active',
                ':kyc_status' => 'Pending',
                ':office_id'  => $officeId,
                ':team_id'    => $teamId,
                ':login_link' => "{$origin}/admin/team-leader/{$leaderId}",
            ]);

            for ($a = 1; $a <= 8; $a++) {
                $agentId   = "office-{$o}-team-{$teamLetter}-agent-{$a}";
                $agentName = "Agent {$a} - {$teamLetter}{$o}";

                $stmtUser->execute([
                    ':id'         => $agentId,
                    ':name'       => $agentName,
                    ':email'      => strtolower(str_replace(' ', '', $agentName)) . '@company.com',
                    ':password'   => "agent{$o}{$t}{$a}pass",
                    ':currency'   => 'USD',
                    ':timezone'   => 'UTC',
                    ':role'       => 'Agent',
                    ':status'     => 'active',
                    ':kyc_status' => 'Pending',
                    ':office_id'  => $officeId,
                    ':team_id'    => $teamId,
                    ':login_link' => "{$origin}/admin/agent/{$agentId}",
                ]);

                for ($l = 1; $l <= 20; $l++) {
                    $idx       = ($o - 1) * 5 * 8 * 20 + $t * 8 * 20 + ($a - 1) * 20 + $l;
                    $stage     = $leadStatuses[$idx % 16];
                    $country   = $countries[$idx % 5];
                    $regAt     = date('Y-m-d', time() - (($idx % 60) + 1) * 86400);
                    $lastAt    = date('Y-m-d', strtotime($regAt) + ((($idx * 3) % 15) + 1) * 86400);
                    $deposit   = ($idx % 5 === 0) ? json_encode(['status' => 'Deposit', 'amount' => (int)(($idx * 17) % 2000) + 500, 'date' => $lastAt]) : 'null';
                    $activity  = json_encode(['lastLogin' => $regAt, 'pageViews' => (int)(($idx * 7) % 100) + 10, 'sessions' => (int)(($idx * 3) % 20) + 1]);

                    $firstName = $firstNames[$idx % $nFirst];
                    $lastName  = $lastNames[($idx * 7) % $nLast];
                    $stmtLead->execute([
                        ':id'               => "lead-agent-{$idx}",
                        ':name'             => "{$firstName} {$lastName}",
                        ':first_name'       => $firstName,
                        ':last_name'        => $lastName,
                        ':phone'            => $country['phone'] . ' ' . (600 + ($idx % 400)) . ' ' . str_pad($idx % 10000, 4, '0', STR_PAD_LEFT),
                        ':email'            => strtolower($firstName) . '.' . strtolower($lastName) . $idx . '@example.com',
                        ':country'          => $country['name'],
                        ':country_code'     => $country['code'],
                        ':stage'            => $stage,
                        ':comment'          => "Lead assigned to {$agentName}",
                        ':assigned_to_office' => $officeId,
                        ':assigned_to_team'   => $teamId,
                        ':assigned_to_agent'  => $agentId,
                        ':assigned_by'      => "Super Admin → Office {$o} → Team {$teamLetter} → {$agentName}",
                        ':funnel'           => $funnels[$idx % 4],
                        ':affiliate'        => $affiliates[$idx % 4],
                        ':last_comment_date'=> $lastAt,
                        ':registered_date'  => $regAt,
                        ':comment_history_json' => json_encode([['text' => "Assigned to {$agentName}", 'by' => "Team Leader {$teamLetter}", 'date' => $regAt]]),
                        ':deposit_record_json'  => $deposit,
                        ':activity_record_json' => $activity,
                    ]);
                }
            }

            for ($l = 1; $l <= 25; $l++) {
                $idx     = 10000 + ($o - 1) * 5 * 25 + $t * 25 + $l;
                $stage   = $leadStatuses[$idx % 16];
                $country = $countries[$idx % 5];
                $regAt   = date('Y-m-d', time() - (($idx % 30) + 1) * 86400);

                $fnt = $firstNames[$idx % $nFirst];
                $lnt = $lastNames[($idx * 11) % $nLast];
                $stmtLead->execute([
                    ':id'               => "lead-team-{$idx}",
                    ':name'             => "{$fnt} {$lnt}",
                    ':first_name'       => $fnt,
                    ':last_name'        => $lnt,
                    ':phone'            => $country['phone'] . ' ' . (500 + ($idx % 400)) . ' ' . str_pad($idx % 10000, 4, '0', STR_PAD_LEFT),
                    ':email'            => strtolower($fnt) . '.' . strtolower($lnt) . $idx . '@example.com',
                    ':country'          => $country['name'],
                    ':country_code'     => $country['code'],
                    ':stage'            => $stage,
                    ':comment'          => "Pending agent assignment — Team {$teamLetter}, Office {$o}",
                    ':assigned_to_office' => $officeId,
                    ':assigned_to_team'   => $teamId,
                    ':assigned_to_agent'  => null,
                    ':assigned_by'      => "Super Admin → Office {$o} → Team {$teamLetter}",
                    ':funnel'           => $funnels[$idx % 2],
                    ':affiliate'        => $affiliates[$idx % 2],
                    ':last_comment_date'=> $regAt,
                    ':registered_date'  => $regAt,
                    ':comment_history_json' => '[]',
                    ':deposit_record_json'  => 'null',
                    ':activity_record_json' => json_encode(['lastLogin' => null, 'pageViews' => 0, 'sessions' => 0]),
                ]);
            }
        }

        for ($l = 1; $l <= 100; $l++) {
            $idx     = 20000 + ($o - 1) * 100 + $l;
            $stage   = $leadStatuses[$idx % 16];
            $country = $countries[$idx % 5];
            $regAt   = date('Y-m-d', time() - (($idx % 45) + 1) * 86400);

            $fno = $firstNames[$idx % $nFirst];
            $lno = $lastNames[($idx * 13) % $nLast];
            $stmtLead->execute([
                ':id'               => "lead-office-{$idx}",
                ':name'             => "{$fno} {$lno}",
                ':first_name'       => $fno,
                ':last_name'        => $lno,
                ':phone'            => $country['phone'] . ' ' . (700 + ($idx % 200)) . ' ' . str_pad($idx % 10000, 4, '0', STR_PAD_LEFT),
                ':email'            => strtolower($fno) . '.' . strtolower($lno) . $idx . '@example.com',
                ':country'          => $country['name'],
                ':country_code'     => $country['code'],
                ':stage'            => $stage,
                ':comment'          => "Pending team assignment — Office {$o}",
                ':assigned_to_office' => $officeId,
                ':assigned_to_team'   => null,
                ':assigned_to_agent'  => null,
                ':assigned_by'      => "Super Admin → Office {$o}",
                ':funnel'           => $funnels[$idx % 2],
                ':affiliate'        => $affiliates[($idx % 2) + 2],
                ':last_comment_date'=> $regAt,
                ':registered_date'  => $regAt,
                ':comment_history_json' => '[]',
                ':deposit_record_json'  => 'null',
                ':activity_record_json' => json_encode(['lastLogin' => null, 'pageViews' => 0, 'sessions' => 0]),
            ]);
        }
    }

    for ($l = 1; $l <= 200; $l++) {
        $idx     = 30000 + $l;
        $stage   = 'New';
        $country = $countries[$idx % 5];
        $regAt   = date('Y-m-d', time() - (($idx % 20) + 1) * 86400);

        $fnp = $firstNames[$idx % $nFirst];
        $lnp = $lastNames[($idx * 17) % $nLast];
        $stmtLead->execute([
            ':id'               => "lead-pool-{$idx}",
            ':name'             => "{$fnp} {$lnp}",
            ':first_name'       => $fnp,
            ':last_name'        => $lnp,
            ':phone'            => $country['phone'] . ' ' . (800 + ($idx % 100)) . ' ' . str_pad($idx % 10000, 4, '0', STR_PAD_LEFT),
            ':email'            => strtolower($fnp) . '.' . strtolower($lnp) . $idx . '@example.com',
            ':country'          => $country['name'],
            ':country_code'     => $country['code'],
            ':stage'            => $stage,
            ':comment'          => 'Unassigned — awaiting Super Admin allocation',
            ':assigned_to_office' => null,
            ':assigned_to_team'   => null,
            ':assigned_to_agent'  => null,
            ':assigned_by'      => 'Super Admin Pool',
            ':funnel'           => $funnels[$idx % 2],
            ':affiliate'        => $affiliates[$idx % 2],
            ':last_comment_date'=> $regAt,
            ':registered_date'  => $regAt,
            ':comment_history_json' => '[]',
            ':deposit_record_json'  => 'null',
            ':activity_record_json' => json_encode(['lastLogin' => null, 'pageViews' => 0, 'sessions' => 0]),
        ]);
    }

    $pdo->commit();
}

function initDatabase(PDO $pdo) {
    $pdo->exec("CREATE TABLE users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        currency TEXT NOT NULL,
        timezone TEXT NOT NULL,
        show_card_balance INTEGER NOT NULL DEFAULT 1,
        online_status INTEGER NOT NULL DEFAULT 1,
        is_logged_in INTEGER NOT NULL DEFAULT 0,
        role TEXT NOT NULL DEFAULT 'User',
        status TEXT NOT NULL DEFAULT 'active',
        kyc_status TEXT NOT NULL DEFAULT 'Pending',
        kyc_notes TEXT,
        lead_status TEXT,
        last_login TEXT,
        balances_json TEXT,
        office_id TEXT,
        team_id TEXT,
        agent_id TEXT,
        phone TEXT,
        country TEXT,
        language TEXT,
        funnel TEXT,
        affiliate TEXT,
        registered_date TEXT,
        last_contacted_at TEXT,
        login_link TEXT
    )");

    $pdo->exec("CREATE TABLE user_settings (
        user_id TEXT PRIMARY KEY,
        name TEXT,
        email TEXT,
        currency TEXT,
        timezone TEXT,
        show_card_balance INTEGER,
        online_status INTEGER,
        price_alert_enabled INTEGER,
        price_alert_asset TEXT,
        price_alert_last_price REAL
    )");

    $pdo->exec("CREATE TABLE platform_settings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        card_brand_name TEXT NOT NULL,
        card_types_json TEXT NOT NULL
    )");

    $pdo->exec("CREATE TABLE crypto_assets (
        id TEXT PRIMARY KEY,
        asset TEXT,
        ticker TEXT,
        icon TEXT,
        price REAL,
        change REAL,
        balance REAL,
        addresses_json TEXT
    )");

    $pdo->exec("CREATE TABLE transactions (
        id TEXT PRIMARY KEY,
        asset TEXT,
        icon TEXT,
        type TEXT,
        amount TEXT,
        fee TEXT,
        status TEXT,
        date TEXT
    )");

    $pdo->exec("CREATE TABLE cards (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        type TEXT,
        cardholder_name TEXT,
        card_number TEXT,
        expiry TEXT,
        cvv TEXT,
        balance REAL,
        status TEXT,
        is_frozen INTEGER,
        physical_card_status TEXT,
        limits_json TEXT
    )");

    $pdo->exec("CREATE TABLE notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        message TEXT,
        timestamp TEXT,
        read INTEGER
    )");

    $users = [
        ['id' => 'user-1', 'name' => 'John Doe', 'email' => 'john.doe@example.com', 'password' => 'password123', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'is_logged_in' => 0, 'role' => 'User', 'status' => 'active', 'kyc_status' => 'Pending', 'kyc_notes' => null, 'lead_status' => null, 'last_login' => null, 'balances_json' => json_encode([]), 'office_id' => null, 'team_id' => null, 'agent_id' => null, 'phone' => null, 'country' => null, 'language' => null, 'funnel' => null, 'affiliate' => null, 'registered_date' => null, 'last_contacted_at' => null, 'login_link' => ''],
        ['id' => 'user-2', 'name' => 'Jane Smith', 'email' => 'jane.smith@example.com', 'password' => 'password123', 'currency' => 'USD', 'timezone' => 'America/Los_Angeles', 'show_card_balance' => 1, 'online_status' => 1, 'is_logged_in' => 0, 'role' => 'User', 'status' => 'active', 'kyc_status' => 'Pending', 'kyc_notes' => null, 'lead_status' => null, 'last_login' => null, 'balances_json' => json_encode([]), 'office_id' => null, 'team_id' => null, 'agent_id' => null, 'phone' => null, 'country' => null, 'language' => null, 'funnel' => null, 'affiliate' => null, 'registered_date' => null, 'last_contacted_at' => null, 'login_link' => ''],
        ['id' => 'office-1-manager', 'name' => 'Office Manager Alpha', 'email' => 'office1.manager@example.com', 'password' => 'office123', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'is_logged_in' => 0, 'role' => 'Office Manager', 'status' => 'active', 'kyc_status' => 'Pending', 'kyc_notes' => null, 'lead_status' => null, 'last_login' => null, 'balances_json' => json_encode([]), 'office_id' => 'office-1', 'team_id' => null, 'agent_id' => null, 'phone' => null, 'country' => null, 'language' => null, 'funnel' => null, 'affiliate' => null, 'registered_date' => null, 'last_contacted_at' => null, 'login_link' => ''],
        ['id' => 'team-1-leader', 'name' => 'Team Leader One', 'email' => 'team1.leader@example.com', 'password' => 'leader123', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'is_logged_in' => 0, 'role' => 'Team Leader', 'status' => 'active', 'kyc_status' => 'Pending', 'kyc_notes' => null, 'lead_status' => null, 'last_login' => null, 'balances_json' => json_encode([]), 'office_id' => 'office-1', 'team_id' => 'team-1', 'agent_id' => null, 'phone' => null, 'country' => null, 'language' => null, 'funnel' => null, 'affiliate' => null, 'registered_date' => null, 'last_contacted_at' => null, 'login_link' => ''],
        ['id' => 'agent-1', 'name' => 'Agent One', 'email' => 'agent1@example.com', 'password' => 'agent123', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'is_logged_in' => 0, 'role' => 'Agent', 'status' => 'active', 'kyc_status' => 'Pending', 'kyc_notes' => null, 'lead_status' => null, 'last_login' => null, 'balances_json' => json_encode([]), 'office_id' => 'office-1', 'team_id' => 'team-1', 'agent_id' => null, 'phone' => null, 'country' => null, 'language' => null, 'funnel' => null, 'affiliate' => null, 'registered_date' => null, 'last_contacted_at' => null, 'login_link' => ''],
    ];

    $stmt = $pdo->prepare('INSERT INTO users (id, name, email, password, currency, timezone, show_card_balance, online_status, is_logged_in, role, status, kyc_status, kyc_notes, lead_status, last_login, balances_json, office_id, team_id, agent_id, phone, country, language, funnel, affiliate, registered_date, last_contacted_at, login_link) VALUES (:id, :name, :email, :password, :currency, :timezone, :show_card_balance, :online_status, :is_logged_in, :role, :status, :kyc_status, :kyc_notes, :lead_status, :last_login, :balances_json, :office_id, :team_id, :agent_id, :phone, :country, :language, :funnel, :affiliate, :registered_date, :last_contacted_at, :login_link)');
    foreach ($users as $user) {
        $stmt->execute($user);
    }

    $settings = [
        ['user_id' => 'user-1', 'name' => 'John Doe', 'email' => 'john.doe@example.com', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'price_alert_enabled' => 0, 'price_alert_asset' => null, 'price_alert_last_price' => 0],
        ['user_id' => 'user-2', 'name' => 'Jane Smith', 'email' => 'jane.smith@example.com', 'currency' => 'USD', 'timezone' => 'America/Los_Angeles', 'show_card_balance' => 1, 'online_status' => 1, 'price_alert_enabled' => 0, 'price_alert_asset' => null, 'price_alert_last_price' => 0],
        ['user_id' => 'office-1-manager', 'name' => 'Office Manager Alpha', 'email' => 'office1.manager@example.com', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'price_alert_enabled' => 0, 'price_alert_asset' => null, 'price_alert_last_price' => 0],
        ['user_id' => 'team-1-leader', 'name' => 'Team Leader One', 'email' => 'team1.leader@example.com', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'price_alert_enabled' => 0, 'price_alert_asset' => null, 'price_alert_last_price' => 0],
        ['user_id' => 'agent-1', 'name' => 'Agent One', 'email' => 'agent1@example.com', 'currency' => 'USD', 'timezone' => 'America/New_York', 'show_card_balance' => 1, 'online_status' => 1, 'price_alert_enabled' => 0, 'price_alert_asset' => null, 'price_alert_last_price' => 0],
    ];

    $stmt = $pdo->prepare('INSERT INTO user_settings (user_id, name, email, currency, timezone, show_card_balance, online_status, price_alert_enabled, price_alert_asset, price_alert_last_price) VALUES (:user_id, :name, :email, :currency, :timezone, :show_card_balance, :online_status, :price_alert_enabled, :price_alert_asset, :price_alert_last_price)');
    foreach ($settings as $setting) {
        $stmt->execute($setting);
    }

    $platformSettings = [
        'card_brand_name' => 'Chain-IQ',
        'card_types_json' => json_encode([
            'platinum' => ['name' => 'Platinum', 'monthlyFee' => 20, 'transactionFee' => '1%', 'withdrawalLimit' => 5000, 'features' => ['Feature A', 'Feature B']],
            'gold' => ['name' => 'Gold', 'monthlyFee' => 10, 'transactionFee' => '1.5%', 'withdrawalLimit' => 2000, 'features' => ['Feature C', 'Feature D']],
            'premium' => ['name' => 'Premium', 'monthlyFee' => 5, 'transactionFee' => '2%', 'withdrawalLimit' => 1000, 'features' => ['Feature E', 'Feature F']],
        ]),
    ];

    $stmt = $pdo->prepare('INSERT INTO platform_settings (card_brand_name, card_types_json) VALUES (:card_brand_name, :card_types_json)');
    $stmt->execute($platformSettings);

    $cryptoAssets = [
        ['id' => 'bitcoin', 'asset' => 'Bitcoin', 'ticker' => 'BTC', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png', 'price' => 60000, 'change' => 2.5, 'balance' => 0, 'addresses_json' => json_encode([])],
        ['id' => 'ethereum', 'asset' => 'Ethereum', 'ticker' => 'ETH', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/eth.png', 'price' => 2000, 'change' => -1.2, 'balance' => 0, 'addresses_json' => json_encode([])],
        ['id' => 'tether', 'asset' => 'Tether', 'ticker' => 'USDT', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdt.png', 'price' => 1.00, 'change' => 0.0, 'balance' => 0, 'addresses_json' => json_encode([])],
        ['id' => 'usd-coin', 'asset' => 'USD Coin', 'ticker' => 'USDC', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdc.png', 'price' => 1.00, 'change' => 0.0, 'balance' => 0, 'addresses_json' => json_encode([])],
        ['id' => 'binance-coin', 'asset' => 'Binance Coin', 'ticker' => 'BNB', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/bnb.png', 'price' => 300, 'change' => 1.5, 'balance' => 0, 'addresses_json' => json_encode([])],
    ];

    $stmt = $pdo->prepare('INSERT INTO crypto_assets (id, asset, ticker, icon, price, change, balance, addresses_json) VALUES (:id, :asset, :ticker, :icon, :price, :change, :balance, :addresses_json)');
    foreach ($cryptoAssets as $asset) {
        $stmt->execute($asset);
    }

    $transactions = [
        ['id' => '#TXN891234', 'asset' => 'Bitcoin', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png', 'type' => 'Deposit', 'amount' => '+0.5 BTC', 'fee' => '0.0001 BTC', 'status' => 'Completed', 'date' => '2025-07-25T10:00:00Z'],
        ['id' => '#TXN891233', 'asset' => 'Ethereum', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/eth.png', 'type' => 'Trade', 'amount' => '+0.2 ETH', 'fee' => '0.002 ETH', 'status' => 'Completed', 'date' => '2025-07-24T15:30:00Z'],
        ['id' => '#TXN891232', 'asset' => 'Solana', 'icon' => 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/sol.png', 'type' => 'Withdrawal', 'amount' => '-2 SOL', 'fee' => '0.001 SOL', 'status' => 'Pending', 'date' => '2025-07-23T09:00:00Z'],
    ];

    $stmt = $pdo->prepare('INSERT INTO transactions (id, asset, icon, type, amount, fee, status, date) VALUES (:id, :asset, :icon, :type, :amount, :fee, :status, :date)');
    foreach ($transactions as $tx) {
        $stmt->execute($tx);
    }

    $cards = [
        ['id' => 'card-1', 'user_id' => 'user-1', 'type' => 'platinum', 'cardholder_name' => 'John Doe', 'card_number' => '5123456789012345', 'expiry' => '12/28', 'cvv' => '123', 'balance' => 1500.00, 'status' => 'active', 'is_frozen' => 0, 'physical_card_status' => 'shipped', 'limits_json' => json_encode(['daily' => 5000, 'monthly' => 20000, 'contactless' => 200])],
        ['id' => 'card-2', 'user_id' => 'user-2', 'type' => 'gold', 'cardholder_name' => 'Jane Smith', 'card_number' => '4123456789012345', 'expiry' => '11/27', 'cvv' => '456', 'balance' => 2500.50, 'status' => 'active', 'is_frozen' => 0, 'physical_card_status' => 'requested', 'limits_json' => json_encode(['daily' => 2000, 'monthly' => 10000, 'contactless' => 100])],
        ['id' => 'card-3', 'user_id' => 'user-1', 'type' => 'premium', 'cardholder_name' => 'John Doe', 'card_number' => '3123456789012345', 'expiry' => '10/26', 'cvv' => '789', 'balance' => 5000.75, 'status' => 'active', 'is_frozen' => 0, 'physical_card_status' => 'none', 'limits_json' => json_encode(['daily' => 1000, 'monthly' => 5000, 'contactless' => 50])],
    ];

    $stmt = $pdo->prepare('INSERT INTO cards (id, user_id, type, cardholder_name, card_number, expiry, cvv, balance, status, is_frozen, physical_card_status, limits_json) VALUES (:id, :user_id, :type, :cardholder_name, :card_number, :expiry, :cvv, :balance, :status, :is_frozen, :physical_card_status, :limits_json)');
    foreach ($cards as $card) {
        $stmt->execute($card);
    }

    $pdo->exec("CREATE TABLE offices (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        manager_id TEXT
    )");

    $pdo->exec("CREATE TABLE teams (
        id TEXT PRIMARY KEY,
        office_id TEXT NOT NULL,
        leader_id TEXT,
        name TEXT NOT NULL,
        max_size INTEGER NOT NULL DEFAULT 8
    )");

    $pdo->exec("CREATE TABLE leads (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        first_name TEXT,
        last_name TEXT,
        phone TEXT,
        email TEXT,
        country TEXT,
        country_code TEXT,
        stage TEXT,
        comment TEXT,
        assigned_to_office TEXT,
        assigned_to_team TEXT,
        assigned_to_agent TEXT,
        assigned_by TEXT,
        funnel TEXT,
        affiliate TEXT,
        last_comment_date TEXT,
        registered_date TEXT,
        comment_history_json TEXT,
        is_online INTEGER,
        client_password TEXT,
        chat_messages_json TEXT,
        deposit_record_json TEXT,
        withdrawal_record_json TEXT,
        activity_record_json TEXT,
        status TEXT
    )");

    $stmt = $pdo->prepare('INSERT INTO offices (id, name, manager_id) VALUES (:id, :name, :manager_id)');
    $stmt->execute([':id' => 'office-1', ':name' => 'Office 1', ':manager_id' => 'office-1-manager']);

    $stmt = $pdo->prepare('INSERT INTO teams (id, office_id, leader_id, name, max_size) VALUES (:id, :office_id, :leader_id, :name, :max_size)');
    $stmt->execute([':id' => 'team-1', ':office_id' => 'office-1', ':leader_id' => 'team-1-leader', ':name' => 'Team 1', ':max_size' => 8]);

    $stmt = $pdo->prepare('INSERT INTO leads (id, name, first_name, last_name, phone, email, country, country_code, stage, comment, assigned_to_office, assigned_to_team, assigned_to_agent, assigned_by, funnel, affiliate, last_comment_date, registered_date, comment_history_json, is_online, client_password, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, status) VALUES (:id, :name, :first_name, :last_name, :phone, :email, :country, :country_code, :stage, :comment, :assigned_to_office, :assigned_to_team, :assigned_to_agent, :assigned_by, :funnel, :affiliate, :last_comment_date, :registered_date, :comment_history_json, :is_online, :client_password, :chat_messages_json, :deposit_record_json, :withdrawal_record_json, :activity_record_json, :status)');
    $stmt->execute([
        ':id' => 'lead-1',
        ':name' => 'Amanda Lee',
        ':first_name' => 'Amanda',
        ':last_name' => 'Lee',
        ':phone' => '+1 555-1001',
        ':email' => 'amanda.lee@example.com',
        ':country' => 'United States',
        ':country_code' => 'US',
        ':stage' => 'Deposit',
        ':comment' => 'Verified and ready to onboard.',
        ':assigned_to_office' => 'office-1',
        ':assigned_to_team' => 'team-1',
        ':assigned_to_agent' => 'agent-1',
        ':assigned_by' => 'Team Leader One',
        ':funnel' => 'Inbound',
        ':affiliate' => 'Affiliate A',
        ':last_comment_date' => date('Y-m-d'),
        ':registered_date' => date('Y-m-d', strtotime('-7 days')),
        ':comment_history_json' => json_encode([['text' => 'Initial contact made.', 'by' => 'Agent One', 'date' => date('Y-m-d', strtotime('-7 days'))]]),
        ':is_online' => 1,
        ':client_password' => 'welcome123',
        ':chat_messages_json' => json_encode([]),
        ':deposit_record_json' => json_encode(['status' => 'Deposit', 'amount' => 1250, 'date' => date('Y-m-d', strtotime('-1 day'))]),
        ':withdrawal_record_json' => json_encode(null),
        ':activity_record_json' => json_encode(['lastLogin' => date('Y-m-d', strtotime('-2 days')), 'pageViews' => 12, 'sessions' => 4]),
        ':status' => 'active',
    ]);

    $stmt->execute([
        ':id' => 'lead-2',
        ':name' => 'Brian Cole',
        ':first_name' => 'Brian',
        ':last_name' => 'Cole',
        ':phone' => '+1 555-1002',
        ':email' => 'brian.cole@example.com',
        ':country' => 'Canada',
        ':country_code' => 'CA',
        ':stage' => 'Pending',
        ':comment' => 'Needs address verification.',
        ':assigned_to_office' => 'office-1',
        ':assigned_to_team' => 'team-1',
        ':assigned_to_agent' => 'agent-1',
        ':assigned_by' => 'Team Leader One',
        ':funnel' => 'Referral',
        ':affiliate' => 'Affiliate B',
        ':last_comment_date' => date('Y-m-d', strtotime('-3 days')),
        ':registered_date' => date('Y-m-d', strtotime('-10 days')),
        ':comment_history_json' => json_encode([['text' => 'Requested KYC documents.', 'by' => 'Agent One', 'date' => date('Y-m-d', strtotime('-3 days'))]]),
        ':is_online' => 0,
        ':client_password' => '',
        ':chat_messages_json' => json_encode([]),
        ':deposit_record_json' => json_encode(null),
        ':withdrawal_record_json' => json_encode(null),
        ':activity_record_json' => json_encode(['lastLogin' => date('Y-m-d', strtotime('-5 days')), 'pageViews' => 5, 'sessions' => 2]),
        ':status' => 'pending',
    ]);

    $notifications = [
        ['id' => 'notif-1', 'user_id' => 'user-1', 'message' => 'Welcome to Chain-IQ!', 'timestamp' => date('c'), 'read' => 0],
        ['id' => 'notif-2', 'user_id' => 'user-2', 'message' => 'Your account has been successfully verified.', 'timestamp' => date('c'), 'read' => 0],
    ];

    $stmt = $pdo->prepare('INSERT INTO notifications (id, user_id, message, timestamp, read) VALUES (:id, :user_id, :message, :timestamp, :read)');
    foreach ($notifications as $note) {
        $stmt->execute($note);
    }
}

function fetchAll(PDO $pdo, string $sql, array $params = []) {
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function fetchOne(PDO $pdo, string $sql, array $params = []) {
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetch();
}

function createUser(PDO $pdo, string $name, string $email, string $password, string $role = 'User', string $officeId = null, string $teamId = null, string $agentId = null, string $status = 'active', string $kycStatus = 'Pending', string $kycNotes = null, array $balances = [], string $phone = null, string $country = null, string $language = null, string $funnel = null, string $affiliate = null, string $registeredDate = null, string $lastContactedAt = null, string $loginLink = '') {
    $id = 'user-' . uniqid();
    $stmt = $pdo->prepare('INSERT INTO users (id, name, email, password, currency, timezone, show_card_balance, online_status, is_logged_in, role, status, kyc_status, kyc_notes, lead_status, last_login, balances_json, office_id, team_id, agent_id, phone, country, language, funnel, affiliate, registered_date, last_contacted_at, login_link) VALUES (:id, :name, :email, :password, :currency, :timezone, :show_card_balance, :online_status, :is_logged_in, :role, :status, :kyc_status, :kyc_notes, :lead_status, :last_login, :balances_json, :office_id, :team_id, :agent_id, :phone, :country, :language, :funnel, :affiliate, :registered_date, :last_contacted_at, :login_link)');
    $stmt->execute([
        ':id' => $id,
        ':name' => $name,
        ':email' => $email,
        ':password' => $password,
        ':currency' => 'USD',
        ':timezone' => date_default_timezone_get(),
        ':show_card_balance' => 1,
        ':online_status' => 1,
        ':is_logged_in' => 0,
        ':role' => $role,
        ':status' => $status,
        ':kyc_status' => $kycStatus,
        ':kyc_notes' => $kycNotes,
        ':lead_status' => null,
        ':last_login' => null,
        ':balances_json' => json_encode($balances),
        ':office_id' => $officeId,
        ':team_id' => $teamId,
        ':agent_id' => $agentId,
        ':phone' => $phone,
        ':country' => $country,
        ':language' => $language,
        ':funnel' => $funnel,
        ':affiliate' => $affiliate,
        ':registered_date' => $registeredDate,
        ':last_contacted_at' => $lastContactedAt,
        ':login_link' => $loginLink,
    ]);

    $stmt = $pdo->prepare('INSERT INTO user_settings (user_id, name, email, currency, timezone, show_card_balance, online_status, price_alert_enabled, price_alert_asset, price_alert_last_price) VALUES (:user_id, :name, :email, :currency, :timezone, :show_card_balance, :online_status, :price_alert_enabled, :price_alert_asset, :price_alert_last_price)');
    $stmt->execute([
        ':user_id' => $id,
        ':name' => $name,
        ':email' => $email,
        ':currency' => 'USD',
        ':timezone' => date_default_timezone_get(),
        ':show_card_balance' => 1,
        ':online_status' => 1,
        ':price_alert_enabled' => 0,
        ':price_alert_asset' => null,
        ':price_alert_last_price' => 0,
    ]);

    return getUserById($pdo, $id);
}

function getUserById(PDO $pdo, string $id) {
    $user = fetchOne($pdo, 'SELECT id, name, email, currency, timezone, show_card_balance AS showCardBalance, online_status AS onlineStatus, is_logged_in AS isLoggedIn, role, status, kyc_status AS kycStatus, kyc_notes AS kycNotes, lead_status AS leadStatus, last_login AS lastLogin, balances_json, office_id AS officeId, team_id AS teamId, agent_id AS agentId, phone, country, language, funnel, affiliate, registered_date AS registeredDate, last_contacted_at AS lastContactedAt, login_link AS loginLink FROM users WHERE id = :id', [':id' => $id]);
    if ($user) {
        $user['balances'] = $user['balances_json'] ? json_decode($user['balances_json'], true) : [];
        unset($user['balances_json']);
    }
    return $user;
}

function getUserByEmail(PDO $pdo, string $email) {
    return fetchOne($pdo, 'SELECT id, name, email, password, currency, timezone, show_card_balance AS showCardBalance, online_status AS onlineStatus, is_logged_in AS isLoggedIn, role, office_id AS officeId, team_id AS teamId, agent_id AS agentId, login_link AS loginLink FROM users WHERE LOWER(email) = LOWER(:email)', [':email' => $email]);
}

function getAllUsers(PDO $pdo) {
    $users = fetchAll($pdo, 'SELECT id, name, email, currency, timezone, show_card_balance AS showCardBalance, online_status AS onlineStatus, is_logged_in AS isLoggedIn, role, status, kyc_status AS kycStatus, kyc_notes AS kycNotes, lead_status AS leadStatus, last_login AS lastLogin, balances_json, office_id AS officeId, team_id AS teamId, agent_id AS agentId, phone, country, language, funnel, affiliate, registered_date AS registeredDate, last_contacted_at AS lastContactedAt, login_link AS loginLink FROM users');
    return array_map(function ($user) {
        $user['balances'] = $user['balances_json'] ? json_decode($user['balances_json'], true) : [];
        unset($user['balances_json']);
        return $user;
    }, $users);
}

function getUserSettings(PDO $pdo, string $userId) {
    $settings = fetchOne($pdo, 'SELECT name, email, currency, timezone, show_card_balance AS showCardBalance, online_status AS onlineStatus, price_alert_enabled AS priceAlertEnabled, price_alert_asset AS priceAlertAsset, price_alert_last_price AS priceAlertLastPrice FROM user_settings WHERE user_id = :user_id', [':user_id' => $userId]);
    if (!$settings) {
        return [
            'name' => '',
            'email' => '',
            'currency' => 'USD',
            'timezone' => date_default_timezone_get(),
            'showCardBalance' => true,
            'onlineStatus' => true,
            'priceAlertEnabled' => false,
            'priceAlertAsset' => null,
            'priceAlertLastPrice' => 0,
        ];
    }
    return $settings;
}

function getPlatformSettings(PDO $pdo) {
    $row = fetchOne($pdo, 'SELECT card_brand_name AS cardBrandName, card_types_json FROM platform_settings ORDER BY id DESC LIMIT 1');
    if (!$row) {
        return [
            'cardBrandName' => 'Chain-IQ',
            'cardTypes' => [],
        ];
    }
    return [
        'cardBrandName' => $row['cardBrandName'],
        'cardTypes' => json_decode($row['card_types_json'], true),
    ];
}

function getOffices(PDO $pdo) {
    return fetchAll($pdo, 'SELECT id, name, manager_id AS managerId FROM offices');
}

function getTeams(PDO $pdo) {
    return fetchAll($pdo, 'SELECT id, office_id AS officeId, leader_id AS leaderId, name, max_size AS maxSize FROM teams');
}

function normalizeLeadRow(array $lead) {
    $lead['commentHistory'] = json_decode($lead['comment_history_json'] ?? '[]', true) ?: [];
    $lead['chatMessages'] = json_decode($lead['chat_messages_json'] ?? '[]', true) ?: [];
    $lead['depositRecord'] = json_decode($lead['deposit_record_json'] ?? 'null', true);
    $lead['withdrawalRecord'] = json_decode($lead['withdrawal_record_json'] ?? 'null', true);
    $lead['activityRecord'] = json_decode($lead['activity_record_json'] ?? 'null', true);
    $lead['balances'] = json_decode($lead['balances_json'] ?? '{}', true) ?: [];
    $lead['balanceHistory'] = json_decode($lead['balance_history_json'] ?? '[]', true) ?: [];
    unset($lead['comment_history_json'], $lead['chat_messages_json'], $lead['deposit_record_json'], $lead['withdrawal_record_json'], $lead['activity_record_json'], $lead['balances_json'], $lead['balance_history_json']);
    return $lead;
}

function getLeadById(PDO $pdo, string $id) {
    $lead = fetchOne($pdo, 'SELECT id, name, first_name AS firstName, last_name AS lastName, phone, email, country, country_code AS countryCode, stage, comment, assigned_to_office AS assignedToOffice, assigned_to_team AS assignedToTeam, assigned_to_agent AS assignedToAgent, assigned_by AS assignedBy, funnel, affiliate, last_comment_date AS lastCommentDate, registered_date AS registeredDate, comment_history_json, is_online AS isOnline, client_password AS clientPassword, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, balances_json, balance_history_json, account_status AS accountStatus, kyc_status AS kycStatus, status FROM leads WHERE id = :id', [':id' => $id]);
    return $lead ? normalizeLeadRow($lead) : null;
}

function getLeadByEmail(PDO $pdo, string $email) {
    $lead = fetchOne($pdo, 'SELECT id, name, first_name AS firstName, last_name AS lastName, phone, email, country, country_code AS countryCode, stage, comment, assigned_to_office AS assignedToOffice, assigned_to_team AS assignedToTeam, assigned_to_agent AS assignedToAgent, assigned_by AS assignedBy, funnel, affiliate, last_comment_date AS lastCommentDate, registered_date AS registeredDate, comment_history_json, is_online AS isOnline, client_password AS clientPassword, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, balances_json, balance_history_json, account_status AS accountStatus, kyc_status AS kycStatus, status FROM leads WHERE lower(email) = lower(:email)', [':email' => $email]);
    return $lead ? normalizeLeadRow($lead) : null;
}

function getLeads(PDO $pdo) {
    $leads = fetchAll($pdo, 'SELECT id, name, first_name AS firstName, last_name AS lastName, phone, email, country, country_code AS countryCode, stage, comment, assigned_to_office AS assignedToOffice, assigned_to_team AS assignedToTeam, assigned_to_agent AS assignedToAgent, assigned_by AS assignedBy, funnel, affiliate, last_comment_date AS lastCommentDate, registered_date AS registeredDate, comment_history_json, is_online AS isOnline, client_password AS clientPassword, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, balances_json, balance_history_json, account_status AS accountStatus, kyc_status AS kycStatus, status FROM leads');
    return array_map(function ($lead) {
        return normalizeLeadRow($lead);
    }, $leads);
}

function createOffice(PDO $pdo, string $name, string $managerId) {
    $id = 'office-' . uniqid();
    $stmt = $pdo->prepare('INSERT INTO offices (id, name, manager_id) VALUES (:id, :name, :manager_id)');
    $stmt->execute([':id' => $id, ':name' => $name, ':manager_id' => $managerId]);
    return fetchOne($pdo, 'SELECT id, name, manager_id AS managerId FROM offices WHERE id = :id', [':id' => $id]);
}

function createTeam(PDO $pdo, string $officeId, string $leaderId, string $name, int $maxSize = 8) {
    $id = 'team-' . uniqid();
    $stmt = $pdo->prepare('INSERT INTO teams (id, office_id, leader_id, name, max_size) VALUES (:id, :office_id, :leader_id, :name, :max_size)');
    $stmt->execute([':id' => $id, ':office_id' => $officeId, ':leader_id' => $leaderId, ':name' => $name, ':max_size' => $maxSize]);
    return fetchOne($pdo, 'SELECT id, office_id AS officeId, leader_id AS leaderId, name, max_size AS maxSize FROM teams WHERE id = :id', [':id' => $id]);
}

function createLead(PDO $pdo, array $leadData) {
    $id = 'lead-' . uniqid();
    $stmt = $pdo->prepare('INSERT INTO leads (id, name, first_name, last_name, phone, email, country, country_code, stage, comment, assigned_to_office, assigned_to_team, assigned_to_agent, assigned_by, funnel, affiliate, last_comment_date, registered_date, comment_history_json, is_online, client_password, chat_messages_json, deposit_record_json, withdrawal_record_json, activity_record_json, status) VALUES (:id, :name, :first_name, :last_name, :phone, :email, :country, :country_code, :stage, :comment, :assigned_to_office, :assigned_to_team, :assigned_to_agent, :assigned_by, :funnel, :affiliate, :last_comment_date, :registered_date, :comment_history_json, :is_online, :client_password, :chat_messages_json, :deposit_record_json, :withdrawal_record_json, :activity_record_json, :status)');
    $stmt->execute([
        ':id' => $id,
        ':name' => $leadData['name'] ?? '',
        ':first_name' => $leadData['firstName'] ?? null,
        ':last_name' => $leadData['lastName'] ?? null,
        ':phone' => $leadData['phone'] ?? null,
        ':email' => $leadData['email'] ?? null,
        ':country' => $leadData['country'] ?? null,
        ':country_code' => $leadData['countryCode'] ?? null,
        ':stage' => $leadData['stage'] ?? null,
        ':comment' => $leadData['comment'] ?? null,
        ':assigned_to_office' => $leadData['assignedToOffice'] ?? null,
        ':assigned_to_team' => $leadData['assignedToTeam'] ?? null,
        ':assigned_to_agent' => $leadData['assignedToAgent'] ?? null,
        ':assigned_by' => $leadData['assignedBy'] ?? null,
        ':funnel' => $leadData['funnel'] ?? null,
        ':affiliate' => $leadData['affiliate'] ?? null,
        ':last_comment_date' => $leadData['lastCommentDate'] ?? null,
        ':registered_date' => $leadData['registeredDate'] ?? null,
        ':comment_history_json' => json_encode($leadData['commentHistory'] ?? []),
        ':is_online' => isset($leadData['isOnline']) ? (int)$leadData['isOnline'] : 0,
        ':client_password' => $leadData['clientPassword'] ?? $leadData['password'] ?? null,
        ':chat_messages_json' => json_encode($leadData['chatMessages'] ?? []),
        ':deposit_record_json' => json_encode($leadData['depositRecord'] ?? null),
        ':withdrawal_record_json' => json_encode($leadData['withdrawalRecord'] ?? null),
        ':activity_record_json' => json_encode($leadData['activityRecord'] ?? null),
        ':status' => $leadData['status'] ?? 'pending',
    ]);
    return getLeadById($pdo, $id);
}

function updateLead(PDO $pdo, string $id, array $updates) {
    $fields = [];
    $params = [':id' => $id];

    $map = [
        'name' => 'name',
        'firstName' => 'first_name',
        'lastName' => 'last_name',
        'phone' => 'phone',
        'email' => 'email',
        'country' => 'country',
        'countryCode' => 'country_code',
        'stage' => 'stage',
        'comment' => 'comment',
        'assignedToOffice' => 'assigned_to_office',
        'assignedToTeam' => 'assigned_to_team',
        'assignedToAgent' => 'assigned_to_agent',
        'assignedBy' => 'assigned_by',
        'funnel' => 'funnel',
        'affiliate' => 'affiliate',
        'lastCommentDate' => 'last_comment_date',
        'registeredDate' => 'registered_date',
        'isOnline' => 'is_online',
        'clientPassword' => 'client_password',
        'accountStatus' => 'account_status',
        'kycStatus' => 'kyc_status',
        'status' => 'status',
    ];

    foreach ($map as $key => $column) {
        if (array_key_exists($key, $updates)) {
            $fields[] = "$column = :$column";
            $params[":$column"] = $updates[$key];
        }
    }

    if (array_key_exists('commentHistory', $updates)) {
        $fields[] = 'comment_history_json = :comment_history_json';
        $params[':comment_history_json'] = json_encode($updates['commentHistory']);
    }
    if (array_key_exists('chatMessages', $updates)) {
        $fields[] = 'chat_messages_json = :chat_messages_json';
        $params[':chat_messages_json'] = json_encode($updates['chatMessages']);
    }
    if (array_key_exists('depositRecord', $updates)) {
        $fields[] = 'deposit_record_json = :deposit_record_json';
        $params[':deposit_record_json'] = json_encode($updates['depositRecord']);
    }
    if (array_key_exists('withdrawalRecord', $updates)) {
        $fields[] = 'withdrawal_record_json = :withdrawal_record_json';
        $params[':withdrawal_record_json'] = json_encode($updates['withdrawalRecord']);
    }
    if (array_key_exists('activityRecord', $updates)) {
        $fields[] = 'activity_record_json = :activity_record_json';
        $params[':activity_record_json'] = json_encode($updates['activityRecord']);
    }
    if (array_key_exists('balances', $updates)) {
        $fields[] = 'balances_json = :balances_json';
        $params[':balances_json'] = json_encode($updates['balances']);
    }
    if (array_key_exists('balanceHistory', $updates)) {
        $fields[] = 'balance_history_json = :balance_history_json';
        $params[':balance_history_json'] = json_encode($updates['balanceHistory']);
    }

    if (empty($fields)) {
        return false;
    }

    $sql = 'UPDATE leads SET ' . implode(', ', $fields) . ' WHERE id = :id';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->rowCount() > 0;
}

function deleteLead(PDO $pdo, string $id) {
    $stmt = $pdo->prepare('DELETE FROM leads WHERE id = :id');
    $stmt->execute([':id' => $id]);
    return $stmt->rowCount() > 0;
}

function deleteUser(PDO $pdo, string $id) {
    $stmt = $pdo->prepare('DELETE FROM users WHERE id = :id');
    $stmt->execute([':id' => $id]);
    return $stmt->rowCount() > 0;
}

function updateUser(PDO $pdo, string $id, array $updates) {
    $fields = [];
    $params = [':id' => $id];

    $map = [
        'name' => 'name',
        'email' => 'email',
        'currency' => 'currency',
        'timezone' => 'timezone',
        'showCardBalance' => 'show_card_balance',
        'onlineStatus' => 'online_status',
        'isLoggedIn' => 'is_logged_in',
        'status' => 'status',
        'kycStatus' => 'kyc_status',
        'kycNotes' => 'kyc_notes',
        'leadStatus' => 'lead_status',
        'lastLogin' => 'last_login',
        'officeId' => 'office_id',
        'teamId' => 'team_id',
        'agentId' => 'agent_id',
        'phone' => 'phone',
        'country' => 'country',
        'language' => 'language',
        'funnel' => 'funnel',
        'affiliate' => 'affiliate',
        'registeredDate' => 'registered_date',
        'lastContactedAt' => 'last_contacted_at',
        'loginLink' => 'login_link',
    ];

    foreach ($map as $key => $column) {
        if (array_key_exists($key, $updates)) {
            $fields[] = "$column = :$column";
            $params[":$column"] = $updates[$key];
        }
    }

    if (array_key_exists('balances', $updates)) {
        $fields[] = 'balances_json = :balances_json';
        $params[':balances_json'] = json_encode($updates['balances']);
    }
    if (array_key_exists('password', $updates)) {
        $fields[] = 'password = :password';
        $params[':password'] = $updates['password'];
    }

    if (empty($fields)) {
        return false;
    }

    $sql = 'UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = :id';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->rowCount() > 0;
}

function getCardById(PDO $pdo, string $id) {
    return fetchOne($pdo, 'SELECT id, user_id AS userId, type, cardholder_name AS cardholderName, card_number AS cardNumber, expiry, cvv, balance, status, is_frozen AS isFrozen, physical_card_status AS physicalCardStatus, limits_json FROM cards WHERE id = :id', [':id' => $id]);
}

function createCard(PDO $pdo, array $cardData) {
    $id = 'card-' . uniqid();
    $stmt = $pdo->prepare('INSERT INTO cards (id, user_id, type, cardholder_name, card_number, expiry, cvv, balance, status, is_frozen, physical_card_status, limits_json) VALUES (:id, :user_id, :type, :cardholder_name, :card_number, :expiry, :cvv, :balance, :status, :is_frozen, :physical_card_status, :limits_json)');
    $stmt->execute([
        ':id' => $id,
        ':user_id' => $cardData['userId'] ?? null,
        ':type' => $cardData['type'] ?? 'premium',
        ':cardholder_name' => $cardData['cardholderName'] ?? '',
        ':card_number' => $cardData['cardNumber'] ?? '',
        ':expiry' => $cardData['expiry'] ?? '',
        ':cvv' => $cardData['cvv'] ?? '',
        ':balance' => isset($cardData['balance']) ? $cardData['balance'] : 0,
        ':status' => $cardData['status'] ?? 'active',
        ':is_frozen' => isset($cardData['isFrozen']) ? (int)$cardData['isFrozen'] : 0,
        ':physical_card_status' => $cardData['physicalCardStatus'] ?? 'virtual',
        ':limits_json' => json_encode($cardData['limits'] ?? []),
    ]);

    return getCardById($pdo, $id);
}

function updateCard(PDO $pdo, string $id, array $updates) {
    $fields = [];
    $params = [':id' => $id];
    $map = [
        'userId' => 'user_id',
        'type' => 'type',
        'cardholderName' => 'cardholder_name',
        'cardNumber' => 'card_number',
        'expiry' => 'expiry',
        'cvv' => 'cvv',
        'balance' => 'balance',
        'status' => 'status',
        'isFrozen' => 'is_frozen',
        'physicalCardStatus' => 'physical_card_status',
    ];

    foreach ($map as $key => $column) {
        if (array_key_exists($key, $updates)) {
            $fields[] = "$column = :$column";
            $params[":$column"] = $updates[$key];
        }
    }

    if (array_key_exists('limits', $updates)) {
        $fields[] = 'limits_json = :limits_json';
        $params[':limits_json'] = json_encode($updates['limits']);
    }

    if (empty($fields)) {
        return false;
    }

    $sql = 'UPDATE cards SET ' . implode(', ', $fields) . ' WHERE id = :id';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    return $stmt->rowCount() > 0;
}

function deleteCard(PDO $pdo, string $id) {
    $stmt = $pdo->prepare('DELETE FROM cards WHERE id = :id');
    $stmt->execute([':id' => $id]);
    return $stmt->rowCount() > 0;
}

function getCryptoData(PDO $pdo) {
    return fetchAll($pdo, 'SELECT id, asset, ticker, icon, price, change, balance, addresses_json FROM crypto_assets');
}

function getTransactionData(PDO $pdo, string $userId = '') {
    if ($userId) {
        return fetchAll($pdo, 'SELECT id, user_id AS userId, asset, icon, type, amount, fee, status, date, description FROM transactions WHERE user_id = :user_id ORDER BY date DESC', [':user_id' => $userId]);
    }
    return fetchAll($pdo, 'SELECT id, user_id AS userId, asset, icon, type, amount, fee, status, date, description FROM transactions ORDER BY date DESC');
}

function createManualTransaction(PDO $pdo, string $userId, array $data) {
    $id = 'txn-' . uniqid();
    $stmt = $pdo->prepare('INSERT INTO transactions (id, user_id, asset, icon, type, amount, fee, status, date, description) VALUES (:id, :user_id, :asset, :icon, :type, :amount, :fee, :status, :date, :description)');
    $stmt->execute([
        ':id' => $id,
        ':user_id' => $userId,
        ':asset' => $data['asset'] ?? 'USD',
        ':icon' => $data['icon'] ?? '',
        ':type' => $data['type'] ?? 'Deposit',
        ':amount' => $data['amount'] ?? '0',
        ':fee' => $data['fee'] ?? '0',
        ':status' => $data['status'] ?? 'Completed',
        ':date' => $data['date'] ?? date('c'),
        ':description' => $data['description'] ?? '',
    ]);
    return fetchOne($pdo, 'SELECT id, user_id AS userId, asset, icon, type, amount, fee, status, date, description FROM transactions WHERE id = :id', [':id' => $id]);
}

function updateTransaction(PDO $pdo, string $id, array $updates) {
    $fields = [];
    $params = [':id' => $id];
    $map = ['asset' => 'asset', 'type' => 'type', 'amount' => 'amount', 'fee' => 'fee', 'status' => 'status', 'description' => 'description'];
    foreach ($map as $key => $col) {
        if (array_key_exists($key, $updates)) {
            $fields[] = "$col = :$col";
            $params[":$col"] = $updates[$key];
        }
    }
    if (empty($fields)) return false;
    $stmt = $pdo->prepare('UPDATE transactions SET ' . implode(', ', $fields) . ' WHERE id = :id');
    $stmt->execute($params);
    return $stmt->rowCount() > 0;
}

function deleteTransaction(PDO $pdo, string $id) {
    $stmt = $pdo->prepare('DELETE FROM transactions WHERE id = :id');
    $stmt->execute([':id' => $id]);
    return $stmt->rowCount() > 0;
}

function getCardData(PDO $pdo) {
    $cards = fetchAll($pdo, 'SELECT id, user_id AS userId, type, cardholder_name AS cardholderName, card_number AS cardNumber, expiry, cvv, balance, status, is_frozen AS isFrozen, physical_card_status AS physicalCardStatus, limits_json FROM cards');
    return array_map(function ($card) {
        $card['limits'] = json_decode($card['limits_json'], true);
        unset($card['limits_json']);
        return $card;
    }, $cards);
}

function getNotifications(PDO $pdo) {
    return fetchAll($pdo, 'SELECT id, user_id AS userId, message, timestamp, read FROM notifications');
}

function addNotification(PDO $pdo, string $userId, string $message) {
    $stmt = $pdo->prepare('INSERT INTO notifications (id, user_id, message, timestamp, read) VALUES (:id, :user_id, :message, :timestamp, :read)');
    $stmt->execute([
        ':id' => 'notif-' . uniqid(),
        ':user_id' => $userId,
        ':message' => $message,
        ':timestamp' => date('c'),
        ':read' => 0,
    ]);
}

function getCryptoAssetById(PDO $pdo, string $id) {
    return fetchOne($pdo, 'SELECT id, asset, ticker, icon, price, change, balance, addresses_json FROM crypto_assets WHERE id = :id', [':id' => $id]);
}

function addTransaction(PDO $pdo, string $userId, string $asset, float $amount, string $type, string $fee, string $status = 'Pending', string $destination = '') {
    $assetRow = getCryptoAssetById($pdo, $asset);
    $icon = $assetRow['icon'] ?? 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png';
    $formattedAmount = ($type === 'Withdrawal' ? '-' : '+') . $amount . ' ' . strtoupper($asset);
    $stmt = $pdo->prepare('INSERT INTO transactions (id, user_id, asset, icon, type, amount, fee, status, date, description) VALUES (:id, :user_id, :asset, :icon, :type, :amount, :fee, :status, :date, :description)');
    $stmt->execute([
        ':id' => 'txn-' . uniqid(),
        ':user_id' => $userId,
        ':asset' => $asset,
        ':icon' => $icon,
        ':type' => $type,
        ':amount' => $formattedAmount,
        ':fee' => $fee,
        ':status' => $status,
        ':date' => date('c'),
        ':description' => $destination ? "To: $destination" : '',
    ]);
    return getTransactionData($pdo, $userId);
}

function addCardRequest(PDO $pdo, string $userId, array $details) {
    $cardId = 'card-' . uniqid();
    $cardNumber = sprintf('%04d%04d%04d%04d', rand(1000, 9999), rand(1000, 9999), rand(1000, 9999), rand(1000, 9999));
    $expiry = sprintf('%02d/%02d', rand(1, 12), rand((int)date('y') + 1, (int)date('y') + 5));
    $cvv = sprintf('%03d', rand(100, 999));
    $type = $details['tier'] ?? 'premium';
    $status = 'pending';
    $physical = $details['cardType'] === 'physical';
    $physicalStatus = $physical ? 'requested' : 'virtual';
    $limits = [
        'daily' => $type === 'platinum' ? 5000 : ($type === 'gold' ? 2000 : 1000),
        'monthly' => $type === 'platinum' ? 20000 : ($type === 'gold' ? 10000 : 5000),
        'contactless' => $type === 'platinum' ? 200 : ($type === 'gold' ? 100 : 50),
    ];

    $stmt = $pdo->prepare('INSERT INTO cards (id, user_id, type, cardholder_name, card_number, expiry, cvv, balance, status, is_frozen, physical_card_status, limits_json) VALUES (:id, :user_id, :type, :cardholder_name, :card_number, :expiry, :cvv, :balance, :status, :is_frozen, :physical_card_status, :limits_json)');
    $stmt->execute([
        ':id' => $cardId,
        ':user_id' => $userId,
        ':type' => $type,
        ':cardholder_name' => $details['fullName'] ?? '',
        ':card_number' => $cardNumber,
        ':expiry' => $expiry,
        ':cvv' => $cvv,
        ':balance' => 0,
        ':status' => $status,
        ':is_frozen' => 0,
        ':physical_card_status' => $physicalStatus,
        ':limits_json' => json_encode($limits),
    ]);

    addNotification($pdo, $userId, 'Your card request has been submitted and is being processed.');
    return getCardData($pdo);
}

function updateUserPassword(PDO $pdo, string $userId, string $currentPassword, string $newPassword) {
    if (strpos($userId, 'lead-') === 0) {
        $lead = fetchOne($pdo, 'SELECT client_password FROM leads WHERE id = :id', [':id' => $userId]);
        if (!$lead || ($lead['client_password'] ?? '') !== $currentPassword) {
            return false;
        }
        $stmt = $pdo->prepare('UPDATE leads SET client_password = :password WHERE id = :id');
        $stmt->execute([':password' => $newPassword, ':id' => $userId]);
        return true;
    }

    $user = fetchOne($pdo, 'SELECT password FROM users WHERE id = :id', [':id' => $userId]);
    if (!$user || $user['password'] !== $currentPassword) {
        return false;
    }
    $stmt = $pdo->prepare('UPDATE users SET password = :password WHERE id = :id');
    $stmt->execute([':password' => $newPassword, ':id' => $userId]);
    return true;
}

function updateUserSettings(PDO $pdo, string $userId, array $settings) {
    $existing = fetchOne($pdo, 'SELECT user_id FROM user_settings WHERE user_id = :user_id', [':user_id' => $userId]);
    $params = [
        ':user_id' => $userId,
        ':name' => $settings['name'] ?? null,
        ':email' => $settings['email'] ?? null,
        ':currency' => $settings['currency'] ?? null,
        ':timezone' => $settings['timezone'] ?? null,
        ':show_card_balance' => isset($settings['showCardBalance']) ? (int)$settings['showCardBalance'] : null,
        ':online_status' => isset($settings['onlineStatus']) ? (int)$settings['onlineStatus'] : null,
        ':price_alert_enabled' => isset($settings['priceAlertEnabled']) ? (int)$settings['priceAlertEnabled'] : null,
        ':price_alert_asset' => $settings['priceAlertAsset'] ?? null,
        ':price_alert_last_price' => $settings['priceAlertLastPrice'] ?? null,
    ];

    if ($existing) {
        $stmt = $pdo->prepare('UPDATE user_settings SET name = COALESCE(:name, name), email = COALESCE(:email, email), currency = COALESCE(:currency, currency), timezone = COALESCE(:timezone, timezone), show_card_balance = COALESCE(:show_card_balance, show_card_balance), online_status = COALESCE(:online_status, online_status), price_alert_enabled = COALESCE(:price_alert_enabled, price_alert_enabled), price_alert_asset = COALESCE(:price_alert_asset, price_alert_asset), price_alert_last_price = COALESCE(:price_alert_last_price, price_alert_last_price) WHERE user_id = :user_id');
        $stmt->execute($params);
    } else {
        $stmt = $pdo->prepare('INSERT INTO user_settings (user_id, name, email, currency, timezone, show_card_balance, online_status, price_alert_enabled, price_alert_asset, price_alert_last_price) VALUES (:user_id, :name, :email, :currency, :timezone, :show_card_balance, :online_status, :price_alert_enabled, :price_alert_asset, :price_alert_last_price)');
        $stmt->execute($params);
    }
    return getUserSettings($pdo, $userId);
}

function markNotificationRead(PDO $pdo, string $notificationId) {
    $stmt = $pdo->prepare('UPDATE notifications SET read = 1 WHERE id = :id');
    $stmt->execute([':id' => $notificationId]);
    return $stmt->rowCount() > 0;
}
