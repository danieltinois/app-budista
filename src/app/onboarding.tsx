import { router } from 'expo-router';
import { View } from 'react-native';

import { Button, LotusIcon, Orb, Screen, Txt, useTheme } from '@/modules/ui/api';
import { useServices } from '@/services/provider';

const points = [
  'Lições de 5 minutos, com a fonte de cada trecho',
  'Uma prática calma no fim de cada lição',
  'No seu ritmo: pausas são bem-vindas',
];

export default function Onboarding() {
  const { progress } = useServices();
  const { colors } = useTheme();
  async function start() {
    await progress.updateSettings({ onboardingDone: true });
    router.replace('/(tabs)');
  }
  return (
    <Screen>
      <View style={{ flex: 1, paddingHorizontal: 28, paddingTop: 48, alignItems: 'center' }}>
        <Orb size={220} core={104} breathing>
          <LotusIcon size={56} color={colors.onNode} />
        </Orb>
        <Txt variant="display" center style={{ marginTop: 28, fontSize: 34 }}>
          Conceitos de budismo
        </Txt>
        <Txt variant="quote" color="accentDeep" center style={{ fontSize: 20 }}>
          aprenda e evolua
        </Txt>
        <View style={{ alignSelf: 'stretch', gap: 14, marginTop: 32, paddingHorizontal: 8 }}>
          {points.map((p) => (
            <View key={p} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.honey }} />
              <Txt variant="bodyStrong" style={{ flex: 1 }}>
                {p}
              </Txt>
            </View>
          ))}
        </View>
      </View>
      <View style={{ paddingHorizontal: 24, paddingBottom: 16, gap: 10 }}>
        <Button label="Começar" onPress={start} testID="onboarding-start" />
        <Txt variant="caption" center>
          Tudo fica salvo só neste aparelho.
        </Txt>
      </View>
    </Screen>
  );
}
