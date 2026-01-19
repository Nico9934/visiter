# 🔄 Flujo de Inicialización de Base de Datos

## 📊 Diagrama de Flujo

### **Caso 1: Levantar el Servidor**
```bash
uv run fastapi dev main.py
# o
uv run uvicorn app.main:app --reload
```

**Flujo de ejecución:**
```
1. ✅ Se ejecuta app/main.py
2. ✅ Se lee el archivo .env
3. ✅ Se ejecuta init_database()
   
   3.1. ¿RESET_DB=true?
        SÍ → Borra todas las tablas (DROP ALL)
        NO → Continúa
   
   3.2. Crea/verifica tablas (CREATE ALL)
        - Crea tablas que no existen
        - No modifica tablas existentes
   
   3.3. ¿RESET_DB=true O SEED_DB=true?
        SÍ → Ejecuta seed.py automáticamente
        NO → Salta el seed
   
4. ✅ Servidor FastAPI se inicia y queda escuchando
```

### **Caso 2: Ejecutar Seed Manualmente**
```bash
uv run seed.py
# o con variables de entorno
RESET_DB=true uv run seed.py
```

**Flujo de ejecución:**
```
1. ✅ Se ejecuta seed.py directamente
2. ✅ Lee RESET_DB del .env
   
   2.1. ¿RESET_DB=true?
        SÍ → Borra y recrea tablas
        NO → Verifica si ya hay datos
   
3. ✅ Lee SEED_DB del .env
   
   3.1. ¿SEED_DB=true?
        SÍ → Carga datos de prueba
        NO → Solo crea estructura vacía
   
4. ✅ Script termina
```

---

## ⚙️ Variables de Entorno

### **RESET_DB**
- **Tipo:** Boolean
- **Valores:** `true` / `false`
- **Default:** `false`
- **Descripción:** 
  - `true`: Borra TODAS las tablas y las recrea desde cero
  - `false`: Solo verifica/crea tablas que no existen
- **⚠️ ADVERTENCIA:** `RESET_DB=true` **ELIMINA TODOS LOS DATOS**

### **SEED_DB**
- **Tipo:** Boolean
- **Valores:** `true` / `false`
- **Default:** `true`
- **Descripción:**
  - `true`: Carga datos de prueba en la BD
  - `false`: Solo crea la estructura (tablas vacías)
- **Nota:** Solo funciona si:
  - `RESET_DB=true`, O
  - La base de datos está completamente vacía

---

## 📝 Ejemplos de Uso

### **Desarrollo Inicial (Primera vez)**
```bash
# Archivo .env
RESET_DB=true
SEED_DB=true
```
```bash
uv run fastapi dev main.py
```
**Resultado:** BD nueva con datos de prueba, servidor corriendo

---

### **Desarrollo (BD ya existe, no resetear)**
```bash
# Archivo .env
RESET_DB=false
SEED_DB=true
```
```bash
uv run fastapi dev main.py
```
**Resultado:** BD sin cambios, servidor corriendo

---

### **Resetear BD y cargar datos**
```bash
# Archivo .env
RESET_DB=true
SEED_DB=true
```
```bash
uv run fastapi dev main.py
```
**Resultado:** BD borrada y recreada con datos, servidor corriendo

---

### **Resetear BD sin datos (estructura vacía)**
```bash
# Archivo .env
RESET_DB=true
SEED_DB=false
```
```bash
uv run fastapi dev main.py
```
**Resultado:** BD borrada y recreada vacía, servidor corriendo

---

### **Solo ejecutar seed (sin levantar servidor)**
```bash
# Opción 1: Usar .env
# .env: RESET_DB=true, SEED_DB=true
uv run seed.py

# Opción 2: Sobrescribir con variables de entorno
RESET_DB=true SEED_DB=true uv run seed.py
```
**Resultado:** BD actualizada, script termina

---

## 🔍 Solución de Problemas

### **Error: "column neighborhoods.address does not exist"**

**Causa:** La tabla en la BD no tiene las columnas del modelo actualizado

**Solución:**
```bash
# Opción 1: Resetear completamente
# En .env: RESET_DB=true
uv run fastapi dev main.py

# Opción 2: Ejecutar seed con reset
RESET_DB=true uv run seed.py
```

### **Error: "La base de datos ya tiene datos. Seed cancelado"**

**Causa:** Intentás ejecutar seed con `RESET_DB=false` y la BD ya tiene datos

**Solución:**
```bash
# Si querés resetear
RESET_DB=true uv run seed.py

# Si querés mantener los datos actuales
# No hacer nada, la BD ya está poblada
```

---

## 🎯 Recomendaciones

### **Desarrollo**
```env
RESET_DB=false  # No borrar datos cada vez
SEED_DB=true    # Cargar datos si la BD está vacía
```

### **Testing**
```env
RESET_DB=true   # Resetear antes de cada test
SEED_DB=true    # Cargar datos de prueba
```

### **Producción**
```env
RESET_DB=false  # ⚠️ NUNCA true en producción
SEED_DB=false   # No cargar datos de prueba
```
