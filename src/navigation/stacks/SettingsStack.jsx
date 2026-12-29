import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Settings from '../../screens/settings/Settings';
import SyncStatus from '../../screens/settings/SyncStatus';
import Profile from '../../screens/settings/Profile';
import HelpSupport from '../../screens/settings/HelpSupport';
import About from '../../screens/settings/About';
import StaffManagement from '../../screens/settings/StaffManagement';
import NotificationSettings from '../../screens/settings/NotificationSettings';
import ContactSupport from '../../screens/settings/ContactSupport';
import LegalWebPage from '../../screens/settings/LegalWebPage';

import ReceiptSettings from '../../screens/settings/ReceiptSettings';
import ScannerSettings from '../../screens/settings/ScannerSettings';

import PrinterSettings from '../../screens/settings/PrinterSettings';
import LocalDataManagement from '../../screens/settings/LocalDataManagement';
import Faqs from '../../screens/settings/Faqs';
import PrivacyDataControl from '../../screens/settings/PrivacyDataControl';
import ThemeSettings from '../../screens/settings/ThemeSettings';
import LegalPrivacy from '../../screens/settings/LegalPrivacy';
import StaffDetail from '../../screens/settings/StaffDetail';
import TutorialWebPage from '../../screens/settings/TutorialWebPage';
import CampaignWebPage from '../../screens/settings/CampaignWebPage';

const Stack = createNativeStackNavigator();

export function SettingsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Settings" component={Settings} />
      <Stack.Screen name="PrinterSettings" component={PrinterSettings} />
      <Stack.Screen name="ReceiptSettings" component={ReceiptSettings} />
      <Stack.Screen name="ScannerSettings" component={ScannerSettings} />
      <Stack.Screen name="SyncStatus" component={SyncStatus} />
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="PrivacyDataControl" component={PrivacyDataControl} />
      <Stack.Screen name="ThemeSettings" component={ThemeSettings} />
      <Stack.Screen name="LegalPrivacy" component={LegalPrivacy} />
      <Stack.Screen name="Notifications" component={NotificationSettings} />
      <Stack.Screen name="HelpSupport" component={HelpSupport} />
      <Stack.Screen name="ContactSupport" component={ContactSupport} />
      <Stack.Screen name="LegalWebPage" component={LegalWebPage} />
      <Stack.Screen name="TutorialWebPage" component={TutorialWebPage} />
      <Stack.Screen name="CampaignWebPage" component={CampaignWebPage} />
      <Stack.Screen name="About" component={About} />
      <Stack.Screen name="StaffManagement" component={StaffManagement} />
      <Stack.Screen name="StaffDetail" component={StaffDetail} />
      <Stack.Screen name="LocalDataManagement" component={LocalDataManagement} />
      <Stack.Screen name="Faqs" component={Faqs} />
    </Stack.Navigator>
  );
}
