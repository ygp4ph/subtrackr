import { StyleSheet, Text, useColorScheme, View } from 'react-native';

export default function SubscriptionsScreen() {
  const colorScheme = useColorScheme();
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colorScheme === 'dark' ? '#ffffff' : '#000000' }]}>
        Abonnements
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
});
