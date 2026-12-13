// In development, the Vite proxy in vite.config.ts handles mapping to the backend.
// In production, the environment variable VITE_API_URL should be set.
const BASE = (import.meta as any).env?.VITE_API_URL ? String((import.meta as any).env.VITE_API_URL).replace(/\/$/, "") : "";
const pendingGets = new Map<string, Promise<unknown>>();

function opts(method: string, body?: unknown): RequestInit {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  
  // Find the Supabase auth token in localStorage
  const supabaseTokenKey = Object.keys(localStorage).find(key => key.startsWith('sb-') && key.endsWith('-auth-token'));
  if (supabaseTokenKey) {
    try {
      const session = JSON.parse(localStorage.getItem(supabaseTokenKey) || '{}');
      if (session.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }
    } catch (e) {
      console.error('Failed to parse Supabase session', e);
    }
  }

  return {
    method,
    credentials: "include",
    headers,
    ...(body != null && { body: JSON.stringify(body) }),
  };
}

async function errFromRes(r: Response): Promise<string> {
  const text = await r.text();
  try {
    const j = JSON.parse(text) as { error?: string };
    if (typeof j?.error === "string") return j.error;
  } catch {}
  return r.status === 401 ? "Unauthorized" : text || "Request failed";
}

async function bodyFromRes<T>(r: Response): Promise<T> {
  const text = await r.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text);
  } catch {
    return text as unknown as T;
  }
}

export const api = {
  async get<T>(path: string): Promise<T> {
    const url = BASE + path;
    const options = opts("GET");
    const authorization = (options.headers as Record<string, string>).Authorization ?? "";
    const key = `${authorization} ${url}`;
    const pending = pendingGets.get(key) as Promise<T> | undefined;
    if (pending) return pending;

    const request = fetch(url, options)
      .then(async (r) => {
        if (!r.ok) throw new Error(await errFromRes(r));
        return bodyFromRes<T>(r);
      })
      .finally(() => pendingGets.delete(key));

    pendingGets.set(key, request);
    return request;
  },
  async post<T>(path: string, body?: unknown): Promise<T> {
    const r = await fetch(BASE + path, opts("POST", body));
    if (!r.ok) throw new Error(await errFromRes(r));
    return bodyFromRes<T>(r);
  },
  async patch<T>(path: string, body?: unknown): Promise<T> {
    const r = await fetch(BASE + path, opts("PATCH", body));
    if (!r.ok) throw new Error(await errFromRes(r));
    return bodyFromRes<T>(r);
  },
  async put<T>(path: string, body?: unknown): Promise<T> {
    const r = await fetch(BASE + path, opts("PUT", body));
    if (!r.ok) throw new Error(await errFromRes(r));
    return bodyFromRes<T>(r);
  },
  async delete<T>(path: string): Promise<T> {
    const r = await fetch(BASE + path, opts("DELETE"));
    if (!r.ok) throw new Error(await errFromRes(r));
    return bodyFromRes<T>(r);
  },
  async upload<T>(path: string, formData: FormData, method = "POST", onProgress?: (percent: number) => void): Promise<T> {
    const { Authorization } = opts(method).headers as Record<string, string>;
    const isFileManagerUpload = path === "/api/files/upload";
    if (onProgress || isFileManagerUpload) {
      return new Promise<T>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(method, BASE + path);
        xhr.withCredentials = true;
        if (Authorization) xhr.setRequestHeader("Authorization", Authorization);
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) onProgress?.(Math.floor(event.loaded * 100 / event.total));
        };
        xhr.upload.onload = () => onProgress?.(100);
        xhr.onerror = () => reject(new Error("Сүлжээний алдаа гарлаа."));
        xhr.onabort = () => reject(new Error("Файл хуулах үйлдэл цуцлагдлаа."));
        xhr.onload = () => {
          let body;
          try { body = JSON.parse(xhr.responseText); } catch { body = xhr.responseText; }
          if ((xhr.status >= 200 && xhr.status < 300) || (isFileManagerUpload && xhr.status === 422 && Array.isArray(body))) {
            resolve(body as T);
          } else {
            reject(new Error(body?.error || (
              xhr.status === 413 ? "Сонгосон файлуудын нийт хэмжээ серверийн хязгаараас хэтэрлээ."
                : `Файл хуулахад алдаа гарлаа (${xhr.status}).`
            )));
          }
        };
        xhr.send(formData);
      });
    }
    const r = await fetch(BASE + path, {
      method,
      credentials: "include",
      headers: Authorization ? { Authorization } : {},
      body: formData,
    });
    if (!r.ok) throw new Error(await errFromRes(r));
    return bodyFromRes<T>(r);
  },
};

export const getFileUrl = (url?: string): string => {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http')) return url;
  if (url.startsWith('/uploads/')) return BASE + url;
  return BASE + `/uploads/${url}`;
};
