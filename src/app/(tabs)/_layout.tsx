import { NativeTabs } from 'expo-router/native-tabs';

import { CalendarMonthProvider } from '@/features/calendar/month-context';

export default function TabsLayout() {
  return (
    <CalendarMonthProvider>
      <NativeTabs>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Calendrier</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="subscriptions">
          <NativeTabs.Trigger.Label>Liste</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="list.bullet" md="format_list_bulleted" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="stats">
          <NativeTabs.Trigger.Label>Stats</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="chart.pie.fill" md="donut_small" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Label>Réglages</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="gearshape.fill" md="settings" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </CalendarMonthProvider>
  );
}
