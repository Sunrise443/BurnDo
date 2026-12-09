FROM python:3.14.5-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY src/backend/requirements.txt .
RUN pip install --no-cache-dir "pip==26.1.1" \
 && pip install --no-cache-dir -r requirements.txt

COPY src/backend/alembic.ini src/backend/pytest.ini ./
COPY src/backend/alembic ./alembic
COPY src/backend/app ./app
COPY src/backend/tests ./tests

EXPOSE 8000

CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
