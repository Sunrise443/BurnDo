from datetime import date, datetime, timedelta

from fastapi.testclient import TestClient

from tests.conftest import register


def _head(client: TestClient) -> TestClient:
    register(client, email="head@example.com", role="head", name="Староста")
    return client


def _join(app, email: str, code: str) -> TestClient:
    student = TestClient(app)
    student.__enter__()
    register(student, email=email)
    assert student.post("/groups/join", json={"code": code}).status_code == 204
    return student


def test_subject_conflict_keeps_the_newer_version(client):
    _head(client)
    created = client.post("/subjects", json={"name": "История", "teacher": "Иванова"})
    assert created.status_code == 201
    subject_id = created.json()["id"]
    fresh = client.put(
        f"/subjects/{subject_id}",
        json={"name": "История России", "teacher": "Иванова", "version": 1},
    )
    assert fresh.status_code == 200
    assert fresh.json()["version"] == 2
    stale = client.put(
        f"/subjects/{subject_id}",
        json={"name": "Старое название", "teacher": "Иванова", "version": 1},
    )
    assert stale.status_code == 409
    assert stale.json()["current"]["name"] == "История России"
    assert client.get(f"/subjects/{subject_id}").json()["name"] == "История России"


def test_deleting_subject_removes_lessons_and_tasks(client):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Физика"}).json()["id"]
    task_id = client.post(
        "/tasks",
        json={
            "subject_id": subject_id,
            "title": "Лабораторная",
            "deadline": "2026-12-01T09:00:00+00:00",
        },
    ).json()["id"]
    lesson_id = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "task_id": task_id,
            "starts_at": "2026-11-20T07:00:00+00:00",
            "ends_at": "2026-11-20T08:30:00+00:00",
            "classroom": "ауд. 201",
        },
    ).json()["id"]
    assert client.delete(f"/subjects/{subject_id}").status_code == 204
    assert client.get(f"/tasks/{task_id}").status_code == 404
    assert client.get(f"/lessons/{lesson_id}").status_code == 404
    assert client.get("/tasks").json() == []


def test_lesson_must_end_after_it_starts(client):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Химия"}).json()["id"]
    response = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-20T10:00:00+00:00",
            "ends_at": "2026-11-20T09:00:00+00:00",
        },
    )
    assert response.status_code == 422
    assert "позже начала" in response.json()["message"]


def test_calendar_shows_lesson_and_deadline_the_same_way(client):
    _head(client)
    code = client.get("/groups/current").json()["invite_code"]
    subject_id = client.post("/subjects", json={"name": "Математика"}).json()["id"]
    deadline = "2026-11-18T15:00:00+00:00"
    client.post(
        "/tasks",
        json={"subject_id": subject_id, "title": "Контрольная", "deadline": deadline},
    )
    client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-16T06:00:00+00:00",
            "ends_at": "2026-11-16T07:30:00+00:00",
        },
    )
    window = {"from": "2026-11-16T00:00:00+00:00", "to": "2026-11-23T00:00:00+00:00"}
    first = client.get("/calendar", params=window)
    peer = _join(client.app, "peer@example.com", code)
    second = peer.get("/calendar", params=window)
    assert first.status_code == second.status_code == 200
    assert first.json()["deadlines"][0]["deadline"] == second.json()["deadlines"][0]["deadline"]
    assert first.json()["lessons"][0]["subject_name"] == "Математика"
    assert first.json()["lessons"][0]["subject_tag"] == ""
    assert first.json()["deadlines"][0]["title"] == "Контрольная"
    assert first.json()["deadlines"][0]["subject_tag"] == ""
    peer.__exit__(None, None, None)


def test_task_deadline_time_can_be_omitted(client):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Физика"}).json()["id"]
    created = client.post(
        "/tasks",
        json={
            "subject_id": subject_id,
            "title": "Реферат",
            "deadline": "2026-12-20T20:59:00+00:00",
            "deadline_has_time": False,
        },
    )
    assert created.status_code == 201
    body = created.json()
    assert body["deadline_has_time"] is False
    assert body["deadline"].startswith("2026-12-20T20:59:00")
    assert client.get("/tasks").json()[0]["deadline_has_time"] is False
    window = {"from": "2026-12-20T00:00:00+00:00", "to": "2026-12-21T00:00:00+00:00"}
    calendar = client.get("/calendar", params=window).json()
    assert calendar["deadlines"][0]["title"] == "Реферат"
    assert calendar["deadlines"][0]["deadline_has_time"] is False
    updated = client.put(
        f"/tasks/{body['id']}",
        json={
            "subject_id": subject_id,
            "title": "Реферат",
            "deadline": "2026-12-20T06:00:00+00:00",
            "deadline_has_time": True,
            "version": body["version"],
        },
    )
    assert updated.status_code == 200
    assert updated.json()["deadline_has_time"] is True
    timed = client.post(
        "/tasks",
        json={
            "subject_id": subject_id,
            "title": "Контрольная",
            "deadline": "2026-12-01T09:00:00+00:00",
        },
    )
    assert timed.status_code == 201
    assert timed.json()["deadline_has_time"] is True


