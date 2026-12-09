import { Flame } from 'lucide-react'
import { useParams } from 'react-router-dom'

import { JoinForm } from '@/features/group-access/index.ts'
import { uiStyles } from '@/shared/ui/index.ts'

export function JoinPage() {
  const params = useParams()
  const code = params.code ?? ''
  return (
    <main className={uiStyles.gate}>
      <div className={uiStyles.gateCard}>
        <p className={uiStyles.brandLockup}>
          <span className={uiStyles.logoMark} aria-hidden="true"><Flame size={16} strokeWidth={1.75} /></span>
          BurnDo
        </p>
        <h1>Вступить в группу</h1>
        <p className={uiStyles.lead}>
          {code
            ? 'Пригласительная ссылка открыта. Код уже подставлен, можно вступить сразу.'
            : 'Введите код, который прислал староста.'}
        </p>
        <JoinForm initialCode={code} autoJoin={Boolean(code)} />
      </div>
    </main>
  )
}
