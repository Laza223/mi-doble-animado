# Pendientes

Lo que falta para cerrar la landing. Nada de esto se inventó: lo que no está, no se muestra.

## Antes de prender el botón de compra (`SALES_OPEN=true`)

| Qué | De quién depende | Dónde entra |
|---|---|---|
| Texto de términos (incluye "sin devoluciones") | Lazar | `src/app/terminos/page.tsx` |
| Credenciales de Mercado Pago (`MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`) y compra con usuarios de prueba | Lazar las carga en `.env.local` (la aplicación se crea en la cuenta que cobra, ver abajo) | `.env.example` lista las variables |
| Aplicación de Mercado Pago (Checkout Pro, **API de Orders**): creada, id 2024660519500103 | — | developers.mercadopago.com > Tus integraciones |
| Webhook de Mercado Pago: se configura recién con la dirección pública (`<dominio>/api/webhooks/mercadopago`, evento **Order (Mercado Pago)**) | Al desplegar | Panel de la aplicación > Webhooks |
| Probar con credenciales de prueba que MP acepte `not_allowed_types: ticket, atm, bank_transfer` y que la vuelta llegue a `/descarga/<token>` | Con credenciales | `src/server/payments/mp-gateway.ts` |
| Credenciales de producción: piden rubro, sitio web y un reCAPTCHA | Lazar, al desplegar | Panel de la aplicación > Producción |
| Mail con el link: **apagado hasta tener dominio** (decisión de Lazar, 2026-12-02). Mientras tanto el comprador vuelve solo a su descarga y, si la pierde, la recupera en `/recuperar` con su mail y el número de operación del comprobante de Mercado Pago | Lazar, cuando compre un dominio | `RESEND_API_KEY`, `MAIL_FROM` |
| Contacto: por mensaje de Instagram a las tres cuentas (pie y página de descarga). Un mail es opcional | — | `CONTACT_EMAIL` (si se carga, aparece en el pie) |
| Mail donde llegan los avisos de doble cobro o monto distinto | Lazar | `OPERATOR_EMAIL` |
| Subir el ZIP y el PDF al bucket privado `kit` | Kit | Nombres en `src/server/kit.ts`: `mi-doble-animado.zip` y `mi-doble-animado-metodo.pdf` |
| Tamaño del ZIP: el plan gratis de Supabase corta en 50 MB por archivo | Kit / Lazar | Si pesa más: plan pago de Supabase u otro lugar para el archivo |
| Base: Supabase gratis `mi-doble-animado` (São Paulo) en la cuenta de la pareja de Lazar, con tablas, permisos y bucket `kit` cargados. Web: proyecto `mi-doble-animado` en el Vercel Pro de Lazar (funciones en São Paulo, `vercel.json`) | — | Variables ya cargadas: `APP_URL`, `SALES_OPEN=false`, `PAYMENT_GATEWAY`, `SUPABASE_URL` |
| Variables secretas en Vercel: `SUPABASE_SECRET_KEY` (Supabase > Project Settings > API Keys), `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | Lazar las pega | Vercel > mi-doble-animado > Settings > Environment Variables |
| Medios de pago: quedó igual que Reel al Toque (solo al instante, sin efectivo ni transferencia) | Lazar confirma | `src/server/payments/mp-gateway.ts` |

## Datos del kit que la página no dice todavía

Cada uno tiene su lugar en `src/app/page.tsx`. Hoy el texto esquiva el dato en vez de inventarlo.

| Dato | Sección |
|---|---|
| **Cómo consigue el comprador su propio personaje.** La promesa es "tu doble" y la lista de lo que trae el ZIP no lo dice | Hero, "Qué hay adentro", preguntas |
| Qué hace cada comando (`/autopsia`, `/guion`, `/producir`) | "Cómo funciona", "Qué hay adentro" (pieza 3) |
| Minutos de instalación y en qué sistema (Windows, Mac) | "Qué hay adentro" (pieza 4), "Para quién", pregunta 2 |
| Requisitos mínimos de PC | "Para quién", pregunta 5 (hoy dice "van a estar antes de que se abra la venta": **cambiar antes de vender**) |
| Con qué plan de Claude se probó y cuántos videos por día salen | Pregunta 1 |
| Minutos de la idea al .mp4 | Hero o "Cómo funciona" |
| Horas reales que llevó armarlo | Pregunta 4 |
| 2 o 3 reglas textuales del archivo de reglas | "Qué hay adentro" (pieza 2) |
| Qué trae el PDF | "Qué hay adentro" (pieza 5) |
| Si las agencias de más de 3 personas necesitan su licencia de Remotion | "Para quién no" |

## Supuestos del copy de base que hay que confirmar

El copy de la fábrica los marca como supuestos. La página los afirma:

1. Ninguna imagen del video la genera una IA: es animación armada con código.
2. El kit entrega un .mp4 vertical terminado, sin pasar por otro editor.
3. El kit no recorta videos largos ni hace avatares.

Saqué la promesa de "audio real": el copy de base avisa que los sonidos de Epidemic no se pueden redistribuir y todavía no está definido de dónde saca el audio el comprador.

## La prueba (crece sola)

Todo se carga en `src/content/reels.ts`, que explica el paso a paso:

- Reels de las tres cuentas (video, portada y link). Hoy cada tarjeta dice "Primer video en camino".
- Números de cada cuenta, con la fecha en que se miraron.
- Grabación de pantalla sin cortes y el reel que salió mal: todavía no tienen componente; se suma cuando exista el material.

## Antes de publicar

- Los precios en dólares de OpusClip, HeyGen y CapCut y el dólar tarjeta son del 30/11/2026 (`PRICES_AS_OF` en `src/app/page.tsx`). Los de OpusClip y CapCut salen de sitios de terceros: chequearlos con una cuenta argentina antes de publicarlos con nombre.
- La dirección pública de la landing: las tres bios la esperan (`<dominio>/?de=futbol`, `?de=marcas`, `?de=terror`).
- El repo en GitHub es público: avisar a Lazar antes del primer push.
- Las dos landings (esta y Reel al Toque) comparten la letra de los títulos y el estilo "figurita". Si conviene que se distingan más, es un cambio de tipografía.

## Cosas chicas, sin hacer

- Avisarles a los interesados cuando se abra la venta: los mails quedan en la tabla `leads`; el envío no está armado.
- Una visita se anota una vez por pestaña. Si alguien entra sin `?de=` y después vuelve con `?de=` en la misma pestaña, cuenta como directa (el mail y la compra sí guardan la cuenta correcta).
- No hay tope de pedidos por minuto en el formulario de mail ni en el de visitas (solo un campo trampa para bots).
- Dos compras simultáneas sobre el acceso número 30 pueden entrar las dos a precio de lanzamiento.

## Supabase gratis: la pausa

Supabase pausa un proyecto gratis si pasa 7 días casi sin uso, y avisa por mail una semana antes. Se reactiva desde el panel sin perder datos. Con la página recibiendo visitas (cada visita escribe en la base) no se pausa. Si alguna vez las cuentas frenan una semana, alcanza con entrar al panel y tocar "Restore".
