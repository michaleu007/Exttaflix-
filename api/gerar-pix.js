
const PLANOS = {
  INICIO: { nome: "Início", valor: 2000 },
  EXTRA: { nome: "Extra", valor: 4000 },
  MASTER: { nome: "Master", valor: 8000 },
  GIGA: { nome: "Giga", valor: 12000 }
};

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Método não permitido." });
  }

  try {
    const chave = process.env.LEEPAY_KEY;

    if (!chave) {
      return res.status(500).json({ error: "LEEPAY_KEY não configurada." });
    }

    const { plano, name, email } = req.body || {};
    const selecionado = PLANOS[String(plano || "").toUpperCase()];

    if (!selecionado) {
      return res.status(400).json({ error: "Plano inválido." });
    }

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Informe nome e e-mail válidos." });
    }

    const resposta = await fetch("https://leepay.com.br/v1/charges", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${chave}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amountCents: selecionado.valor,
        payerName: String(name).trim().slice(0, 40),
        description: `Plano ${selecionado.nome}`,
        method: "pix"
      })
    });

    const dados = await resposta.json();

    if (!resposta.ok) {
      return res.status(resposta.status).json({
        error: dados.error || "Erro ao gerar Pix."
      });
    }

    return res.status(200).json({
      id: dados.id,
      status: dados.status,
      amountCents: dados.amountCents,
      copyPaste: dados.copyPaste
    });

  } catch (error) {
    console.error("Erro LeePay:", error);
    return res.status(500).json({ error: "Erro interno ao gerar Pix." });
  }
};
