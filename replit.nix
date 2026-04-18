{pkgs}: {
  deps = [
    pkgs.php82Extensions.sqlite3
    pkgs.php82Extensions.pdo_sqlite
    pkgs.php82
  ];
}