def test_upcoming_deadlines_skip_the_past(client, clock):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Литература"}).json()["id"]
    soon = (clock.now() + timedelta(days=2)).isoformat()
    past = (clock.now() - timedelta(days=1)).isoformat()
    client.post(
        "/tasks",
        json={"subject_id": subject_id, "title": "Сочинение", "deadline": soon},
    )
    client.post(
        "/tasks",
        json={"subject_id": subject_id, "title": "Прошедшее", "deadline": past},
    )
    titles = [item["title"] for item in client.get("/tasks/upcoming").json()]
    assert titles == ["Сочинение"]


def test_second_deputy_is_rejected(client):
    _head(client)
    code = client.get("/groups/current").json()["invite_code"]
    first = _join(client.app, "one@example.com", code)
    second = _join(client.app, "two@example.com", code)
    first_id = first.get("/me").json()["id"]
    second_id = second.get("/me").json()["id"]
    assert client.post(f"/groups/members/{first_id}/deputy").status_code == 204
    rejected = client.post(f"/groups/members/{second_id}/deputy")
    assert rejected.status_code == 409
    assert rejected.json()["message"] == "В группе уже есть заместитель старосты"
    roles = {item["email"]: item["role"] for item in client.get("/groups/members").json()}
    assert roles["one@example.com"] == "deputy"
    assert roles["two@example.com"] == "student"
    first.__exit__(None, None, None)
    second.__exit__(None, None, None)


def test_removing_a_member_keeps_their_records_and_deputy_loses_access(client):
    _head(client)
    code = client.get("/groups/current").json()["invite_code"]
    student = _join(client.app, "deputy@example.com", code)
    student_id = student.get("/me").json()["id"]
    assert student.post("/subjects", json={"name": "Нельзя"}).status_code == 403

    assert client.post(f"/groups/members/{student_id}/deputy").status_code == 204
    created = student.post("/subjects", json={"name": "Черчение"})
    assert created.status_code == 201
    subject_id = created.json()["id"]

    assert client.delete(f"/groups/members/{student_id}/deputy").status_code == 204
    assert student.post("/subjects", json={"name": "После снятия"}).status_code == 403
    assert client.get(f"/subjects/{subject_id}").json()["name"] == "Черчение"

    assert client.delete(f"/groups/members/{student_id}").status_code == 204
    assert client.get(f"/subjects/{subject_id}").status_code == 200
    assert student.get("/subjects").status_code == 403
    student.__exit__(None, None, None)


def test_head_updates_timezone_and_lists_members(client):
    _head(client)
    code = client.get("/groups/current").json()["invite_code"]
    student = _join(client.app, "member@example.com", code)
    updated = client.patch("/groups/current", json={"timezone": "Asia/Yekaterinburg"})
    assert updated.status_code == 200
    assert updated.json()["timezone"] == "Asia/Yekaterinburg"
    assert student.get("/groups/current").json()["timezone"] == "Asia/Yekaterinburg"
    assert student.get("/groups/current").json()["invite_code"] is None

    members = client.get("/groups/members")
    assert members.status_code == 200
    roles = {item["email"]: item["role"] for item in members.json()}
    assert roles == {
        "head@example.com": "head",
        "member@example.com": "student",
    }
    assert student.get("/groups/members").status_code == 403
    student.__exit__(None, None, None)


