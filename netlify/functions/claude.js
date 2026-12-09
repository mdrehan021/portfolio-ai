exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  const apiKey = process.env.GROQ_API_KEY || process.env.GROK_API_KEY;
  const models = ['openai/gpt-oss-120b', 'llama-3.1-8b-instant'];

  try {
    const { prompt } = JSON.parse(event.body);
    let lastError = 'Groq API failed';

    for (const model of models) {
      const payload = {
        model,
        messages: [{ role: 'user', content: prompt }]
      };

      if (model.startsWith('openai/gpt-oss')) {
        payload.max_completion_tokens = 4000;
        payload.reasoning_effort = 'low';
      } else {
        payload.max_tokens = 2000;
      }

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + apiKey
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      const text = data.choices && data.choices[0] && data.choices[0].message.content;

      if (res.ok && text) {
        return { statusCode: 200, headers, body: JSON.stringify({ text }) };
      }

      lastError = (data.error && data.error.message) || lastError;
    }

    return { statusCode: 500, headers, body: JSON.stringify({ error: lastError }) };

  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
