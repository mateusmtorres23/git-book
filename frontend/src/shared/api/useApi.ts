import { useMemo } from 'react';
import { useAuth } from '../../features/auth/AuthProvider';
import { criarClienteApi } from './http';
import type { ClienteApi } from './http';

export function useApi(): ClienteApi {
  const { obterTokenValido } = useAuth();
  return useMemo(() => criarClienteApi(obterTokenValido), [obterTokenValido]);
}
