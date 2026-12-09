import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useMe } from '@/entities/session/index.ts'
import { useSubjects } from '@/entities/subject/index.ts'
import { SubjectForm } from '@/features/subject-form/index.ts'
import { canEditAcademic } from '@/shared/model/index.ts'
import { accentTone, Button } from '@/shared/ui/index.ts'

import styles from './SubjectListPage.module.css'

export function SubjectListPage() {
  const me = useMe()
  const subjects = useSubjects()
  const [creating, setCreating] = useState(false)
  const editable = canEditAcademic(me.data?.role)
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div>
          <h1>Предметы</h1>
          <p className={styles.lead}>Дисциплины группы, преподаватели и материалы.</p>
        </div>
        {editable ? (
          <Button type="button" onClick={() => setCreating((value) => !value)}>
            <Plus size={15} strokeWidth={2} />
            Новый предмет
          </Button>
        ) : null}
      </header>
      {editable && creating ? (
        <div className={styles.composer}>
          <SubjectForm />
        </div>
      ) : null}
      {subjects.isLoading ? (
        <p className={styles.empty}>Загрузка…</p>
      ) : subjects.data?.length ? (
        <div className={styles.list}>
          {subjects.data.map((subject) => (
            <Link key={subject.id} className={styles.plate} data-tone={accentTone(subject.id)} to={`/subjects/${subject.id}`}>
              <span className={styles.mark} />
              <span className={styles.body}>
                <span className={styles.name}>{subject.name}</span>
                {subject.teacher ? <span className={styles.teacher}>{subject.teacher}</span> : null}
              </span>
              {subject.tag ? <span className={styles.tag}>{subject.tag}</span> : null}
            </Link>
          ))}
        </div>
      ) : (
        <p className={styles.empty}>Предметов пока нет.</p>
      )}
    </div>
  )
}
