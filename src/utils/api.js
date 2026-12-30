export const callGemini = async (systemPrompt, userQuery, isJson = false) => {
  try {
    const response = await fetch('/api/v1/guru/chat/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        prompt: userQuery,
        system_instruction: systemPrompt,
        is_json: isJson,
      }),
    });
    const data = await response.json();
    if (response.ok && data.success) {
      return data.text;
    }
    throw new Error(data.error || data.text || 'Request failed');
  } catch (err) {
    throw err;
  }
};
