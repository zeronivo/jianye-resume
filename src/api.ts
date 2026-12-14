export async function api(path: string, data?: unknown) {
  const res = await fetch("/api/" + path, {
    method: data === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json", "X-Jianye": "1" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw Error((await res.json()).message || "请求失败");
  return path.startsWith("export/") ? res.blob() : res.json();
}
