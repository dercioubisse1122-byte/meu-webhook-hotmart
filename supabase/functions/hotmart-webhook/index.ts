import { serve } from "https://deno.land"
import { createClient } from 'https://esm.sh'

serve(async (req) => {
  try {
    // 1. Validar se o método é POST
    if (req.method !== 'POST') {
      return new Response('Método não permitido', { status: 405 })
    }

    const payload = await req.json()
    
    // 2. Segurança: Token que defines na Hotmart e no Supabase (Hottok)
    const hotmartToken = Deno.env.get('HOTMART_WEBHOOK_TOKEN')
    if (payload.hottok !== hotmartToken) {
      return new Response('Não autorizado: Token inválido', { status: 401 })
    }

    // 3. Inicializar cliente Supabase
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 4. Capturar dados da venda
    const { event, data } = payload
    
    // Se a compra for aprovada, insere na tabela 'vendas'
    if (event === 'PURCHASE_APPROVED') {
      const { error } = await supabase
        .from('vendas')
        .insert({
          email_cliente: data.buyer.email,
          produto_id: data.product.id,
          status: 'aprovado',
          valor: data.purchase.full_price.value,
          transacao_id: data.purchase.transaction
        })

      if (error) throw error
    }

    return new Response(JSON.stringify({ message: 'Recebido com sucesso!' }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})