def test_biweekly_lesson_keeps_the_local_time(client):
    _head(client)
    assert client.patch("/groups/current", json={"timezone": "America/New_York"}).status_code == 200
    subject_id = client.post("/subjects", json={"name": "Алгебра", "tag": "АЛГ"}).json()["id"]
    created = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-02-22T15:00:00+00:00",
            "ends_at": "2026-02-22T16:30:00+00:00",
            "classroom": "ауд. 12",
            "repeat_biweekly": True,
            "repeat_until": "2026-03-08",
        },
    )
    assert created.status_code == 201
    lessons = client.get("/lessons").json()
    assert [_moment(item["starts_at"]) for item in lessons] == [
        _moment("2026-02-22T15:00:00+00:00"),
        _moment("2026-03-08T14:00:00+00:00"),
    ]
    assert _moment(lessons[1]["ends_at"]) == _moment("2026-03-08T15:30:00+00:00")
    assert lessons[0]["classroom"] == lessons[1]["classroom"] == "ауд. 12"
    assert lessons[1]["subject_tag"] == "АЛГ"

    window = client.get(
        "/calendar",
        params={"from": "2026-02-01T00:00:00+00:00", "to": "2026-04-01T00:00:00+00:00"},
    )
    assert window.status_code == 200
    assert [item["subject_tag"] for item in window.json()["lessons"]] == ["АЛГ", "АЛГ"]


def test_biweekly_lesson_rejects_a_short_or_huge_span(client):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Геометрия", "tag": "ГЕО"}).json()["id"]
    short = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-02T07:00:00+00:00",
            "ends_at": "2026-11-02T08:30:00+00:00",
            "repeat_biweekly": True,
            "repeat_until": "2026-11-10",
        },
    )
    assert short.status_code == 422
    assert "две недели" in short.json()["message"]
    missing = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-02T07:00:00+00:00",
            "ends_at": "2026-11-02T08:30:00+00:00",
            "repeat_biweekly": True,
        },
    )
    assert missing.status_code == 422
    huge = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-01-05T07:00:00+00:00",
            "ends_at": "2026-01-05T08:00:00+00:00",
            "repeat_biweekly": True,
            "repeat_until": (date(2026, 1, 5) + timedelta(days=14 * 40)).isoformat(),
        },
    )
    assert huge.status_code == 422
    assert "40" in huge.json()["message"]
    assert client.get("/lessons").json() == []


def test_editing_a_lesson_can_add_biweekly_copies(client):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Физика", "tag": "ФИЗ"}).json()["id"]
    created = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-02T07:00:00+00:00",
            "ends_at": "2026-11-02T08:30:00+00:00",
        },
    )
    lesson = created.json()
    updated = client.put(
        f"/lessons/{lesson['id']}",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-02T07:00:00+00:00",
            "ends_at": "2026-11-02T08:30:00+00:00",
            "version": lesson["version"],
            "repeat_biweekly": True,
            "repeat_until": "2026-11-30",
        },
    )
    assert updated.status_code == 200
    starts = [_moment(item["starts_at"]) for item in client.get("/lessons").json()]
    assert starts == [
        _moment("2026-11-02T07:00:00+00:00"),
        _moment("2026-11-16T07:00:00+00:00"),
        _moment("2026-11-30T07:00:00+00:00"),
    ]


def test_editing_one_lesson_leaves_the_other(client):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Физика"}).json()["id"]
    first = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-20T07:00:00+00:00",
            "ends_at": "2026-11-20T08:30:00+00:00",
            "classroom": "201",
        },
    ).json()
    second = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-21T07:00:00+00:00",
            "ends_at": "2026-11-21T08:30:00+00:00",
            "classroom": "202",
        },
    ).json()
    updated = client.put(
        f"/lessons/{first['id']}",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-20T07:00:00+00:00",
            "ends_at": "2026-11-20T08:30:00+00:00",
            "classroom": "305",
            "version": first["version"],
        },
    )
    assert updated.status_code == 200
    assert updated.json()["classroom"] == "305"
    rooms = {item["id"]: item["classroom"] for item in client.get("/lessons").json()}
    assert rooms[first["id"]] == "305"
    assert rooms[second["id"]] == "202"


def test_editing_a_lesson_rejects_end_before_start(client):
    _head(client)
    subject_id = client.post("/subjects", json={"name": "Химия"}).json()["id"]
    lesson = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-20T07:00:00+00:00",
            "ends_at": "2026-11-20T08:30:00+00:00",
            "classroom": "201",
        },
    ).json()
    rejected = client.put(
        f"/lessons/{lesson['id']}",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-20T10:00:00+00:00",
            "ends_at": "2026-11-20T09:00:00+00:00",
            "classroom": "305",
            "version": lesson["version"],
        },
    )
    assert rejected.status_code == 422
    assert "позже начала" in rejected.json()["message"]
    saved = client.get(f"/lessons/{lesson['id']}").json()
    assert saved["classroom"] == "201"
    assert saved["starts_at"].startswith("2026-11-20T07:00:00")


