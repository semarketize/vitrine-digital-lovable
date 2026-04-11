import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = [
  "https://vitrine-digital-lovable.lovable.app",
  "https://id-preview--46eb318c-b534-4257-8085-cbb88ea7eb4f.lovable.app",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : "";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Vary": "Origin",
  };
}

interface RankingRequest {
  productIds: string[];
  userContext: {
    viewHistory: string[];
    preferredCategories: string[];
    favoriteProducts: string[];
    cityName: string;
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    const { productIds, userContext }: RankingRequest = await req.json();

    // Security: Validate JWT to prevent unauthorized AI credit consumption
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      // Return original order for unauthenticated requests (no AI processing)
      return new Response(
        JSON.stringify({ rankedProductIds: productIds || [] }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !userData?.user) {
      // Return original order for invalid tokens (no AI processing)
      return new Response(
        JSON.stringify({ rankedProductIds: productIds || [] }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // Validate input
    if (!productIds || productIds.length === 0) {
      return new Response(
        JSON.stringify({ rankedProductIds: [] }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // If no user context, return original order
    const hasContext = 
      userContext.viewHistory.length > 0 || 
      userContext.preferredCategories.length > 0 || 
      userContext.favoriteProducts.length > 0;

    if (!hasContext) {
      return new Response(
        JSON.stringify({ rankedProductIds: productIds }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY not configured");
      return new Response(
        JSON.stringify({ rankedProductIds: productIds }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // Reuse supabase client from auth check for product queries

    // Fetch product details for ranking
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(`
        id,
        name,
        category_id,
        price,
        discount_price,
        discount_active,
        rating_average,
        rating_count,
        categories(name)
      `)
      .in("id", productIds)
      .limit(30);

    if (productsError || !products || products.length === 0) {
      console.error("Error fetching products:", productsError);
      return new Response(
        JSON.stringify({ rankedProductIds: productIds }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // Build product summaries for AI
    const productSummaries = products.map(p => ({
      id: p.id,
      name: p.name,
      category: (p.categories as any)?.name || "Sem categoria",
      price: p.discount_active && p.discount_price ? p.discount_price : p.price,
      hasDiscount: p.discount_active && p.discount_price,
      discountPercent: p.discount_active && p.discount_price && p.price 
        ? Math.round((1 - p.discount_price / p.price) * 100) 
        : 0,
      rating: p.rating_average || 0,
      reviews: p.rating_count || 0,
    }));

    // Fetch category names for preferred categories
    let preferredCategoryNames: string[] = [];
    if (userContext.preferredCategories.length > 0) {
      const { data: categories } = await supabase
        .from("marketplace_categories")
        .select("name")
        .in("id", userContext.preferredCategories);
      preferredCategoryNames = categories?.map(c => c.name) || [];
    }

    // Build the prompt
    const systemPrompt = `Você é um algoritmo de ranking de produtos de e-commerce.
Sua tarefa é ordenar uma lista de produtos por relevância para um usuário específico.
Analise os padrões e retorne os IDs ordenados do mais relevante ao menos relevante.

Critérios de ordenação (por prioridade):
1. Alinhamento com categorias de interesse do usuário
2. Similaridade com produtos visualizados recentemente
3. Produtos com boas avaliações (rating > 4)
4. Produtos em promoção relevantes
5. Diversidade - não colocar muitos produtos da mesma categoria juntos

Retorne APENAS os IDs dos produtos na ordem ideal, usando a função fornecida.`;

    const userPrompt = `Contexto do usuário:
- Categorias de interesse: ${preferredCategoryNames.length > 0 ? preferredCategoryNames.join(", ") : "Nenhuma definida"}
- Produtos visualizados recentemente: ${userContext.viewHistory.length} produtos
- Produtos favoritos: ${userContext.favoriteProducts.length} produtos

Produtos para ordenar:
${JSON.stringify(productSummaries, null, 2)}

Ordene estes ${productSummaries.length} produtos do mais relevante para o menos relevante.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "rank_products",
              description: "Retorna a lista de IDs de produtos ordenados por relevância",
              parameters: {
                type: "object",
                properties: {
                  rankedIds: {
                    type: "array",
                    items: { type: "string" },
                    description: "Lista de IDs de produtos ordenados do mais relevante ao menos relevante",
                  },
                },
                required: ["rankedIds"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "rank_products" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        console.warn("Rate limited, returning original order");
        return new Response(
          JSON.stringify({ rankedProductIds: productIds }),
          { status: 200, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        console.warn("Credits exhausted, returning original order");
        return new Response(
          JSON.stringify({ rankedProductIds: productIds }),
          { status: 200, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ rankedProductIds: productIds }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    const aiResponse = await response.json();
    
    // Extract ranked IDs from tool call
    const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.function?.name !== "rank_products") {
      console.error("No valid tool call in response");
      return new Response(
        JSON.stringify({ rankedProductIds: productIds }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    let rankedIds: string[];
    try {
      const args = JSON.parse(toolCall.function.arguments);
      rankedIds = args.rankedIds || [];
    } catch (e) {
      console.error("Error parsing tool call arguments:", e);
      return new Response(
        JSON.stringify({ rankedProductIds: productIds }),
        { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
      );
    }

    // Validate and fill missing IDs
    const validIds = rankedIds.filter(id => productIds.includes(id));
    const missingIds = productIds.filter(id => !validIds.includes(id));
    const finalRankedIds = [...validIds, ...missingIds];

    return new Response(
      JSON.stringify({ rankedProductIds: finalRankedIds }),
      { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in ai-smart-ranking:", error);
    // Always return original order on error
    const body = await req.clone().json().catch(() => ({}));
    return new Response(
      JSON.stringify({ rankedProductIds: body.productIds || [] }),
      { headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
});
