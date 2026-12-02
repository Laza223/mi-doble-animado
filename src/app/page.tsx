import Link from 'next/link'
import type { ReactNode } from 'react'
import { AccountsStrip } from '@/components/accounts-strip'
import { Doble } from '@/components/doble'
import { LeadForm } from '@/components/lead-form'
import { SourceGreeting } from '@/components/source-greeting'
import { SourceTracker } from '@/components/source-tracker'
import { StickyCta } from '@/components/sticky-cta'
import { ButtonLink, Card, SectionTitle, Wordmark } from '@/components/ui'
import { REELS } from '@/content/reels'
import { formatArs } from '@/lib/format'
import { LAUNCH_PRICE_CENTS, LAUNCH_SLOTS, REGULAR_PRICE_CENTS } from '@/lib/products'
import { ACCOUNTS, contactEmail, REQUIREMENT } from '@/lib/site'
import { getOffer, type Offer } from '@/server/sales'

// La landing. Copy de base: `docs/kit-estudio/landing-copy.md` de la fábrica, con los cambios del BRIEF
// ("El Estudio" → "Mi Doble Animado", sin garantía, sin los datos que dependen del kit).
// Lo que falta porque depende del kit está en PENDIENTES.md: acá no se inventa ni se muestra vacío.

// Precios de lista de las apps y dólar tarjeta ($2.119) verificados en esta fecha. Actualizar al publicar.
const PRICES_AS_OF = '30/11/2026'

const LAUNCH = formatArs(LAUNCH_PRICE_CENTS)
const REGULAR = formatArs(REGULAR_PRICE_CENTS)

