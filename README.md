# Visiter

Sistema para gestionar **visitas de mantenimiento a propiedades** organizadas por barrio: un administrador planifica visitas y tareas, los trabajadores las ejecutan y cargan fotos, y los clientes siguen el estado de sus propiedades y piden trabajos extra.

## Funcionalidades

- **Tres roles** (Admin, Trabajador, Cliente) con **permisos por módulo y acción** configurables desde el panel (`require_permission(módulo, acción)` como dependencia de FastAPI).
- **Barrios, propiedades, visitas y tareas**, con estados: visitas planificadas, en curso o completadas; tareas en borrador, pendientes, aprobadas, rechazadas o completadas.
- **Tareas extra** que pide el cliente, con un circuito de aprobación.
- **Fotos de los trabajos** subidas a Cloudinary.
- **Estadísticas** generales, por trabajador, por cliente y de costos de tareas.
- Dashboards separados por rol, calendario y modo claro u oscuro.

## Stack

| Capa | Tecnologías |
|---|---|
| Backend | Python, FastAPI, SQLAlchemy 2, Alembic, PostgreSQL, Pydantic, JWT (python-jose), bcrypt |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, Axios |
| Infra | Docker (un Dockerfile por servicio), Gunicorn + Uvicorn, Cloudinary |

## Estructura

```
backend/
  app/
    routes/        auth, users, neighborhoods, properties, visits, tasks, permissions, stats, cloudinary
    models.py      modelos SQLAlchemy
    schemas.py     esquemas Pydantic
    dependencies.py  autenticación y permisos
  alembic/         migraciones
frontend/
  src/app/dashboard/{admin,worker,client}   vistas por rol
  src/services/    cliente de la API
```

## Cómo correrlo

```bash
# Backend
cd backend
cp .env.example .env          # completar DATABASE_URL, SECRET_KEY y las credenciales de Cloudinary
pip install -r requirements.txt
alembic upgrade head
python seed.py                # datos de ejemplo (opcional)
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev
```

---
Hecho por [Nicolás Rolón](https://www.linkedin.com/in/nicolas-rolon/).
