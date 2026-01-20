# Script para resetear la base de datos de desarrollo
# ATENCIÓN: Esto borra TODOS los datos

Write-Host "🗑️  Eliminando contenedor y volumen anterior..." -ForegroundColor Yellow
docker rm -f visiter-db 2>$null
docker volume rm visiter-db-data 2>$null

Write-Host "🐘 Creando nuevo contenedor PostgreSQL..." -ForegroundColor Cyan
docker run -d `
  --name visiter-db `
  -e POSTGRES_DB=visiter_db `
  -e POSTGRES_USER=admin `
  -e POSTGRES_PASSWORD=visiter_pass `
  -p 5435:5432 `
  -v visiter-db-data:/var/lib/postgresql/data `
  postgres:15

Write-Host "⏳ Esperando que PostgreSQL esté listo..." -ForegroundColor Cyan
Start-Sleep -Seconds 3

Write-Host "📦 Aplicando migraciones de Alembic..." -ForegroundColor Cyan
uv run alembic upgrade head

Write-Host "🌱 Ejecutando seed con datos profesionales..." -ForegroundColor Cyan
uv run python seed.py

Write-Host ""
Write-Host "✅ Base de datos reseteada exitosamente!" -ForegroundColor Green
Write-Host "📊 Beekeeper sigue conectado a: localhost:5435" -ForegroundColor Green
Write-Host "🔑 Credenciales:" -ForegroundColor Cyan
Write-Host "   Admin: gerencia@canopia.com.ar / admin123"
Write-Host "   Worker: elias.mantenimiento@gmail.com / worker123"
Write-Host "   Cliente: m.gonzalez@stthomas.com.ar / client123"
