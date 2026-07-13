// /api/meta — trae gasto e insights reales de Meta (Graph API).
// Las credenciales viven en variables de entorno de Vercel, NUNCA en el código.
//   META_ACCESS_TOKEN  -> token de acceso de larga duración
//   META_AD_ACCOUNT_ID -> id de cuenta sin "act_" (ej: 955403087021946)
//
// Devuelve además:
//   campanias -> nombres de las campañas activas en el período (level=campaign)
//   diario    -> gasto por día de los ÚLTIMOS 7 DÍAS (siempre, sin importar el preset)

export default async function handler(req, res) {
  const TOKEN = process.env.META_ACCESS_TOKEN;
  const ACCT  = process.env.META_AD_ACCOUNT_ID;
  const preset = (req.query.preset || "last_30d").toLowerCase();

  if (!TOKEN || !ACCT) {
    return res.status(500).json({ error: "Faltan META_ACCESS_TOKEN o META_AD_ACCOUNT_ID en las variables de entorno." });
  }

  const base = `https://graph.facebook.com/v21.0/act_${ACCT}/insights`;

  // Totales del período, desglosados por campaña (para tener el nombre).
  const fields = ["campaign_name", "spend", "impressions", "clicks", "actions", "purchase_roas"].join(",");
  const urlMain = `${base}?fields=${fields}&date_preset=${preset}&level=campaign&access_token=${TOKEN}`;

  // Gasto diario de los últimos 7 días (time_increment=1 = una fila por día).
  const urlDiario = `${base}?fields=spend&date_preset=last_7d&time_increment=1&level=account&access_token=${TOKEN}`;

  try {
    const [rMain, rDia] = await Promise.all([fetch(urlMain), fetch(urlDiario)]);
    const jMain = await rMain.json();
    const jDia  = await rDia.json();
    if (jMain.error) return res.status(502).json({ error: "Meta: " + jMain.error.message });

    const acc = { gasto: 0, impresiones: 0, clics: 0, ventas: 0, ingresos: 0 };
    const campanias = [];
    (jMain.data || []).forEach(row => {
      if (row.campaign_name && campanias.indexOf(row.campaign_name) === -1) campanias.push(row.campaign_name);
      acc.gasto       += Number(row.spend) || 0;
      acc.impresiones += Number(row.impressions) || 0;
      acc.clics       += Number(row.clicks) || 0;
      // omni_purchase: cantidad de compras atribuidas
      if (Array.isArray(row.actions)) {
        const p = row.actions.find(a => a.action_type === "omni_purchase" || a.action_type === "purchase");
        if (p) acc.ventas += Number(p.value) || 0;
      }
      // valor de las compras (ingreso atribuido) = roas * gasto de esa campaña
      if (Array.isArray(row.purchase_roas) && row.purchase_roas[0]) {
        acc.ingresos += (Number(row.purchase_roas[0].value) || 0) * (Number(row.spend) || 0);
      }
    });

    const diario = (jDia.error ? [] : (jDia.data || []))
      .map(d => ({ fecha: d.date_start, gasto: Number(d.spend) || 0 }))
      .sort((a, b) => a.fecha < b.fecha ? -1 : 1);

    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate"); // cachea 1h
    return res.status(200).json({ medio: "Meta Ads", ...acc, campanias, diario });
  } catch (e) {
    return res.status(500).json({ error: "Fallo al consultar Meta: " + e.message });
  }
}
