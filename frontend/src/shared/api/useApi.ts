import { useMemo } from 'react';
import { useAuth } from '../../features/auth/AuthProvider';
import { criarClienteApi } from './http';
import type { ClienteApi } from './http';

export function useApi(): ClienteApi {
  const { obterTokenValido, invalidarToken } = useAuth();
  return useMemo(() => criarClienteApi(obterTokenValido, invalidarToken), [obterTokenValido, invalidarToken]);
}
