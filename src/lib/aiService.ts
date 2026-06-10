import { supabase } from './supabase';

export interface IaConfig {
  provider: string;
  model: string;
  apiKey: string;
  chunkSize: number;
  overlap: number;
  syncFrequency: string;
  promptChatbox: string;
  promptEvaluacion: string;
}

export const getIaConfig = (): IaConfig => {
  const stored = localStorage.getItem('gestor_documental_ia_config');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      console.error('Error parsing IA config, using defaults', e);
    }
  }
  return {
    provider: 'google',
    model: 'gemini-1.5-flash',
    apiKey: '',
    chunkSize: 500,
    overlap: 50,
    syncFrequency: 'aprobacion',
    promptChatbox: 'Eres un asesor clínico y de auditoría interna de la IPS. Tu tono debe ser riguroso y profesional. Limita tus respuestas a información documentada en nuestro listado maestro. Sigue estrictamente los estándares de la norma ISO 9001:2015.',
    promptEvaluacion: 'Evalúa la estructura formal de este borrador de documento...',
  };
};

/**
 * Generates an embedding vector for a given text based on the provider
 */
export async function generateEmbedding(text: string, config: IaConfig): Promise<number[]> {
  if (!config.apiKey) {
    throw new Error('API Key de IA no configurada en la Configuración Global.');
  }

  if (config.provider === 'openai') {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Error de OpenAI: ${response.statusText}`);
    }

    const result = await response.json();
    return result.data[0].embedding;
  } 
  
  if (config.provider === 'google') {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${config.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'models/text-embedding-004',
          content: {
            parts: [{ text: text }]
          }
        })
      }
    );

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Error de Google Gemini: ${response.statusText}`);
    }

    const result = await response.json();
    return result.embedding.values;
  }

  throw new Error(`Proveedor de embeddings no soportado: ${config.provider}`);
}

/**
 * Generates an LLM answer using RAG context and the user query
 */
export async function generateAnswer(
  promptSystem: string,
  context: string,
  userQuery: string,
  config: IaConfig
): Promise<string> {
  if (!config.apiKey) {
    throw new Error('API Key de IA no configurada en la Configuración Global.');
  }

  if (config.provider === 'openai') {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
      },
      body: JSON.stringify({
        model: config.model || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: promptSystem },
          { role: 'user', content: `Contexto de documentos relevantes indexados:\n${context}\n\nPregunta de usuario: ${userQuery}` }
        ],
        temperature: 0.2
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Error de OpenAI: ${response.statusText}`);
    }

    const result = await response.json();
    return result.choices[0].message.content;
  } 
  
  if (config.provider === 'google') {
    const modelName = config.model || 'gemini-1.5-flash';
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${config.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: promptSystem }]
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: `Contexto de documentos relevantes indexados:\n${context}\n\nPregunta de usuario: ${userQuery}` }]
            }
          ],
          generationConfig: {
            temperature: 0.2
          }
        })
      }
    );

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Error de Google Gemini: ${response.statusText}`);
    }

    const result = await response.json();
    return result.candidates[0].content.parts[0].text;
  }

  if (config.provider === 'anthropic') {
    // Anthropic Claude fallback / browser direct call attempt (usually requires CORS bypass or proxy, but provided for compatibility)
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: config.model || 'claude-3-5-sonnet-20240620',
        max_tokens: 1024,
        system: promptSystem,
        messages: [
          { role: 'user', content: `Contexto de documentos relevantes indexados:\n${context}\n\nPregunta de usuario: ${userQuery}` }
        ]
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error?.message || `Error de Anthropic: ${response.statusText}`);
    }

    const result = await response.json();
    return result.content[0].text;
  }

  throw new Error(`Proveedor de LLM no soportado: ${config.provider}`);
}

/**
 * Performs similarity search in Supabase using the match_document_sections RPC
 */
export async function searchVectorStore(
  query: string,
  config: IaConfig,
  matchCount = 5,
  matchThreshold = 0.3
): Promise<Array<{ documento_id: string; content: string; similarity: number }>> {
  const embedding = await generateEmbedding(query, config);

  const { data, error } = await supabase.rpc('match_document_sections', {
    query_embedding: embedding,
    match_threshold: matchThreshold,
    match_count: matchCount
  });

  if (error) {
    throw error;
  }

  return data || [];
}
