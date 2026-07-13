# Panel de control · Yuwa / Head Spa Systems

Tablero de marketing con gasto, ventas, ROAS y estado de resultados.
Trae datos **en vivo** de Meta (Graph API) y Google Ads (vía Windsor.ai),
con backend seguro: las claves viven en variables de entorno de Vercel,
nunca en el código ni en el navegador.

Los datos se cachean 1 hora (suficiente para "cada algunas horas").

## Estructura

```
panel-yuwa/
├── index.html        → el panel (frontend)
├── api/
│   ├── meta.js        → trae datos de Meta
│   └── google.js      → trae datos de Google Ads (Windsor)
├── vercel.json
├── package.json
├── .env.example       → nombres de las variables (sin valores)
└── .gitignore
```

## Qué vas a necesitar (las 3 claves)

1. **META_ACCESS_TOKEN** — token de acceso de larga duración de Meta.
   Se genera en developers.facebook.com → tu app → Graph API Explorer
   → permisos `ads_read`. Luego extendelo a "long-lived" (60 días) o usá
   un System User token (no expira) desde Business Settings.
2. **META_AD_ACCOUNT_ID** — ya lo tenés: `955403087021946` (cuenta HSS).
3. **WINDSOR_API_KEY** — en onboard.windsor.ai → API key. Asegurate de que
   tu cuenta de Google Ads (794-363-7942) esté conectada en Windsor.

## Pasos para publicarlo

1. Creá un repo en GitHub (ej. `mgarello-cmd/panel-yuwa`) y subí estos archivos.
2. En vercel.com → **Add New Project** → importá el repo. No requiere build.
3. En **Settings → Environment Variables**, cargá las 3 variables de arriba
   con sus valores reales. (Mirá `.env.example` para los nombres exactos.)
4. **Deploy.** En ~1 minuto tenés la URL.

## IMPORTANTE — seguridad

- El panel tiene datos sensibles del negocio. **Protegelo:** activá
  *Vercel Authentication* (Settings → Deployment Protection) o ponele
  contraseña. No lo dejes en una URL pública abierta.
- Nunca pongas las claves en el HTML ni las subas al repo. Solo en las
  Environment Variables de Vercel.

## Carga manual que queda

- **Orgánico (Hotmart):** Hotmart no entra por Windsor, así que las ventas
  orgánicas se cargan a mano en `index.html`, en `ORGANICO_POR_PERIODO`.
  Confirmá los montos reales en tu panel de Hotmart.
- **Comisión:** el `TARIFA_HOTMART_PCT` (hoy 10%) también está en `index.html`.

## Probarlo local (opcional)

```
npm i -g vercel
vercel dev
```
Te pide las variables y levanta todo en localhost con los endpoints funcionando.
