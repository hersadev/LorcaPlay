interface Props {
  value: number
  onChange: (delta: number) => void
  label?: string
  min?: number
}

export function Stepper({ value, onChange, label, min = 0 }: Props) {
  return (
    <div className="stepper">
      {label && <span className="stepper__label">{label}</span>}
      <button onClick={() => onChange(-1)} disabled={value <= min} aria-label={`Quitar ${label ?? ''}`}>
        −
      </button>
      <output>{value}</output>
      <button onClick={() => onChange(1)} aria-label={`Añadir ${label ?? ''}`}>
        +
      </button>
    </div>
  )
}