export default async function HomePage() {
  const offer = await getOffer()
  const price = formatArs(offer.priceCents)
  const hasReels = REELS.length > 0
  const contact = contactEmail()

  return (
    <>
      <SourceTracker />
      <TopBar offer={offer} />

      <main>
        {/* 1 · Hero */}
        <section className="mx-auto max-w-xl px-5 pt-5 pb-10">
          <Wordmark />
          <div className="mt-6">
            <SourceGreeting />
            <h1 className="mt-2 font-display text-[2.6rem] leading-[0.98] font-extrabold tracking-tight">
              <span className="block">No salgas vos.</span>
              <span className="block">Que salga</span>
              <span className="block text-mid">tu doble.</span>
            </h1>
          </div>
          <div className="mt-5 grid grid-cols-[8.5rem_1fr] items-end gap-3">
            <div className="relative h-52 overflow-hidden rounded-2xl border-2 border-ink bg-sky shadow-sticker">
              <Doble pose="presenta" hero alt="El doble: un personaje dibujado que saluda" className="absolute top-2 left-[-3rem] w-[11.75rem] max-w-none" />
            </div>
            <p className="pb-1 text-ink/80">
              Una carpeta que instalás una vez en tu PC y que maneja Claude Code. Videos animados con tu propio personaje, sin grabarte y sin créditos por exportar.
            </p>
          </div>
          <div id="hero-cta" className="mt-6">
            <Cta offer={offer} id="hero" />
          </div>
        </section>

        {/* 2 · La prueba */}
        <section className="bg-ink py-12 text-white" aria-labelledby="prueba">
          <div className="mx-auto max-w-xl px-5">
            <SectionTitle id="prueba" eyebrow="La prueba" onDark>
              3 cuentas, un solo doble, <span className="text-sky">un mismo kit.</span>
            </SectionTitle>
            <p className="mb-6 text-sky">
              {hasReels
                ? 'Fútbol, marcas y terror. Tres temas que no se parecen en nada, hechos con el mismo personaje y la misma carpeta. Poné el sonido.'
                : 'Fútbol, marcas y terror. Tres temas que no se parecen en nada, con el mismo personaje y la misma carpeta. Las cuentas recién arrancan: entrá y miralas crecer.'}
            </p>
            <AccountsStrip />
            <p className="mt-6 border-l-4 border-mid pl-4 text-sky">
              Y el doble que se mueve en esta página no es un video: es un dibujo hecho con código, igual que el de los reels.
            </p>
          </div>
        </section>

        {/* 3 · El taxímetro */}
        <section className="mx-auto max-w-xl px-5 py-12" aria-labelledby="taximetro">
          <SectionTitle id="taximetro" eyebrow="Te suena">
            Son las once de la noche y el reel de mañana está a medio hacer.
          </SectionTitle>
          <Prose>
            <p>El guion en una pestaña. Los subtítulos en otra. El editor abierto, con la línea de tiempo llena de cortecitos.</p>
            <p>Movés un texto dos cuadros a la izquierda. Exportás. Ves el error de tipeo en el segundo 14. Exportás de nuevo.</p>
          </Prose>
          <div className="my-6 flex items-center gap-4 rounded-2xl border-2 border-ink bg-white p-4 shadow-sticker">
            <Doble pose="miedo" className="w-20 shrink-0" />
            <p className="font-display text-2xl leading-tight font-extrabold">Y aparece el cartel: te quedaste sin créditos.</p>
          </div>
          <Prose>
            <p>El plan de arriba sale USD 29.</p>
          </Prose>

          <h3 className="mt-8 mb-3 font-display text-2xl leading-tight font-extrabold">Hacé la cuenta que venís esquivando</h3>
          <ul className="grid gap-2">
            {[
              ['OpusClip Pro', 'USD 29 por mes'],
              ['HeyGen Creator', 'USD 29 por mes'],
              ['CapCut Pro', 'USD 19,99 por mes'],
            ].map(([app, cost]) => (
              <li key={app} className="flex items-baseline justify-between gap-3 border-b-2 border-neutral pb-2">
                <span className="font-semibold">{app}</span>
                <span className="font-display font-bold">{cost}</span>
              </li>
            ))}
          </ul>
          <Prose className="mt-5">
            <p>Con una sola, la tarjeta te debita entre $42.000 y $61.000 por mes al dólar tarjeta. Con las tres, unos $165.000.</p>
            <p className="font-bold">Todos los meses. Publiques o no.</p>
            <p>Y la plata no es lo peor. Lo peor es lo que el contador te hace en la cabeza. Empezás a cuidar los créditos. Probás menos ganchos. Descartás la idea rara porque “no vale gastar un render en eso”.</p>
            <p>Pagás una herramienta para publicar más y terminás publicando con miedo.</p>
            <p className="font-display text-2xl leading-tight font-extrabold text-ink">No te falta aprender a editar. Te sobra un taxímetro.</p>
          </Prose>
          <p className="mt-4 text-sm text-ink/60">Precios de lista y dólar tarjeta al {PRICES_AS_OF}. Chequealos: te lleva dos minutos.</p>
        </section>

        {/* 4 · El mecanismo */}
        <section className="bg-tint py-12" aria-labelledby="mecanismo">
          <div className="mx-auto max-w-xl px-5">
            <SectionTitle id="mecanismo" eyebrow="El truco">
              Por qué acá no hay créditos
            </SectionTitle>
            <Prose>
              <p>Las apps con créditos te cobran por video por una razón simple: el video se arma en sus servidores. Cada exportación les cuesta plata y te la cobran con ganancia.</p>
              <p>Mi Doble Animado cambia una sola cosa: dónde se arma el video.</p>
              <p className="font-display text-3xl leading-none font-extrabold text-ink">En tu PC.</p>
              <p>El render no pasa por el servidor de nadie. Por eso no hay nada que cobrarte cuando exportás.</p>
            </Prose>

            <h3 className="mt-10 mb-4 font-display text-2xl leading-tight font-extrabold">Cómo funciona</h3>
            <ol className="grid gap-3">
              <Step n={1}>Descomprimís la carpeta en tu PC.</Step>
              <Step n={2}>
                La abrís con Claude Code y corrés 3 comandos: <Cmd>/autopsia</Cmd>, <Cmd>/guion</Cmd> y <Cmd>/producir</Cmd>.
              </Step>
              <Step n={3}>Tu PC arma el video vertical. El .mp4 queda en una carpeta, listo para subir.</Step>
            </ol>
            <Prose className="mt-5">
              <p>Claude Code acá hace de operario. Sigue reglas que ya vienen escritas en el proyecto, así que el resultado no depende de que le pegues a las palabras justas en un prompt.</p>
            </Prose>

            <h3 className="mt-10 mb-3 font-display text-2xl leading-tight font-extrabold">“Seguro quedan robóticos”</h3>
            <Prose>
              <p>Es lo primero que ibas a pensar. Tiene sentido: los videos que odiás tienen voz de GPS e imágenes de cera porque una IA inventó cada cuadro.</p>
              <p>Acá ninguna IA dibuja nada. El video es animación armada con código, con tu texto y tu personaje.</p>
              <p>
                No te pido que me creas.{' '}
                {hasReels ? (
                  <Link href="#prueba" className="font-bold underline underline-offset-4">
                    Mirá los de arriba y decidí vos.
                  </Link>
                ) : (
                  <Link href="#prueba" className="font-bold underline underline-offset-4">
                    Entrá a las tres cuentas y decidí vos.
                  </Link>
                )}
              </p>
            </Prose>
          </div>
        </section>

        {/* 5 · Hacé tu cuenta */}
        <section className="mx-auto max-w-xl px-5 py-12" aria-labelledby="cuenta">
          <div className="flex items-end justify-between gap-3">
            <SectionTitle id="cuenta" eyebrow="Sin letra chica">
              Hacé tu cuenta, no la mía
            </SectionTitle>
            <Doble pose="piensa" className="mb-4 w-20 shrink-0" />
          </div>
          <div className="grid gap-4">
            <Card>
              <h3 className="font-display text-xl font-extrabold">Si ya pagás Claude</h3>
              <Prose className="mt-2">
                <p>Tu único gasto nuevo son {price}, una vez.</p>
                <p>Cada app de video que des de baja son entre $42.000 y $61.000 que dejan de debitarte por mes.</p>
              </Prose>
            </Card>
            <Card>
              <h3 className="font-display text-xl font-extrabold">Si todavía no pagás Claude</h3>
              <Prose className="mt-2">
                <p>Vas a pagar {price} una vez y USD 20 por mes de Claude: unos $42.000.</p>
                <p>Si hoy pagás dos apps o más, ahorrás desde el primer mes.</p>
                <p>Si hoy pagás una sola de USD 29, te quedan unos $19.000 de diferencia por mes.</p>
                <p>Si hoy pagás solo CapCut Pro, no ahorrás nada. Te sale lo mismo.</p>
              </Prose>
            </Card>
            <Card>
              <h3 className="font-display text-xl font-extrabold">Si hoy no pagás ninguna app</h3>
              <Prose className="mt-2">
                <p>Esto no te ahorra plata. Te ahorra las horas de edición. Decidí por eso y no por el precio.</p>
              </Prose>
            </Card>
          </div>
          <Prose className="mt-6">
            <p>
              <strong>Claude Code no es gratis.</strong> Necesita un plan pago de Anthropic: el Pro sale USD 20 por mes. Te lo digo acá para que no lo descubras después de pagar.
            </p>
            <p>En los tres casos: Mi Doble Animado no recorta podcasts ni arma avatares que hablan. Si pagás una app por eso, seguí pagándola.</p>
          </Prose>
        </section>

        {/* 6 · Qué hay adentro */}
        <section className="bg-tint py-12" aria-labelledby="adentro">
          <div className="mx-auto max-w-xl px-5">
            <SectionTitle id="adentro" eyebrow="Lo que comprás">
              Qué hay adentro de la carpeta
            </SectionTitle>
            <p className="mb-6 text-ink/80">No te voy a poner un “valor $300.000” tachado al lado de cada cosa. Es una carpeta y un PDF. Esto es lo que traen:</p>
            <ol className="grid gap-4">
              <Piece n={1} title="El proyecto completo, listo para descomprimir">
                No arrancás de una carpeta vacía ni de un tutorial de 40 minutos. Lo abrís y ya está armado.
              </Piece>
              <Piece n={2} title="Las reglas ya escritas para Claude Code">
                Un archivo que Claude lee antes de tocar nada. Vos no le explicás cómo se arma un video: ya lo sabe.
              </Piece>
              <Piece n={3} title="Los 3 comandos">
                <Cmd>/autopsia</Cmd>, <Cmd>/guion</Cmd> y <Cmd>/producir</Cmd>. Los copiás y los pegás.
              </Piece>
              <Piece n={4} title="La guía de instalación, paso a paso">
                Seguís los pasos en orden, una sola vez.
              </Piece>
              <Piece n={5} title="El método, en PDF">
                El método, explicado de corrido. Viene junto con la carpeta.
              </Piece>
            </ol>
            <p className="mt-6 text-ink/80">Apenas se acredita el pago, volvés a tu página de descarga y está todo ahí.</p>
          </div>
        </section>

        {/* 7 · Para quién sí y para quién no */}
        <section className="mx-auto max-w-xl px-5 py-12" aria-labelledby="para-quien">
          <SectionTitle id="para-quien" eyebrow="Antes de seguir">
            Para quién es y para quién no
          </SectionTitle>
          <Card>
            <div className="flex items-center gap-3">
              <Doble pose="pulgar" className="w-14 shrink-0" />
              <h3 className="font-display text-2xl font-extrabold">Comprá si:</h3>
            </div>
            <CheckList
              mark="✓"
              items={[
                'Ya usás Claude Code, o estás dispuesto a instalarlo y pagarlo.',
                'Tenés una PC.',
                'Querés publicar seguido y editar a mano es lo que te frena.',
                'Preferís ver cómo funciona algo por dentro antes que apretar un botón y rezar.',
                'Te bancás una instalación, una sola vez.',
              ]}
            />
          </Card>
          <div className="mt-5 rounded-2xl border-2 border-neutral bg-white p-5">
            <h3 className="font-display text-2xl font-extrabold">No compres si:</h3>
            <CheckList
              mark="✕"
              items={[
                'Querés hacer todo desde el celular. Esto corre en una computadora.',
                'No querés pagar Claude ni instalar nada. Sin eso no arranca y no hay forma de saltearlo.',
                'Buscás avatares que hablen o recortar videos largos. Para eso hay apps que lo hacen bien.',
                'Esperás que publique solo. Arma el video. Subirlo y tener algo para decir sigue siendo tu trabajo.',
                'Querés que un reel te haga viral. Eso no lo vende nadie que te diga la verdad.',
              ]}
            />
          </div>
          <p className="mt-6 text-ink/80">Si estás en la segunda lista, cerrá la pestaña. Prefiero perder la venta antes que tener a alguien enojado con un zip que no puede usar.</p>
        </section>

        {/* 8 · El precio */}
        <section id="precio" className="bg-ink py-12 text-white" aria-labelledby="precio-titulo">
          <div className="mx-auto max-w-xl px-5">
            <div className="flex items-end justify-between gap-3">
              <SectionTitle id="precio-titulo" eyebrow="El precio" onDark>
                {offer.launch ? (
                  <>
                    Hoy: <span className="text-sky">{LAUNCH}</span>
                  </>
                ) : (
                  <span className="text-sky">{price}</span>
                )}
              </SectionTitle>
              <div className="relative mb-6 size-20 shrink-0 overflow-hidden rounded-2xl border-2 border-sky bg-sky">
                <Doble pose="sorpresa" className="absolute top-1 left-1/2 w-[8.5rem] max-w-none -translate-x-1/2" />
              </div>
            </div>
            {offer.launch ? <p className="-mt-3 mb-4 text-xl text-sky">Después del acceso {LAUNCH_SLOTS}: {REGULAR}</p> : null}
            <p className="font-display text-xl font-bold">Pago único. En pesos. Por Mercado Pago.</p>

            {offer.launch ? (
              <>
                <h3 className="mt-8 mb-2 font-display text-2xl leading-tight font-extrabold">Por qué {LAUNCH_SLOTS} y por qué más barato</h3>
                <div className="grid gap-3 text-sky">
                  <p>Porque todavía no hay {LAUNCH_SLOTS} personas que te puedan decir que les funcionó.</p>
                  <p>Hoy lo único que tenés para decidir son los videos de las tres cuentas y esta página. Comprar entre los primeros es confiar antes que el resto, y eso vale $20.000 de diferencia.</p>
                  <p>Cuando se venda el acceso {LAUNCH_SLOTS}, pasa a {REGULAR}.</p>
                </div>
              </>
            ) : null}

            <h3 className="mt-8 mb-3 font-display text-2xl leading-tight font-extrabold">Qué pasa cuando pagás</h3>
            <ol className="grid gap-2 text-sky">
              {['Pagás en Mercado Pago.', 'Volvés solo a tu página de descarga apenas se acredita el pago.', 'Descomprimís, seguís la guía y corrés los 3 comandos.', 'Exportás tu primer video.'].map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="font-display font-extrabold text-mid">{i + 1}.</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <h3 className="mt-8 mb-2 font-display text-2xl leading-tight font-extrabold">La última cuenta</h3>
            <div className="grid gap-3 text-sky">
              <p>{price} es menos de lo que la tarjeta te debita por un solo mes de OpusClip Pro o de HeyGen Creator.</p>
              <p>La diferencia es que el mes que viene no te lo vuelven a debitar.</p>
            </div>

            <div className="mt-8" data-cta-zone>
              <Cta offer={offer} id="precio" onDark />
            </div>
          </div>
        </section>

        {/* 9 · Preguntas */}
        <section className="mx-auto max-w-xl px-5 py-12" aria-labelledby="preguntas">
          <div className="flex items-end justify-between gap-3">
            <SectionTitle id="preguntas" eyebrow="Lo que estás pensando">
              Preguntas
            </SectionTitle>
            <Doble pose="normal" className="mb-4 w-16 shrink-0" />
          </div>
          <div className="grid gap-3">
            <Faq q="¿Cuánto me sale de verdad? Porque Claude no es gratis.">
              <p>No, no es gratis. Mi Doble Animado sale {price} una sola vez. Claude Code necesita un plan pago: el Pro sale USD 20 por mes y se lo pagás a Anthropic, no a mí.</p>
              <p>Si ya lo tenés, no pagás nada más. Si no lo tenés, ese es tu costo mensual.</p>
              <p>Lo que no vas a pagar nunca es un crédito por exportar un video.</p>
              <p>Un detalle: si usás Claude Code con una API key en vez de un plan mensual, pagás por consumo y la cuenta cambia. Conviene con plan.</p>
            </Faq>
            <Faq q="Nunca abrí una terminal. ¿Voy a poder?">
              <p>Si podés seguir una receta, sí. Son 3 comandos que copiás y pegás, y están en la guía paso por paso. Después no escribís código: le hablás a Claude en castellano.</p>
              <p>La parte incómoda es la instalación, una sola vez.</p>
              <p>Si la idea de pegar un comando en una ventana negra te da rechazo de verdad, no lo compres.</p>
            </Faq>
            <Faq q="¿Se nota que están hechos con IA?">
              <p>{hasReels ? 'Mirá los de arriba y contestate vos.' : 'Entrá a las tres cuentas y contestate vos.'}</p>
              <p>No tienen ese aspecto porque ninguna IA genera la imagen. Es animación armada con código, con tu texto y tu personaje.</p>
              <p>Lo que sí puede pasar es que el primer intento no te guste. Se lo decís a Claude y lo vuelve a armar.</p>
            </Faq>
            <Faq q="Si usa herramientas gratuitas, ¿por qué no me lo armo yo?">
              <p>Podés. No hay ninguna pieza escondida.</p>
              <p>Lo que comprás es el tiempo: las horas de probar combinaciones hasta que el render dejó de romperse, ya hechas.</p>
              <p>Si te sobran esas horas y te divierte, armalo vos. Lo digo sin ironía.</p>
            </Faq>
            <Faq q="¿Y si no me anda en mi PC?">
              <p>Los requisitos exactos de PC van a estar en esta página antes de que se abra la venta. Si tu máquina no llega, no compres.</p>
            </Faq>
            <Faq q={`¿Lo de los ${LAUNCH_SLOTS} accesos es verdad o es el “últimos cupos” de siempre?`}>
              <p>Es verdad. El contador sale de los pagos aprobados, no de un número escrito a mano.</p>
              <p>Cuando llegue a {LAUNCH_SLOTS}, el botón pasa a decir {REGULAR}. No hay ninguna cuenta regresiva que se reinicia cuando recargás la página.</p>
            </Faq>
          </div>
        </section>

        {/* 10 · Última red: el que no compra deja el mail */}
        <section className="bg-tint py-12" aria-labelledby="final">
          <div className="mx-auto max-w-xl px-5" data-cta-zone>
            {offer.salesOpen ? (
              <>
                <SectionTitle id="final">¿Todavía no?</SectionTitle>
                <p className="mb-5 text-ink/80">Dejame tu mail y te aviso cuando haya novedades.</p>
                <LeadForm id="final" cta="Avisame" note="Un mail cuando haya algo nuevo. Nada más." />
              </>
            ) : (
              <>
                <SectionTitle id="final">Todavía no está a la venta.</SectionTitle>
                <p className="mb-5 text-ink/80">Estoy terminando la carpeta y el PDF. Dejame tu mail y sos de los primeros en enterarte cuando se abran los {LAUNCH_SLOTS} accesos a {LAUNCH}.</p>
                <LeadForm id="final" cta="Avisame cuando salga" note="Un mail cuando se abra la venta. Nada más." />
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="bg-ink px-5 pt-10 pb-28 text-sky">
        <div className="mx-auto grid max-w-xl gap-5">
          <Wordmark onDark />
          <p>¿Dudas antes o después de comprar? Mandá un mensaje por Instagram a cualquiera de las tres cuentas.</p>
          <ul className="grid gap-1">
            {ACCOUNTS.map((a) => (
              <li key={a.source}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">
                  {a.name} · {a.handle}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <Link href="/terminos" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Términos
            </Link>
            <Link href="/arrepentimiento" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Botón de arrepentimiento
            </Link>
            {offer.salesOpen ? (
              <Link href="/recuperar" className="inline-flex min-h-11 items-center underline underline-offset-4">
                Recuperar mi descarga
              </Link>
            ) : null}
            {contact ? (
              <a href={`mailto:${contact}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
                {contact}
              </a>
            ) : null}
          </div>
        </div>
      </footer>

      <StickyCta
        sublabel={offer.salesOpen ? 'Pago único' : 'Lanzamiento'}
        label={price}
        cta={offer.salesOpen ? 'Quiero mi doble' : 'Avisame'}
        href={offer.salesOpen ? '/comprar' : '#final'}
      />
    </>
  )
}

function TopBar({ offer }: { offer: Offer }) {
  let text: string
  if (!offer.salesOpen) text = `Lanzamiento: ${LAUNCH} en pesos, pago único, para los primeros ${LAUNCH_SLOTS} accesos. Después, ${REGULAR}.`
  else if (offer.launch) text = `Lanzamiento: ${LAUNCH} en pesos, pago único. Quedan ${offer.slotsLeft} de ${LAUNCH_SLOTS} accesos. Después, ${REGULAR}.`
  else text = `${formatArs(offer.priceCents)} en pesos, pago único, por Mercado Pago.`
  return <p className="bg-ink px-4 py-2 text-center text-sm leading-snug font-semibold text-sky">{text}</p>
}

/** El pedido de la pantalla: dejar el mail (ventas apagadas) o comprar (ventas prendidas). */
function Cta({ offer, id, onDark = false }: { offer: Offer; id: string; onDark?: boolean }) {
  const muted = onDark ? 'text-sky' : 'text-ink/70'
  if (!offer.salesOpen) {
    return (
      <div className="grid gap-3">
        <LeadForm id={id} cta="Avisame cuando salga" note="Todavía no está a la venta. Te escribo cuando se abra, nada más." onDark={onDark} />
        <p className={`text-sm font-semibold ${onDark ? 'text-white' : 'text-ink'}`}>{REQUIREMENT}</p>
      </div>
    )
  }
  return (
    <div className="grid gap-3">
      <ButtonLink href="/comprar" variant={onDark ? 'action-on-dark' : 'action'} className="w-full">
        Quiero mi doble por {formatArs(offer.priceCents)}
      </ButtonLink>
      <p className={`text-sm font-semibold ${onDark ? 'text-white' : 'text-ink'}`}>{REQUIREMENT}</p>
      <p className={`text-sm ${muted}`}>Una sola vez · En pesos, por Mercado Pago · Descarga inmediata</p>
      <p className={`text-xs ${muted}`}>
        Al comprar aceptás los{' '}
        <Link href="/terminos" className="underline underline-offset-2">
          términos
        </Link>
        .
      </p>
    </div>
  )
}

function Prose({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`grid gap-3 text-ink/80 ${className}`}>{children}</div>
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-4 rounded-2xl border-2 border-ink bg-white p-4 shadow-sticker-sm">
      <span className="font-display text-3xl leading-none font-extrabold text-mid">{n}</span>
      <span>{children}</span>
    </li>
  )
}

function Piece({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="rounded-2xl border-2 border-ink bg-white p-5 shadow-sticker-sm">
      <h3 className="font-display text-xl leading-tight font-extrabold">
        <span className="text-mid">{n}.</span> {title}
      </h3>
      <p className="mt-2 text-ink/80">{children}</p>
    </li>
  )
}

function Cmd({ children }: { children: ReactNode }) {
  return <code className="rounded-md border border-neutral bg-page px-1.5 py-0.5 font-mono text-[0.95em] font-semibold whitespace-nowrap text-ink">{children}</code>
}

function CheckList({ items, mark }: { items: string[]; mark: string }) {
  return (
    <ul className="mt-4 grid gap-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span className="font-display font-extrabold text-mid" aria-hidden="true">
            {mark}
          </span>
          <span className="text-ink/85">{item}</span>
        </li>
      ))}
    </ul>
  )
}

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl border-2 border-ink bg-white shadow-sticker-sm">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 font-display text-lg leading-tight font-bold">
        {q}
        <span className="shrink-0 text-2xl text-mid transition-transform group-open:rotate-45" aria-hidden="true">
          +
        </span>
      </summary>
      <div className="grid gap-3 px-5 pb-5 text-ink/80">{children}</div>
    </details>
  )
}
