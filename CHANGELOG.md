# Журнал изменений

## 2026-12-09

Выпуск с двумя режимами запуска через Docker Compose.

- Автотесты: `docker compose run --build --rm -T tests`. В конце отчёта pytest видно число проверок, команда завершается сама. Та же команда запускает тесты в GitHub Actions: падение pytest завершает шаг ошибкой. Проверка Ruff в workflow сохранена.
- Штатный запуск сервера: `docker compose up --build app`. Настройки заданы в `docker-compose.yaml`. Признак успеха — ответы http://localhost:8000/ и http://localhost:8000/health. Интерфейс открывается сервисом `frontend` на http://localhost:5173.
- Подготовка демонстрационных данных и остановка сервисов (`docker compose down`) описаны в `docs/05-deployment.md`.
- Обе команды записаны в разделе «Запуск» файла `README.md`.
