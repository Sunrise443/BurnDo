# Архитектура

## Схема CR-1

Путь правки и удаления одного занятия. Жёлтым отмечены места, которые нужно изменить для CR-1.

```mermaid
flowchart LR
  user["Староста или заместитель"]
  page["CalendarPage"]
  board["CalendarBoard: карточка занятия"]
  form["LessonForm и DeleteLessonButton"]
  api["PUT и DELETE /lessons/id"]
  app["update_lesson и delete_lesson"]
  db["Таблица занятий"]

  user --> page --> board --> form --> api --> app --> db

  style page fill:#fff3bf
  style board fill:#fff3bf
```

| Узел                           | Файл                                                                      | Что сделать для CR-1                                                 |
| ------------------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| CalendarPage                   | src/frontend/src/pages/calendar/ui/CalendarPage.tsx                       | Передать в доску признак права правки, предметы и задания            |
| CalendarBoard                  | src/frontend/src/widgets/calendar-board/ui/calendar.tsx                   | На карточке занятия старосты и заместителя показать форму и удаление |
| LessonForm, DeleteLessonButton | src/frontend/src/features/lesson-form/ui/forms.tsx                        | Уже отправляют PUT и DELETE. Оставить подтверждение удаления         |
| Маршруты                       | src/backend/app/presentation/api/routes.py, update_lesson и delete_lesson | Не менять: правка и удаление уже идут по номеру одного занятия       |
| Хранение                       | src/backend/app/infrastructure/db/repositories.py                         | Не менять                                                            |

Студент доходит только до карточки. Форма и кнопка ему не показываются. Прямой запрос останавливает require_editor в src/backend/app/application/access.py.
