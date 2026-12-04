import { Image } from 'react-native';
import { router } from 'expo-router';
import { InfoCard, PrimaryButton, Screen } from '@/components/AppChrome';

export default function SampleScreen() {
  return (
    <Screen title="Sample check-in" back>
      <Image source={require('../assets/home-portrait-woman.jpg')} accessibilityLabel="Fictional sample portrait" resizeMode="cover" style={{ width: '100%', height: 240, borderRadius: 16 }} />
      <InfoCard title="What a result looks like" body="In this fictional example, the cheek area looks dry. A photo can show visible texture. It cannot tell how the skin feels." />
      <InfoCard title="Example evening plan" body="Cleanse gently, then moisturize. A personalized plan also considers your preferences, budget, and products you own." />
      <PrimaryButton label="Explore the product list" onPress={() => router.push('/products')} />
    </Screen>
  );
}
