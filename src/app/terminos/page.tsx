import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Wordmark } from '@/components/ui'
import { formatArs } from '@/lib/format'
import { LAUNCH_PRICE_CENTS, LAUNCH_SLOTS, PRODUCT_NAME, REGULAR_PRICE_CENTS } from '@/lib/products'
import { ACCOUNTS, REQUIREMENT } from '@/lib/site'

export const metadata: Metadata = { title: 'Términos y privacidad — Mi Doble Animado' }

// BORRADOR (2026-12-02) propuesto por Claude a pedido de Lazar. Los textos legales los aprueba Lazar
// (BRIEF): no prender SALES_OPEN hasta que confirme este texto y complete lo que está entre [corchetes].
const UPDATED = '2 de diciembre de 2026'
const SELLER = '[nombre o razón social y CUIT de quien vende]'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-2xl font-extrabold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 text-ink/80">{children}</div>
    </section>
  )
}

export default function TermsPage() {
  const handles = ACCOUNTS.map((a) => a.handle).join(', ')
  return (
    <main className="mx-auto max-w-xl px-5 py-12 leading-relaxed">
      <Wordmark />
      <h1 className="mt-8 font-display text-4xl font-extrabold tracking-tight">Términos y privacidad</h1>
      <p className="mt-2 text-sm text-ink/60">Última actualización: {UPDATED}</p>
      <p className="mt-6 text-ink/80">
        Esto es lo que comprás, cómo lo recibís y qué podés hacer con él. Está escrito para que se entienda. Si algo no
        queda claro, preguntá antes de pagar.
      </p>

      <Section title="1. Qué comprás">
        <p>
          {PRODUCT_NAME} es un kit digital descargable: una carpeta instalable (ZIP) y un método en PDF para armar videos
          animados con un personaje propio usando Claude Code.
        </p>
        <p>
          <strong>{REQUIREMENT}.</strong> El kit no incluye Claude Code,
          ni la suscripción de Anthropic, ni ninguna otra herramienta o servicio de terceros. Esos los contratás vos, con
          sus propias condiciones y precios, que pueden cambiar sin que dependa de nosotros.
        </p>
        <p>
          No prometemos resultados: cuántas vistas, seguidores o ventas consigas depende de tu contenido, de tu constancia
          y de las plataformas. Las cuentas que mostramos son ejemplos reales, no una garantía.
        </p>
      </Section>

      <Section title="2. Precio y pago">
        <p>
          Es un pago único en pesos argentinos, sin suscripción. Los primeros {LAUNCH_SLOTS} accesos cuestan{' '}
          {formatArs(LAUNCH_PRICE_CENTS)}; después, {formatArs(REGULAR_PRICE_CENTS)}. El precio que pagás es el que se te
          muestra al iniciar la compra, aunque mientras tanto cambie.
        </p>
        <p>
          El cobro lo procesa Mercado Pago. Nunca vemos ni guardamos los datos de tu tarjeta o de tu cuenta de Mercado
          Pago.
        </p>
      </Section>

      <Section title="3. Entrega">
        <p>
          Apenas Mercado Pago acredita el pago, se abre tu página de descarga, con un link único y personal. Desde ahí
          bajás el ZIP y el PDF las veces que quieras. Cada descarga queda registrada con fecha y hora.
        </p>
        <p>
          Si perdés el link, lo recuperás en <Link href="/recuperar" className="underline underline-offset-2">Recuperar mi
          descarga</Link> con el mail que usaste al comprar y el número de operación del comprobante de Mercado Pago.
        </p>
      </Section>

      <Section title="4. Qué podés hacer con el kit">
        <p>
          Comprás una licencia personal: podés usar el kit para tus propias cuentas y proyectos, todas las veces que
          quieras. Los videos que hagas con él son tuyos.
        </p>
        <p>
          No podés revender, compartir, regalar ni publicar el ZIP, el PDF o partes de ellos, ni usarlos para armar un
          producto parecido para vender. Cada persona que lo use necesita su propio acceso.
        </p>
        <p>[A definir: si una agencia o equipo puede usar un solo acceso para varios clientes o personas.]</p>
      </Section>

      <Section title="5. Arrepentimiento y devoluciones">
        <p>
          Tenés 10 días corridos desde la compra para arrepentirte, <strong>siempre que no hayas descargado el kit</strong>.
          Por ser contenido digital que se descarga para uso permanente, una vez descargado no aplica el derecho de
          arrepentimiento (artículo 1116 del Código Civil y Comercial).
        </p>
        <p>
          Para arrepentirte, escribinos por mensaje de Instagram con tu mail y el número de operación. Si no hubo descargas,
          te devolvemos el total por Mercado Pago y se cierra tu acceso.
        </p>
        <p>
          Si Mercado Pago te cobró dos veces o un monto distinto del que figuraba, te devolvemos la diferencia sin que
          tengas que pedirlo.
        </p>
        <p>
          Si el kit no funciona en una PC que cumple los requisitos, escribinos: lo resolvemos y, si no podemos, te
          devolvemos el pago.
        </p>
      </Section>

      <Section title="6. Tus datos">
        <p>
          Guardamos tu mail, de qué cuenta de Instagram llegaste y los datos de tu compra (monto, fecha, número de
          operación y descargas). Los usamos solo para entregarte el kit, ayudarte a recuperarlo, avisarte cuando abra la
          venta si dejaste tu mail y resolver reclamos. No los vendemos ni los compartimos, salvo con Mercado Pago para
          cobrar y con los servicios donde se aloja la página y la base de datos.
        </p>
        <p>
          Podés pedir ver, corregir o borrar tus datos cuando quieras, por mensaje de Instagram. Si dejaste tu mail para el
          aviso, también podés pedir que dejemos de escribirte.
        </p>
        <p className="text-sm">
          La Agencia de Acceso a la Información Pública, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la
          atribución de atender las denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por
          incumplimiento de las normas vigentes en materia de protección de datos personales.
        </p>
      </Section>

      <Section title="7. Quién vende y cómo contactarnos">
        <p>Vende: {SELLER}.</p>
        <p>Contacto: por mensaje de Instagram a {handles}.</p>
        <p>
          Estos términos se rigen por las leyes de la República Argentina. Si cambian, la versión nueva no afecta compras
          ya hechas.
        </p>
        <p>
          Defensa de las y los consumidores. Para reclamos{' '}
          <a
            href="https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario"
            className="underline underline-offset-2"
            target="_blank"
            rel="noopener noreferrer"
          >
            ingresá acá
          </a>
          .
        </p>
      </Section>
    </main>
  )
}
