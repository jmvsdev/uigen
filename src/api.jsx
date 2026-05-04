window.API = {
  _fetch: async (url, opts = {}) => {
    const token = localStorage.getItem('crm_token');
    const res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...opts.headers,
      },
      ...opts,
    });
    if (res.status === 401) {
      localStorage.removeItem('crm_token');
      localStorage.removeItem('crm_user');
      window.location.reload();
      return;
    }
    if (!res.ok) {
      const msg = await res.text().catch(() => res.statusText);
      throw new Error(`API ${opts.method || 'GET'} ${url} → ${res.status}: ${msg}`);
    }
    return res.json();
  },
  get:    (url)          => window.API._fetch(url),
  post:   (url, body)    => window.API._fetch(url, { method: 'POST',   body: JSON.stringify(body) }),
  put:    (url, body)    => window.API._fetch(url, { method: 'PUT',    body: JSON.stringify(body) }),
  delete: (url)          => window.API._fetch(url, { method: 'DELETE' }),
};
