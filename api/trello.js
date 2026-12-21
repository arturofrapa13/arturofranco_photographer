export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const { nombre, telefono, fecha, evento, personas, duracion, busca } = req.body || {};

  const TRELLO_KEY = process.env.TRELLO_KEY;
  const TRELLO_TOKEN = process.env.TRELLO_TOKEN;
  const TRELLO_LIST_ID = process.env.TRELLO_LIST_ID;

  if (!TRELLO_KEY || !TRELLO_TOKEN || !TRELLO_LIST_ID) {
    return res.status(500).json({ error: 'Faltan variables de entorno de Trello en Vercel' });
  }

  const cardName = `Cotización: ${evento || 'Evento'} — ${nombre || 'Cliente'}`;
  const cardDesc = [
    `**Cliente:** ${nombre || 'No indicado'}`,
    `**Teléfono / WhatsApp:** ${telefono || 'No indicado'}`,
    `**Fecha:** ${fecha || 'Por definir'}`,
    `**Tipo de evento:** ${evento || 'No indicado'}`,
    `**Cantidad de personas:** ${personas || 'No indicado'}`,
    `**Tiempo / duración:** ${duracion || 'No indicado'}`,
    `**¿Qué busca?:** ${busca || 'No indicado'}`
  ].join('\n');

  try {
    const url = new URL('https://api.trello.com/1/cards');
    url.searchParams.set('idList', TRELLO_LIST_ID);
    url.searchParams.set('key', TRELLO_KEY);
    url.searchParams.set('token', TRELLO_TOKEN);
    url.searchParams.set('name', cardName);
    url.searchParams.set('desc', cardDesc);

    const trelloRes = await fetch(url.toString(), { method: 'POST' });

    if (!trelloRes.ok) {
      const errorText = await trelloRes.text();
      return res.status(trelloRes.status).json({ error: errorText });
    }

    const card = await trelloRes.json();
    return res.status(200).json({ ok: true, id: card.id });
  } catch (err) {
    return res.status(500).json({ error: 'Error conectando con Trello' });
  }
}
