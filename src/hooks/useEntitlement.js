import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { subscriptionsApi } from '../services/subscriptionsApi';
import { entitlementRepository } from '../db/repositories/entitlementRepository';

// Entitlement is always readable instantly from the local cache (critical
// for the offline-first guarantee); this hook opportunistically refreshes
// it from the server when reachable and keeps the cache in sync.
export function useEntitlement() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['entitlement'],
    queryFn: async () => {
      try {
        const remote = await subscriptionsApi.me();
        return entitlementRepository.save(remote);
      } catch (err) {
        return entitlementRepository.get();
      }
    },
    initialData: () => entitlementRepository.get(),
    staleTime: 60_000,
    refetchOnMount: 'always',
    refetchOnReconnect: true,
    refetchInterval: 5 * 60_000,
    refetchIntervalInBackground: false,
  });

  // Switch the visible entitlement at the exact local expiry time even when
  // the app remains open. The next query refresh then confirms the server's
  // authoritative status and any renewal.
  useEffect(() => {
    const expiry = query.data?.expiryDate ? new Date(query.data.expiryDate).getTime() : NaN;
    if (!Number.isFinite(expiry) || expiry <= Date.now()) return undefined;
    const timer = setTimeout(() => {
      queryClient.setQueryData(['entitlement'], entitlementRepository.get());
      queryClient.invalidateQueries({ queryKey: ['entitlement'] });
    }, Math.max(0, expiry - Date.now() + 50));
    return () => clearTimeout(timer);
  }, [query.data?.expiryDate, queryClient]);

  return query;
}

export async function refreshEntitlement(queryClient) {
  const remote = await subscriptionsApi.me();
  const resolved = entitlementRepository.save(remote?.entitlement || remote);
  queryClient?.setQueryData(['entitlement'], resolved);
  return resolved;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// A completed store transaction is not a server entitlement. RevenueCat's
// webhook and server-side subscriber fetch can become consistent a few
// seconds after the native purchase callback, so one verify request is not
// enough. Never grant access from CustomerInfo on the device; only cache the
// backend's authenticated response.
export async function verifyRevenueCatEntitlement(queryClient, {
  expectedPlanCode,
  attempts = 6,
  delayMs = 2000,
} = {}) {
  let latest = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const result = await subscriptionsApi.verify();
    if (!result?.entitlement) throw new Error('Subscription verification returned no entitlement');
    latest = entitlementRepository.save(result.entitlement);
    queryClient?.setQueryData(['entitlement'], latest);

    const matchesPlan = !expectedPlanCode || latest.planCode === expectedPlanCode;
    if (matchesPlan && latest.canWrite) return latest;
    if (attempt < attempts - 1) await wait(delayMs);
  }

  const error = new Error('Subscription verification is still pending');
  error.code = 'SUBSCRIPTION_VERIFICATION_PENDING';
  error.entitlement = latest;
  throw error;
}
