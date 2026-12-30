# Dockerfile del servicio `frontend` de IncidentFlow.
#
# Imagen de Nginx que sirve los archivos estáticos y hace de proxy
# hacia el servicio `backend`. Es uno de los dos servicios de aplicación
# diferenciados que exige el enunciado.
#
# Construir:  docker build -t incidentflow-frontend:1.0 ./frontend
# Ejecutar:   docker run -d -p 8081:80 incidentflow-frontend:1.0

FROM nginx:1.27-alpine

LABEL org.opencontainers.image.title="IncidentFlow Frontend" \
      org.opencontainers.image.description="Interfaz web estática servida con Nginx" \
      org.opencontainers.image.authors="Mateo"

# Reemplazar la configuración por defecto de Nginx por la nuestra.
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/incidentflow.conf

# Copiar el sitio. Lo que no debe publicarse está en .dockerignore.
COPY . /usr/share/nginx/html/

# Por si acaso: nunca servir los archivos de construcción.
RUN rm -f /usr/share/nginx/html/Dockerfile \
          /usr/share/nginx/html/nginx.conf \
          /usr/share/nginx/html/.dockerignore

EXPOSE 80

# Verificación de salud del propio contenedor (RNF08).
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --quiet --tries=1 --spider http://localhost/index.html || exit 1

CMD ["nginx", "-g", "daemon off;"]
