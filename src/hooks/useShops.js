import { cacheShopLogos } from '../services/shopLogos';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shopsApi } from '../services/shopsApi';
import { shopRepository } from '../db/repositories/shopRepository';
import { useShopStore } from '../store/shopStore';
import { useAuthStore } from '../store/authStore';
import { useEntitlement } from './useEntitlement';
import { useEffect } from 'react';

function allowedShops(shops, entitlement) {
  const rawLimit = entitlement?.maxShops ?? entitlement?.plan?.maxShops;
  const limit = rawLimit == null ? null : Number(rawLimit);
  if (!Number.isSafeInteger(limit) || limit < 1) return shops;
  // The backend remains authoritative for creation and API authorization. The
  // client also hides excess shops after a downgrade so an old paid cache
  // cannot keep them selectable while the new entitlement is loading.
  return shops.slice(0, limit);
}

// Shops are online-only to create/edit (see shopRepository comment), but
// reads fall back to the local cache so "My Shops" still renders offline.
export function useShops() {
  const adminId = useAuthStore((s) => s.adminId);
  const { data: entitlement } = useEntitlement();
  const query = useQuery({
    queryKey: ['shops', adminId],
    queryFn: async () => {
      try {
        const remote = await shopsApi.list();
        shopRepository.upsertMany(remote);
        cacheShopLogos(remote);
      } catch (err) {
        // offline — fall through to whatever's cached locally
      }
      return shopRepository.listAll(adminId);
    },
    enabled: !!adminId,
  });

  const visibleShops = allowedShops(query.data || [], entitlement);
  const activeShopId = useShopStore((s) => s.activeShopId);
  const setActiveShopId = useShopStore((s) => s.setActiveShopId);
  useEffect(() => {
    if (!visibleShops.length) return;
    if (!visibleShops.some((shop) => String(shop.id) === String(activeShopId))) {
      setActiveShopId(String(visibleShops[0].id));
    }
  }, [activeShopId, setActiveShopId, visibleShops]);

  return { ...query, data: visibleShops };
}

export function useCreateShop() {
  const queryClient = useQueryClient();
  const adminId = useAuthStore((s) => s.adminId);
  return useMutation({
    mutationFn: shopsApi.create,
    onSuccess: (data) => {
      if (data.shop) {
        shopRepository.upsertMany([data.shop]);
        useShopStore.getState().setActiveShopId(String(data.shop.id));
      }
      queryClient.invalidateQueries({ queryKey: ['shops', adminId] });
    },
  });
}

export function useUpdateShop() {
  const queryClient = useQueryClient();
  const adminId = useAuthStore((s) => s.adminId);
  return useMutation({
    mutationFn: ({ id, ...payload }) => shopRepository.update(id, payload),
    onSuccess: (shop) => {
      queryClient.invalidateQueries({ queryKey: ['shops', adminId] });
      return shop;
    },
  });
}
