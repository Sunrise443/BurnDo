import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import type { Account } from '@/entities/session/index.ts'
import type { Member, StudyGroup } from '@/entities/group/index.ts'
import { api, messageOf } from '@/shared/api/index.ts'
import { roleLabel } from '@/shared/model/index.ts'
import { Button, Notice, TextField, uiStyles } from '@/shared/ui/index.ts'

export function JoinForm({ initialCode = '', autoJoin = false }: { initialCode?: string; autoJoin?: boolean }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [code, setCode] = useState(initialCode)
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)
  const [seenCode, setSeenCode] = useState(initialCode)
  if (initialCode !== seenCode) {
    setSeenCode(initialCode)
    setCode(initialCode)
  }
  const mutation = useMutation({
    mutationFn: (inviteCode: string) =>
      api('/groups/join', { method: 'POST', body: JSON.stringify({ code: inviteCode }) }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] })
      await queryClient.invalidateQueries({ queryKey: ['group'] })
      navigate('/calendar')
    },
    onError: (reason) => {
      sessionStorage.removeItem(`burndo-join:${initialCode}`)
      setError(messageOf(reason))
    },
  })
  useEffect(() => {
    if (!autoJoin || !initialCode || started.current) return
    const key = `burndo-join:${initialCode}`
    if (sessionStorage.getItem(key) === 'started') return
    started.current = true
    sessionStorage.setItem(key, 'started')
    mutation.mutate(initialCode)
  }, [autoJoin, initialCode, mutation])

  return (
    <form
      className={uiStyles.stack}
      onSubmit={(event) => {
        event.preventDefault()
        mutation.mutate(code)
      }}
    >
      <TextField label="Код приглашения" required value={code} onChange={(event) => setCode(event.target.value)} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      {error?.includes('уже состоите') ? <Link to="/calendar">Перейти в календарь</Link> : null}
      <Button type="submit" disabled={mutation.isPending}>{autoJoin ? 'Вступить по ссылке' : 'Вступить'}</Button>
    </form>
  )
}

export function LeaveGroupButton() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const mutation = useMutation({
    mutationFn: () => api('/groups/leave', { method: 'POST' }),
    onSuccess: async () => {
      const me = queryClient.getQueryData<Account>(['me'])
      if (me) queryClient.setQueryData(['me'], { ...me, group_id: null, role: null, timezone: null })
      navigate('/join')
    },
    onError: (reason) => setError(messageOf(reason)),
  })
  return (
    <div className={uiStyles.stack}>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button type="button" tone="ghost" onClick={() => mutation.mutate()}>Выйти из группы</Button>
    </div>
  )
}

export function GroupSettings({ group }: { group: StudyGroup }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(group.name)
  const [timezone, setTimezone] = useState(group.timezone)
  const [error, setError] = useState<string | null>(null)
  const mutation = useMutation({
    mutationFn: () =>
      api<StudyGroup>('/groups/current', {
        method: 'PATCH',
        body: JSON.stringify({ name, timezone }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['group'] })
      await queryClient.invalidateQueries({ queryKey: ['me'] })
    },
    onError: (reason) => setError(messageOf(reason)),
  })
  const rotate = useMutation({
    mutationFn: () => api<StudyGroup>('/groups/invites', { method: 'POST' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['group'] })
    },
    onError: (reason) => setError(messageOf(reason)),
  })

  return (
    <form
      className={uiStyles.stack}
      onSubmit={(event) => {
        event.preventDefault()
        mutation.mutate()
      }}
    >
      <TextField label="Название группы" value={name} onChange={(event) => setName(event.target.value)} />
      <TextField label="Часовой пояс" value={timezone} onChange={(event) => setTimezone(event.target.value)} />
      {group.invite_code ? <InviteShare code={group.invite_code} /> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className={uiStyles.row}>
        <Button type="submit" disabled={mutation.isPending}>Сохранить группу</Button>
        <Button type="button" tone="ghost" onClick={() => rotate.mutate()}>Новые код и ссылка</Button>
      </div>
    </form>
  )
}

function InviteShare({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const link = `${window.location.origin}/join/${code}`
  return (
    <div className={uiStyles.stack}>
      <p>Код приглашения: {code}</p>
      <p>
        Ссылка: <a href={link}>{link}</a>
      </p>
      <Button
        type="button"
        tone="ghost"
        onClick={() => {
          void navigator.clipboard.writeText(link).then(() => {
            setCopied(true)
          })
        }}
      >
        {copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}
      </Button>
    </div>
  )
}

export function MemberList({ members }: { members: Member[] }) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['members'] })
    await queryClient.invalidateQueries({ queryKey: ['me'] })
  }
  const remove = useMutation({
    mutationFn: (userId: number) => api(`/groups/members/${userId}`, { method: 'DELETE' }),
    onSuccess: refresh,
    onError: (reason) => setError(messageOf(reason)),
  })
  const assign = useMutation({
    mutationFn: (userId: number) => api(`/groups/members/${userId}/deputy`, { method: 'POST' }),
    onSuccess: refresh,
    onError: (reason) => setError(messageOf(reason)),
  })
  const unassign = useMutation({
    mutationFn: (userId: number) => api(`/groups/members/${userId}/deputy`, { method: 'DELETE' }),
    onSuccess: refresh,
    onError: (reason) => setError(messageOf(reason)),
  })

  return (
    <div className={uiStyles.stack}>
      {error ? <Notice tone="error">{error}</Notice> : null}
      {members.map((member) => (
        <article key={member.user_id} className={uiStyles.card}>
          <div className={uiStyles.person}>
            <h3>{member.name}</h3>
            <span className={uiStyles.badge} data-role={member.role}>{roleLabel(member.role)}</span>
          </div>
          <p className={uiStyles.quiet}>{member.email}</p>
          {member.role === 'student' ? (
            <Button type="button" tone="ghost" onClick={() => assign.mutate(member.user_id)}>
              Назначить заместителем
            </Button>
          ) : null}
          {member.role === 'deputy' ? (
            <Button type="button" tone="ghost" onClick={() => unassign.mutate(member.user_id)}>
              Снять полномочия
            </Button>
          ) : null}
          {member.role !== 'head' ? (
            <Button type="button" tone="danger" onClick={() => remove.mutate(member.user_id)}>
              Исключить
            </Button>
          ) : null}
        </article>
      ))}
    </div>
  )
}
