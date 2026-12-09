import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import { useGroup } from "@/entities/group/index.ts";
import { useMe } from "@/entities/session/index.ts";
import { useSubjects } from "@/entities/subject/index.ts";
import { useTasks, type Task } from "@/entities/task/index.ts";
import { TaskForm } from "@/features/task-form/index.ts";
import { formatDeadline } from "@/shared/lib/index.ts";
import { canEditAcademic } from "@/shared/model/index.ts";
import {
  accentTone,
  Button,
  deadlineState,
  deadlineStateLabel,
  SelectMenu,
  uiStyles,
} from "@/shared/ui/index.ts";

import styles from "./TaskListPage.module.css";

export function TaskListPage() {
  const me = useMe();
  const group = useGroup();
  const subjects = useSubjects();
  const [subjectId, setSubjectId] = useState("");
  const tasks = useTasks(subjectId ? Number(subjectId) : undefined);
  const [creating, setCreating] = useState(false);
  const timeZone = group.data?.timezone ?? "Europe/Moscow";
  const ordered = [...(tasks.data ?? [])].sort(byDeadline);
  const editable = canEditAcademic(me.data?.role) && Boolean(subjects.data?.length);
  const subjectOptions = [
    { value: "", label: "Все предметы" },
    ...(subjects.data ?? []).map((subject) => ({
      value: String(subject.id),
      label: subject.name,
    })),
  ];

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <h1>Задания</h1>
          <p className={styles.lead}>Сроки, предметы и то, что нужно сдать.</p>
        </div>
        <div className={styles.tools}>
          <div className={styles.filter}>
            <SelectMenu
              label="Предмет"
              hideLabel
              value={subjectId}
              options={subjectOptions}
              onChange={setSubjectId}
            />
          </div>
          {editable ? (
            <Button type="button" onClick={() => setCreating((value) => !value)}>
              <Plus size={15} strokeWidth={2} />
              Новое задание
            </Button>
          ) : null}
        </div>
      </header>
      {editable && creating && subjects.data ? (
        <div className={styles.composer}>
          <TaskForm subjects={subjects.data} timeZone={timeZone} />
        </div>
      ) : null}
      {tasks.isLoading ? <p className={styles.empty}>Загрузка…</p> : null}
      {tasks.isError ? <p className={styles.empty}>Не удалось загрузить задания.</p> : null}
      {tasks.data && ordered.length === 0 ? (
        <p className={styles.empty}>
          {subjectId ? "По этому предмету заданий нет." : "Заданий пока нет."}
        </p>
      ) : null}
      {ordered.length ? (
        <div className={styles.list}>
          {ordered.map((task) => {
            const state = deadlineState(task.deadline, timeZone);
            return (
              <article key={task.id} className={styles.card}>
                <span className={styles.mark} data-tone={accentTone(task.subject_id)} />
                <div className={styles.body}>
                  <h3>
                    <Link to={`/tasks/${task.id}`}>{task.title}</Link>
                  </h3>
                  <p>{task.subject_name}</p>
                </div>
                <div className={styles.aside}>
                  <span className={uiStyles.badge} data-state={state}>
                    {deadlineStateLabel(state)}
                  </span>
                  <time>{formatDeadline(task.deadline, timeZone, task.deadline_has_time)}</time>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function byDeadline(left: Task, right: Task) {
  const byTime = left.deadline.localeCompare(right.deadline);
  return byTime || left.id - right.id;
}