def test_student_cannot_delete_a_lesson(client):
    _head(client)
    code = client.get("/groups/current").json()["invite_code"]
    subject_id = client.post("/subjects", json={"name": "История"}).json()["id"]
    lesson = client.post(
        "/lessons",
        json={
            "subject_id": subject_id,
            "starts_at": "2026-11-20T07:00:00+00:00",
            "ends_at": "2026-11-20T08:30:00+00:00",
        },
    ).json()
    student = _join(client.app, "student@example.com", code)
    rejected = student.delete(f"/lessons/{lesson['id']}")
    assert rejected.status_code == 403
    assert rejected.json()["message"] == "Недостаточно прав"
    assert client.get(f"/lessons/{lesson['id']}").status_code == 200


def test_lesson_stores_place_teacher_and_linked_task(client):
    _head(client)
    subject = client.post(
        "/subjects",
        json={"name": "Физика", "teacher": "Петров"},
    ).json()
    task = client.post(
        "/tasks",
        json={
            "subject_id": subject["id"],
            "title": "Лабораторная",
            "deadline": "2026-12-01T12:00:00+00:00",
        },
    ).json()
    created = client.post(
        "/lessons",
        json={
            "subject_id": subject["id"],
            "task_id": task["id"],
            "starts_at": "2026-11-20T07:00:00+00:00",
            "ends_at": "2026-11-20T08:30:00+00:00",
            "classroom": "ауд. 305",
            "teacher": "Сидорова",
        },
    )
    assert created.status_code == 201
    body = created.json()
    assert body["subject_name"] == "Физика"
    assert body["starts_at"].startswith("2026-11-20T07:00:00")
    assert body["ends_at"].startswith("2026-11-20T08:30:00")
    assert body["classroom"] == "ауд. 305"
    assert body["teacher"] == "Сидорова"
    assert body["task_id"] == task["id"]
    assert body["task_title"] == "Лабораторная"
    opened = client.get(f"/lessons/{body['id']}")
    assert opened.status_code == 200
    assert opened.json()["teacher"] == "Сидорова"
    assert opened.json()["classroom"] == "ауд. 305"
    assert opened.json()["subject_id"] == subject["id"]
    assert opened.json()["task_title"] == "Лабораторная"

    inherited = client.post(
        "/lessons",
        json={
            "subject_id": subject["id"],
            "starts_at": "2026-11-21T07:00:00+00:00",
            "ends_at": "2026-11-21T08:30:00+00:00",
            "classroom": "ауд. 101",
        },
    )
    assert inherited.status_code == 201
    assert inherited.json()["teacher"] == "Петров"


def test_editors_store_pair_slots_on_the_group(client):
    _head(client)
    empty = [None, None, None, None, None]
    assert client.get("/groups/current").json()["pair_slots"] == empty

    saved = client.put(
        "/groups/current/pairs",
        json={
            "pair_slots": [
                {"start": "08:30", "end": "10:05"},
                None,
                {"start": "12:00", "end": "13:35"},
                None,
                None,
            ]
        },
    )
    assert saved.status_code == 200
    assert saved.json()["pair_slots"] == [
        {"start": "08:30", "end": "10:05"},
        None,
        {"start": "12:00", "end": "13:35"},
        None,
        None,
    ]

    code = client.get("/groups/current").json()["invite_code"]
    student = _join(client.app, "pairs-student@example.com", code)
    assert student.get("/groups/current").json()["pair_slots"][0] == {
        "start": "08:30",
        "end": "10:05",
    }
    denied = student.put(
        "/groups/current/pairs",
        json={"pair_slots": [None, None, None, None, None]},
    )
    assert denied.status_code == 403

    student_id = student.get("/me").json()["id"]
    assert client.post(f"/groups/members/{student_id}/deputy").status_code == 204
    cleared = student.put(
        "/groups/current/pairs",
        json={
            "pair_slots": [
                {"start": "08:30", "end": "10:05"},
                {"start": "10:15", "end": "11:50"},
                None,
                None,
                None,
            ]
        },
    )
    assert cleared.status_code == 200
    assert cleared.json()["invite_code"] is None
    assert client.get("/groups/current").json()["pair_slots"][1] == {
        "start": "10:15",
        "end": "11:50",
    }

    invalid = client.put(
        "/groups/current/pairs",
        json={
            "pair_slots": [
                {"start": "18:00", "end": "17:00"},
                None,
                None,
                None,
                None,
            ]
        },
    )
    assert invalid.status_code == 422
    assert client.get("/groups/current").json()["pair_slots"][0] == {
        "start": "08:30",
        "end": "10:05",
    }
    student.__exit__(None, None, None)


def _moment(value: str) -> datetime:
    return datetime.fromisoformat(value)
