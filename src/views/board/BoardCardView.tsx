import { CardImage } from '../../components/CardImage'
import { LoreIcon, ShieldIcon, SwordIcon } from '../../components/icons'
import { useToast } from '../../components/Toast'
import { BUZZ, buzz } from '../../lib/haptics'
import { canChallenge, canQuest, has, isLocation, useGame } from '../../state/game'
import type { BoardCard } from '../../state/game'

const KEYWORDS: Record<string, string> = {
  Evasive: 'Evasivo',
  Bodyguard: 'Guardaespaldas',
  Rush: 'Prisa',
  Reckless: 'Temerario',
  Ward: 'Protección',
  Support: 'Apoyo',
  Vanish: 'Desvanecer',
}

export function keywordChips(c: BoardCard) {
  const out = c.keywords.filter((k) => KEYWORDS[k]).map((k) => KEYWORDS[k])
  if (c.challenger) out.push(`Desafiante +${c.challenger}`)
  if (c.resist) out.push(`Resistir +${c.resist}`)
  return out
}

export function BoardCardView({ card, pid, onChallenge }: { card: BoardCard; pid: string; onChallenge: () => void }) {
  const { dispatch } = useGame()
  const notify = useToast()
  const left = card.willpower - card.damage
  const location = isLocation(card)
  const danger = left <= 1 ? 'crit' : left <= card.willpower / 2 ? 'warn' : ''
  const chips = keywordChips(card)

  const damage = (delta: number) => {
    dispatch({ type: 'damage', pid, uid: card.uid, delta })
    if (delta > 0 && card.damage + delta >= card.willpower) {
      buzz(BUZZ.banish)
      notify({ text: `💥 ${card.name} ha sido desterrado`, action: { label: 'Deshacer', run: () => dispatch({ type: 'undo' }) } })
    } else buzz(delta > 0 ? BUZZ.hit : BUZZ.tap)
  }

  return (
    <article className={`bcard ${card.exerted ? 'bcard--exerted' : ''} ${card.drying ? 'bcard--drying' : ''}`}>
      <button
        className="bcard__img"
        onClick={() => !location && dispatch({ type: 'exert', pid, uid: card.uid })}
        aria-label={card.exerted ? 'Preparar carta' : 'Agotar carta'}
        title={location ? card.name : card.exerted ? 'Agotada · toca para preparar' : 'Toca para agotar'}
      >
        <CardImage src={card.img} name={card.name} ink={card.ink} />
        {card.damage > 0 && (
          <span className="bcard__dmg" key={card.damage} aria-label={`${card.damage} de daño`}>
            {card.damage}
          </span>
        )}
        {card.exerted && <span className="bcard__tag">Agotada</span>}
      </button>
      {card.drying && !location && (
        <button className="bcard__drying" onClick={() => dispatch({ type: 'dry', pid, uid: card.uid })} title="Recién jugada: no puede misionar ni desafiar este turno. Toca para quitarlo.">
          Tinta fresca{has(card, 'Rush') ? ' · Prisa' : ''}
        </button>
      )}

      <div className="bcard__body">
        <p className="bcard__name">{card.name}</p>
        {card.version && <p className="bcard__version">{card.version}</p>}
        <p className="bcard__stats">
          {card.strength != null && <span title="Fuerza"><SwordIcon /> {card.strength + card.challenger}{card.challenger ? '*' : ''}</span>}
          <span className={`hp ${danger}`} title="Voluntad restante">
            <ShieldIcon /> {Math.max(0, left)}<small>/{card.willpower}</small>
          </span>
          {card.lore != null && <span title="Lore"><LoreIcon /> {card.lore}</span>}
        </p>
        {chips.length > 0 && (
          <p className="bcard__kw">{chips.map((k) => <span key={k}>{k}</span>)}</p>
        )}
        <div className="hpbar" aria-hidden>
          <div className={danger} style={{ width: `${Math.max(0, (left / card.willpower) * 100)}%` }} />
        </div>

        <div className="bcard__dmgctl">
          <button onClick={() => damage(-1)} disabled={card.damage === 0} aria-label="Curar 1">−</button>
          <span>Daño</span>
          <button className="hit" onClick={() => damage(1)} aria-label="Hacer 1 de daño">+1</button>
          <button className="hit" onClick={() => damage(2)} aria-label="Hacer 2 de daño">+2</button>
        </div>

        <div className="bcard__actions">
          {!location && (card.lore ?? 0) > 0 && (
            <button
              disabled={!canQuest(card)}
              onClick={() => {
                buzz(BUZZ.hit)
                dispatch({ type: 'quest', pid, uid: card.uid })
              }}
            >
              Misionar +{card.lore}
            </button>
          )}
          {!location && (
            <button className="challenge" disabled={!canChallenge(card)} onClick={onChallenge}>
              Desafiar
            </button>
          )}
          <button
            className="danger"
            onClick={() => {
              dispatch({ type: 'banish', pid, uid: card.uid })
              notify({ text: `${card.name} retirada al descarte`, action: { label: 'Deshacer', run: () => dispatch({ type: 'undo' }) } })
            }}
            aria-label="Retirar al descarte"
          >
            ✕
          </button>
        </div>
      </div>
    </article>
  )
}
