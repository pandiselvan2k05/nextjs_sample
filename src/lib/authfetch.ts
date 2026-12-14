export async function authFetch(
  url: string,
  options: RequestInit = {}
) {
  const requestOptions = {
    ...options,
    credentials: "same-origin" as RequestCredentials,
  };

  let response = await fetch(url, requestOptions);

  if (response.status !== 401) return response;

  const refreshed = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
  });

  if (!refreshed.ok) {
    window.location.assign("/login");
    return response;
  }

  response = await fetch(url, requestOptions);

  if (response.status === 401) {
    window.location.assign("/login");
  }

  return response;
}
