// /api/google — trae gasto e insights de Google Ads vía Windsor.ai.
// Credencial en variable de entorno de Vercel:
//   WINDSOR_API_KEY -> tu API key de windsor.ai (onboard.windsor.ai)
//
// Devuelve además:
//   campanias -> nombres de las campañas con actividad en el período
//   diario    -> gasto por día de los ÚLTIMOS 7 DÍAS (siempre, sin importar el preset)
//
// NOTA: requiere que la cuenta de Google Ads (794-363-7942) esté conectada
// en onboard.windsor.ai. Mientras no lo esté, devuelve todo en 0.

export default async function handler(req, res) {
  const KEY = process.env.WINDSOR_API_KEY;
  const preset = (req.query.preset || "last_30d").toLowerCase();

  if (!KEY) {
    return res.status(500).json({ error: "Falta WINDSOR_API_KEY en las variables de entorno." });
  }

  const base = `https://connectors.windsor.ai/google_ads?api_key=${KEY}`;

  // Totales del período, con nombre de campaña por fila.
  const fields = ["campaign", "spend", "impressions", "clicks", "conversions", "conversion_value"].join(",");
  const urlMain = `${base}&date_preset=${preset}&fields=${fields}`;

  // Gasto por día de los últimos 7 días.
  const urlDiario = `${base}&date_preset=last_7d&fields=date,spend`;

  try {
    const [rMain, rDia] = await Promise.all([fetch(urlMain), fetch(urlDiario)]);
    const jMain = await rMain.json();
    const jDia  = await rDia.json();

    const rows = Array.isArray(jMain.data) ? jMain.data : (Array.isArray(jMain) ? jMain : []);

    // Windsor devuelve filas (por fecha/campaña). Sumamos todo el período.
    const acc = { gasto: 0, impresiones: 0, clics: 0, ventas: 0, ingresos: 0 };
    const campanias = [];
    rows.forEach(row => {
      if (row.campaign && campanias.indexOf(row.campaign) === -1) campanias.push(row.campaign);
      acc.gasto       += Number(row.spend) || 0;
      acc.impresiones += Number(row.impressions) || 0;
      acc.clics       += Number(row.clicks) || 0;
      acc.ventas      += Number(row.conversions) || 0;
      acc.ingresos    += Number(row.conversion_value) || 0;
    });

    // Diario: puede venir más de una fila por fecha -> agrupamos por fecha.
    const rowsDia = Array.isArray(jDia.data) ? jDia.data : (Array.isArray(jDia) ? jDia : []);
    const porFecha = {};
    rowsDia.forEach(row => {
      const f = row.date;
      if (!f) return;
      porFecha[f] = (porFecha[f] || 0) + (Number(row.spend) || 0);
    });
    const diario = Object.keys(porFecha).sort().map(f => ({ fecha: f, gasto: porFecha[f] }));

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");
    return res.status(200).json({ medio: "Google Ads", ...acc, campanias, diario });
  } catch (e) {
    return res.status(500).json({ error: "Fallo al consultar Windsor/Google: " + e.message });
  }
}
