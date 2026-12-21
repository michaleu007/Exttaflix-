export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido" });
  }

  const { numero_favorito, nome_jogador, fim_contrato, numero_camisa } = req.body || {};

  if (!numero_favorito || !nome_jogador || !fim_contrato || !numero_camisa) {
    return res.status(400).json({ error: "Preencha todos os campos." });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  const mensagem = `⚽ NOVO JOGADOR

🔢 Número favorito: ${numero_favorito}
👤 Jogador: ${nome_jogador}
📅 Fim do contrato: ${fim_contrato}
👕 Número da camisa: ${numero_camisa}`;

  const resposta = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: mensagem })
  });

  if (!resposta.ok) {
    return res.status(502).json({ error: "Erro ao enviar mensagem." });
  }

  return res.status(200).json({ success: true });
}
