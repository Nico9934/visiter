## Dockerizar

SI hay dos carpetas, front y back

hay que hacer dos dockerfiles, 
Una para el front, y otra para el back. 

- Creamos Dockerfile 
- Si no tiene requirements.

FROM python:3.12-slim (Version de python para el backend)
WORKDIR /app
COPY ../requirements.txt (copiamos el requirement, atras porque esta una carpeta atras) . (el segundo punto es para pegar en /app) 
RUN pip install -no-cache-dir- -r requiremenst.txt
COPY ./ ./ (ahora copiamos todo lo que esta en )
CMD 


## para buildear
docker build 