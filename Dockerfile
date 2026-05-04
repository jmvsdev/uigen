FROM nginx:alpine

COPY ["CRM Gestum.html", "/usr/share/nginx/html/index.html"]
COPY src/ /usr/share/nginx/html/src/
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
