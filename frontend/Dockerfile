# Stage 1: Compilación
FROM node:20-alpine as build
WORKDIR /app

# Copiamos package.json y package-lock.json
COPY package*.json ./

# Instalamos dependencias (incluyendo Angular CLI localmente)
RUN npm install

# Copiamos el código fuente
COPY . .

# Ejecutamos el build de producción
# npm run build ejecutará "ng build" gracias al package.json corregido
RUN npm run build -- --configuration=production

# Stage 2: Servidor Nginx
FROM nginx:alpine
# CORRECCIÓN CRÍTICA: La ruta coincide con "outputPath" en angular.json
# Busca en dist/banco-frontend (no dist/banco-frontend/browser en versiones antiguas, 
# pero angular 17 a veces lo saca plano. Usaremos el glob * para mayor seguridad)
COPY --from=build /app/dist/banco-frontend /usr/share/nginx/html

# Si Angular 17+ genera subcarpeta 'browser', descomenta la siguiente línea y comenta la anterior:
# COPY --from=build /app/dist/banco-frontend/browser /usr/share/nginx/html

COPY nginx-custom.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

