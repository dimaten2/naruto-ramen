FROM python:3.13.13-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 HOST=0.0.0.0 PORT=8000 DB_PATH=/data/restaurant.db
COPY app.py menu.json schema.sql ./
COPY public/ public/
RUN groupadd --system ramen && useradd --system --gid ramen ramen && mkdir /data && chown ramen:ramen /data
USER ramen
EXPOSE 8000
CMD ["python", "app.py"]

