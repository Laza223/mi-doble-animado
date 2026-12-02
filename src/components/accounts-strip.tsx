import { reelFor, STATS } from '@/content/reels'
import { ACCOUNTS, type Account } from '@/lib/site'
import { Doble } from './doble'

const nf = new Intl.NumberFormat('es-AR')

/**
 * La prueba: las tres cuentas, cada una en una tarjeta con SUS colores (el único lugar de la página
 * donde aparecen). Con reel cargado en `src/content/reels.ts` muestra el video; sin reel, al doble en
 * la pose de esa cuenta y "Primer video en camino". Los números solo aparecen si están cargados, con su fecha.
 */
export function AccountsStrip() {
  return (
    <ul className="snap-strip -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2" aria-label="Las tres cuentas">
      {ACCOUNTS.map((account) => (
        <li key={account.source} className="w-[78%] max-w-[19rem] shrink-0 snap-center">
          <AccountCard account={account} />
        </li>
      ))}
    </ul>
  )
}

function AccountCard({ account }: { account: Account }) {
  const reel = reelFor(account.source)
  const stats = STATS[account.source]
  const { bg, accent, text } = account.colors
  return (
    <article className="overflow-hidden rounded-2xl border-2 border-sky shadow-sticker-mid" style={{ background: bg, color: text }}>
      <div className="relative aspect-[9/16] w-full">
        {reel ? (
          <video
            className="absolute inset-0 size-full object-cover"
            src={reel.video}
            poster={reel.poster}
            preload="none"
            controls
            playsInline
            aria-label={`Reel de ${account.name}: ${reel.title}`}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-end overflow-hidden">
            <p className="absolute inset-x-4 top-5 font-display text-2xl leading-tight font-extrabold text-balance">
              {account.topic.split(' ')[0]} <span style={{ color: accent }}>{account.topic.split(' ').slice(1).join(' ')}</span>
            </p>
            {/* Un disco del color de la cuenta atrás: sin él, la remera oscura del doble se pierde en el fondo. */}
            <span className="absolute bottom-[-14%] left-1/2 aspect-square w-[96%] -translate-x-1/2 rounded-full" style={{ background: accent }} aria-hidden="true" />
            <Doble pose={account.pose} className="relative w-[88%] translate-y-[24%]" />
            <p className="absolute bottom-4 rounded-full border-2 px-3 py-1 text-sm font-bold" style={{ background: bg, color: accent, borderColor: accent }}>
              Primer video en camino
            </p>
          </div>
        )}
      </div>
      <div className="grid gap-1 border-t-2 border-sky/40 p-4">
        <p className="font-display text-xl leading-tight font-extrabold">{account.name}</p>
        {reel ? <p className="text-sm opacity-80">{reel.title}</p> : null}
        {stats ? (
          <p className="text-sm opacity-80">
            {nf.format(stats.followers)} seguidores · {nf.format(stats.views)} vistas (al {stats.asOf})
          </p>
        ) : null}
        <a
          href={reel?.instagramUrl ?? account.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-12 items-center font-bold underline underline-offset-4"
          style={{ color: accent }}
        >
          {account.handle} en Instagram →
        </a>
      </div>
    </article>
  )
}
