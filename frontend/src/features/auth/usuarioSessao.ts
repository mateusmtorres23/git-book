export function lerIdUsuario(token: string): string | null {
  const payload = token.split('.')[1];
  if (!payload) return null;

  try {
    const dados = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof dados?.sub === 'string' ? dados.sub : null;
  } catch {
    return null;
  }
}
