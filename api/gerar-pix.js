
const PLANOS = {
  INICIO: { nome: "INÍCIO", valor: 2000 },
  EXTRA: { nome: "EXTRA", valor: 4000 },
  MASTER: { nome: "MASTER", valor: 8000 },
  GIGA: { nome: "GIGA", valor: 12000 },
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Método não permitido. Use POST.",
    });
  }

  const chave = process.env.LEEPAY_KEY;

  if (!chave) {
    return res.status(500).json({
      error: "A chave da Lee Pay não está configurada.",
    });
  }

  try {
    const { plano, name, email } = req.body || {};

    const planoNormalizado = String(plano || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toUpperCase();

    const selecionado = PLANOS[planoNormalizado];

    if (!selecionado) {
      return res.status(400).json({
        error: "Plano inválido ou não informado.",
      });
    }

    const nome = String(name || "").trim();
    const emailNormalizado = String(email || "").trim();

    if (!nome || !emailNormalizado) {
      return res.status(400).json({
        error: "Informe seu nome e e-mail.",
      });
    }

    const resposta = await fetch(
      "https://leepay.com.br/v1/charges",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${chave}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amountCents: selecionado.valor,
          payerName: nome,
          description: `Plano ${selecionado.nome}`,
          method: "pix",
        }),
      }
    );

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      return res.status(resposta.status).json({
        error:
          dados?.message ||
          dados?.error ||
          "Erro ao gerar cobrança Pix.",
      });
    }

    return res.status(200).json({
      id: dados.id,
      status: dados.status,
      amountCents: selecionado.valor,
      copyPaste: dados.copyPaste,
    });

  } catch (erro) {
    console.error("Erro ao gerar Pix:", erro);

    return res.status(500).json({
      error: "Erro interno ao gerar o Pix.",
    });
  }
}
