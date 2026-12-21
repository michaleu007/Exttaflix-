
const PLANOS = {
  unico: { nome: "Único", valor: 2000 },
  extra: { nome: "Extra", valor: 4000 },
  master: { nome: "Master", valor: 8000 },
  giga: { nome: "Giga", valor: 12000 }
};

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Método não permitido."
    });
  }

  try {
    const chave = process.env.LEEPAY_KEY;

    if (!chave) {
      return res.status(500).json({
        error: "Chave da LeePay não configurada."
      });
    }

    const { plano, payerName } = req.body || {};
    const selecionado = PLANOS[plano];

    if (!selecionado) {
      return res.status(400).json({
        error: "Plano inválido."
      });
    }

    const resposta = await fetch(
      "https://leepay.com.br/v1/charges",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${chave}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          amountCents: selecionado.valor,
          payerName: typeof payerName === "string"
            ? payerName.trim().slice(0, 40)
            : undefined,
          description: `Plano ${selecionado.nome}`,
          method: "pix"
        })
      }
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
      console.error("Erro LeePay:", dados);

      return res.status(resposta.status).json({
        error: dados.error || "Não foi possível gerar o Pix."
      });
    }

    return res.status(200).json({
      id: dados.id,
      status: dados.status,
      amountCents: dados.amountCents,
      copyPaste: dados.copyPaste
    });

  } catch (error) {
    console.error("Erro ao gerar Pix:", error);

    return res.status(500).json({
      error: "Erro interno ao gerar o Pix."
    });
  }
};
