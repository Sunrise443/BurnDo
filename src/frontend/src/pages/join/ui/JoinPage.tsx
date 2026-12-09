import { useParams } from 'react-router-dom'

import { JoinForm } from '@/features/group-access/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function JoinPage() {
  const params = useParams()
  const code = params.code ?? ''
  return (
    <main className={uiStyles.card} style={{ maxWidth: '28rem', margin: '4rem auto' }}>
      <h1>Вступить в группу</h1>
      <p>
        {code
          ? 'Пригласительная ссылка открыта. Код уже подставлен, можно вступить сразу.'
          : 'Введите код, который прислал староста.'}
      </p>
      <JoinForm initialCode={code} autoJoin={Boolean(code)} />
    </main>
  )
}
