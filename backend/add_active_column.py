from sqlalchemy import create_engine, text
from dotenv import load_dotenv
import os

load_dotenv()

# Obtener DATABASE_URL del .env
DATABASE_URL = os.getenv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5435/visiter_db')

engine = create_engine(DATABASE_URL)

with engine.connect() as conn:
    # Agregar columna active a users
    conn.execute(text('ALTER TABLE users ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE'))
    # Crear índice
    conn.execute(text('CREATE INDEX IF NOT EXISTS ix_users_active ON users (active)'))
    # Commit
    conn.commit()
    print('✅ Columna active agregada a tabla users')
