# Mi Doble Animado — brief de arranque

El método en PDF y una carpeta instalable para hacer videos animados con tu propio personaje, en tu PC, con Claude Code. Se vende por tres cuentas de Instagram y esta landing, con pago único por Mercado Pago. Este repo es solo la web: landing, cobro y descarga. El kit (ZIP y PDF) se arma en otro repo, la fábrica.

Fuente de verdad de las decisiones: `C:\Users\Lazar\Documents\github\fabrica de contenido\docs\negocios\` (`decisiones.md`, `mi-doble-animado.md` y `referencia-cafe-con-feli.md`). Si algo de acá contradice esos archivos, avisar; no elegir en silencio.

## Oferta (ya decidida, no cambiar sin preguntar)

- Promesa: "No salgas vos. Que salga tu doble".
- Producto: un ZIP (la carpeta) y un PDF (el método).
- Precio: $29.900 los primeros 30 accesos, después $49.900. El contador sale de las ventas reales, nunca inventado.
- Requisito a la vista, junto al botón: "Requiere PC y Claude Code (plan pago de Anthropic)".
- No se promete "$0 por video". Se promete "sin créditos por exportar".
- Devoluciones: no hay. No se muestra en la landing. Va solo en la página de términos, con una línea chica bajo el botón: "Al comprar aceptás los términos".

## Lo que Lazar pidió: una landing potente

No alcanza con una página prolija. Tiene que ser fuerte en varias cosas a la vez, y el plan tiene que decir cómo logra cada una:

- **Convencer**: texto de venta directa, con la promesa arriba, las objeciones contestadas y un solo pedido por pantalla.
- **Mostrar**: el producto se ve funcionando (reels reales de las tres cuentas, el doble en movimiento, cómo se hace un video), no se describe.
- **Probar**: las tres cuentas como prueba, con números reales y actuales. Las cuentas son nuevas: hoy no hay seguidores ni vistas que mostrar, así que la prueba arranca siendo los videos mismos. Nada inventado, ningún testimonio falso, ningún contador trucho.
- **Carácter**: el doble es el protagonista de la página. No tiene que parecer una plantilla.
- **Celular primero**: rápida y cómoda en 375 px, que es por donde entra casi todo el tráfico de Instagram.
- **No perder a nadie**: el que no compra deja el mail; cada visita queda marcada con la cuenta de la que vino.
- **Confianza al pagar**: se entiende qué se compra, qué se necesita y qué pasa después del pago.

## Qué se construye

1. Landing de una página, pensada para celular. Parte del copy de `docs/kit-estudio/landing-copy.md` de la fábrica, con tres cambios: "El Estudio" pasa a "Mi Doble Animado", salen los bloques de garantía y lo marcado `[COMPLETAR]` queda pendiente hasta que exista el kit.
2. Prueba en la landing: las tres cuentas, con la frase "3 cuentas, un solo doble, un mismo kit".
3. Mientras el kit no esté listo, el botón de compra está apagado y la landing junta mails de interesados. Se prende con una variable de entorno, sin tocar código.
4. Compra con Mercado Pago Checkout Pro. Vuelve a una página de descarga que confirma el pago contra la API de Mercado Pago.
5. Mail con el link de descarga. Cada descarga queda registrada con fecha.
6. Cada visita y cada venta guarda de qué cuenta vino: `?de=futbol`, `?de=marcas`, `?de=terror`.

## Técnica

- Next.js en Vercel (dominio de Vercel), Supabase para datos y para guardar el ZIP en un bucket privado, Mercado Pago Checkout Pro, Resend para los mails.
- El pago se da por bueno solo consultando la API de Mercado Pago. Nunca con el parámetro de la vuelta ni con el cuerpo del webhook.
- Base para el cobro: la otra landing, `C:\Users\Lazar\Documents\github\reel-al-toque\src` (solo lectura). Ya tiene el cobro por Mercado Pago adaptado a pedidos, el bloqueo de doble cobro y el aviso por mail. Es mejor punto de partida que el código de la fábrica (`src/modules/payments/`), que acredita un ledger de créditos que acá no existe.

## Material para leer (solo lectura, en la fábrica)

Todo bajo `C:\Users\Lazar\Documents\github\fabrica de contenido\`:

- `docs/negocios/mi-doble-animado.md` y `decisiones.md`: la oferta y lo ya decidido.
- `docs/negocios/referencia-cafe-con-feli.md`: la referencia. Se calca la estructura y se mejora; no se copian sus textos ni su diseño.
- `docs/kit-estudio/landing-copy.md`: el copy de base.
- `estudio/personajes/laza/`: el doble, de cuerpo entero, en 8 poses (SVG y PNG con fondo transparente) y el archivo que las genera.
- `estudio/cuentas/<cuenta>/perfil.md`: nombre, bio y colores de cada una de las tres cuentas.

## Estado del kit

El ZIP y el PDF todavía no existen. Por eso la landing sale primero con el botón de compra apagado y juntando mails. Los datos que dependen del kit (minutos de instalación, requisitos de PC, lista exacta de lo que trae) se dejan marcados como pendientes, sin inventarlos. Tampoco hay todavía reels publicados: se deja el lugar armado para ponerlos.

## Reglas

- Solo pnpm (`pnpm add -E`, `pnpm exec`, `pnpm dlx`). Nunca npm ni npx.
- TypeScript strict, sin `any`. Mutaciones con Server Actions; Route Handlers solo para webhook y auth. La base se toca solo desde el servidor.
- Todo el texto en es-AR con voseo. Precios en `$` ARS, guardados en centavos enteros.
- Hacia afuera no se dice "fábrica": se habla del personaje.
- Sin nombre ni datos fiscales de Lazar en la landing, el checkout, los mails o los términos.
- Secretos solo en `.env.local`. No leerlos, imprimirlos ni copiarlos.
- Precios, textos legales y cualquier tema de plata se le preguntan a Lazar.
- No se despliega ni se crea ninguna cuenta o proyecto (Supabase, Vercel, Resend) sin su OK.
- El repo en GitHub es público: avisarle a Lazar antes del primer push. No se commitea hasta que él lo pida.

## Sin definir todavía

- La estética de la landing. Proponer una que salga del personaje y mostrársela a Lazar antes de avanzar.
- El texto de la página de términos.
- La dirección pública de la landing (las tres bios la esperan).

## Lo que pone Lazar

- Credenciales de la aplicación de Mercado Pago, en `.env.local`.
- Las tres cuentas ya están creadas: `@datoygol.ar`, `@detrasdelamarca.ar` y `@noapagueslaluz.ar`.

## Cuándo está terminada

- Con el botón apagado: se puede dejar el mail y queda guardado con su `?de=`.
- Con el botón prendido: compra de prueba completa con usuarios de prueba de Mercado Pago, y la descarga solo se abre con un pago aprobado.
- Landing revisada en 375 px.
- `typecheck`, `lint` y tests en verde, con el comando y su salida a la vista.
