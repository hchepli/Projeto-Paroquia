# Operação

Comandos na raiz do monorepo (PowerShell).

```powershell
$dc = @('compose','-f','infra/docker-compose.prod.yml','--env-file','infra/.env.prod')
docker @dc up -d --build      # subir ou atualizar (local)
docker @dc logs -f api        # ver logs
docker @dc down               # parar (nunca use -v: apaga o banco)
```

## Backup

Automático às 02:00, em `infra/backups`. Se a máquina estiver desligada nesse horário, não há backup do dia.

```powershell
docker @dc exec backup sh /scripts/backup.sh   # manual
Get-ChildItem infra/backups -Recurse -Filter *.dump
```

## Teste de restauração (só no ambiente local)

```powershell
docker @dc --profile restore up -d --wait postgres-restore
$tempo = Measure-Command { docker @dc exec backup sh /scripts/restore.sh daily/ARQUIVO.dump | Out-Host }
$tempo.TotalSeconds

$env:DB_HOST = 'postgres-restore'
docker @dc up -d --wait api
# Entre em https://localhost e confira login e dados.

Remove-Item Env:DB_HOST
docker @dc up -d --wait api
docker @dc --profile restore rm -sf postgres-restore
```

## Restauração real (apaga os dados atuais)

```powershell
docker @dc exec backup sh /scripts/backup.sh
docker @dc stop api
docker @dc exec -e TARGET_HOST=postgres -e CONFIRMAR=sim backup sh /scripts/restore.sh daily/ARQUIVO.dump
docker @dc up -d --wait api
```