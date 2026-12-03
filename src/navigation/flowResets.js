import { CommonActions } from '@react-navigation/native';

function drawerNavigation(navigation, routeName) {
  let current = navigation;
  while (current) {
    const routeNames = current.getState?.()?.routeNames || [];
    if (routeNames.includes(routeName)) return current;
    current = current.getParent?.();
  }
  return null;
}

export function resetToPos(navigation) {
  drawerNavigation(navigation, 'BillingStack')?.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [
        {
          name: 'BillingStack',
          state: {
            index: 0,
            routes: [{ name: 'NewBill' }],
          },
        },
      ],
    }),
  );
}

export function resetToRecordDetail(navigation, billId) {
  drawerNavigation(navigation, 'Records')?.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [
        {
          name: 'Records',
          state: {
            index: 1,
            routes: [
              { name: 'RecordsList' },
              { name: 'RecordDetail', params: { billId, fromCheckout: true } },
            ],
          },
        },
      ],
    }),
  );
}

export function resetToRecords(navigation) {
  drawerNavigation(navigation, 'Records')?.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [
        {
          name: 'Records',
          state: {
            index: 0,
            routes: [{ name: 'RecordsList' }],
          },
        },
      ],
    }),
  );
}
