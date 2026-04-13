import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: getCorsHeaders(req) });
  }

  try {
    // Validate JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Não autorizado" }), {
        status: 401,
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");

    // Try getClaims first, fallback to getUser
    let authenticated = false;
    try {
      const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
      if (!claimsError && claimsData?.claims) {
        authenticated = true;
      }
    } catch (e) {
      console.warn("getClaims failed, trying getUser fallback:", e);
    }

    if (!authenticated) {
      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData?.user) {
        console.error("Auth failed - getClaims and getUser both failed");
        return new Response(JSON.stringify({ error: "Não autorizado" }), {
          status: 401,
          headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
        });
      }
    }

    const { type, name, category, segment, city, briefing, target_audience, tone } = await req.json();

    if (!type || !name) {
      return new Response(JSON.stringify({ error: "Campos 'type' e 'name' são obrigatórios" }), {
        status: 400,
        headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY não configurada");
    }

    const toneMap: Record<string, string> = {
      profissional: "tom profissional e confiável",
      descontraido: "tom descontraído e amigável",
      luxo: "tom sofisticado e exclusivo",
      jovem: "tom jovem e dinâmico",
    };

    const toneInstruction = tone && toneMap[tone] ? ` Use ${toneMap[tone]}.` : "";
    const briefingPart = briefing ? ` Diferenciais: ${briefing}.` : "";
    const audiencePart = target_audience ? ` Público-alvo: ${target_audience}.` : "";

    let systemPrompt: string;
    let userPrompt: string;

    if (type === "product") {
      systemPrompt =
        "Você é um copywriter especialista em e-commerce brasileiro. Gere descrições de produtos curtas, persuasivas e otimizadas para venda online. Use linguagem natural e destaque benefícios. Escreva exatamente 2-3 frases com no máximo 250 caracteres. Responda APENAS com a descrição, sem aspas ou formatação extra.";
      userPrompt = `Gere uma descrição de venda para o produto "${name}"${category ? ` da categoria "${category}"` : ""}.${briefingPart}${audiencePart}${toneInstruction}`;
    } else {
      systemPrompt =
        "Você é um especialista em marketing digital para negócios locais brasileiros. Gere descrições profissionais e acolhedoras para perfis de empresas. Escreva exatamente 2-3 frases com no máximo 250 caracteres. Responda APENAS com a descrição, sem aspas ou formatação extra.";
      userPrompt = `Gere uma descrição profissional para a empresa "${name}"${segment ? ` do segmento "${segment}"` : ""}${city ? ` localizada em ${city}` : ""}.${briefingPart}${audiencePart}${toneInstruction}`;
    }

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
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Limite de requisições excedido. Tente novamente em alguns segundos." }),
          { status: 429, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Créditos de IA esgotados. Entre em contato com o suporte." }),
          { status: 402, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Erro ao gerar descrição");
    }

    const data = await response.json();
    const description = data.choices?.[0]?.message?.content?.trim();

    if (!description) {
      throw new Error("Resposta vazia da IA");
    }

    return new Response(JSON.stringify({ description }), {
      headers: { ...getCorsHeaders(req), "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-description error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Erro desconhecido" }),
      { status: 500, headers: { ...getCorsHeaders(req), "Content-Type": "application/json" } }
    );
  }
});
