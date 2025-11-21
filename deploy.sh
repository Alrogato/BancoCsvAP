#!/bin/bash

# Colores para output
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${GREEN}>>> Iniciando Despliegue en /opt/banco-app...${NC}"

# 1. Construir Angular (Usando contenedor efímero para no ensuciar el Host)
echo -e "${GREEN}>>> Compilando Frontend (Angular)...${NC}"
# Asume que el package.json tiene un script "build" que genera en dist/
docker run --rm \
    -v $(pwd)/frontend:/app \
    -w /app \
    node:20-alpine \
    sh -c "npm install && npm run build"

# Verificar estructura de dist para Nginx
# Angular 17+ a veces crea dist/browser o dist/banco-app/browser
# Ajustar docker-compose volumes según esto. Aquí asumimos dist/browser.

# 2. Levantar Contenedores
echo -e "${GREEN}>>> Levantando Docker Compose...${NC}"
docker-compose -f docker-compose.prod.yml up -d --build

# 3. Esperar a que DB esté lista (sleep simple, idealmente usar wait-for-it)
echo -e "${GREEN}>>> Esperando inicialización de BD...${NC}"
sleep 10

# 4. Ejecutar Migraciones Laravel
echo -e "${GREEN}>>> Ejecutando Migraciones...${NC}"
docker-compose -f docker-compose.prod.yml exec -T app php artisan migrate --force

# 5. Limpiar Cache
echo -e "${GREEN}>>> Optimizando Laravel...${NC}"
docker-compose -f docker-compose.prod.yml exec -T app php artisan optimize
docker-compose -f docker-compose.prod.yml exec -T app php artisan config:cache

# 6. Seguridad SELinux (Vital para AlmaLinux)
echo -e "${GREEN}>>> Ajustando contextos SELinux para volúmenes...${NC}"
# Permite que los contenedores escriban en estas carpetas
chcon -Rt svirt_sandbox_file_t $(pwd)/backend/storage
chcon -Rt svirt_sandbox_file_t $(pwd)/infra/nginx
chcon -Rt svirt_sandbox_file_t $(pwd)/frontend/dist

echo -e "${GREEN}>>> ¡Despliegue Exitoso!${NC}"
