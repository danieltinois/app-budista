import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { BackgroundSound } from '@/modules/meditation/api';
import { Button, Chip, FocusIn, fonts, Orb, Screen, Txt } from '@/modules/ui/api';
import { useServices } from '@/services/provider';

export default function MeditateScreen() {
  const { meditation } = useServices();
  const focused = useIsFocused();
  const [minutes, setMinutes] = useState(3);
  const [sound, setSound] = useState<BackgroundSound>('silence');

  useFocusEffect(
    useCallback(() => {
      meditation.getLastChoice().then((c) => {
        setMinutes(c.minutes);
        setSound(c.sound);
      });
    }, [meditation]),
  );

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 12 }}>
        <FocusIn focused={focused} style={{ paddingHorizontal: 24, paddingTop: 8 }}>
          <Txt variant="display" style={{ fontSize: 30 }}>
            Meditar
          </Txt>
          <Txt variant="quote" color="muted" style={{ fontSize: 17, lineHeight: 22 }}>
            Sente-se com conforto. Sem pressa.
          </Txt>
        </FocusIn>
        <FocusIn focused={focused} delay={80} lift={0} fromScale={0.88} style={{ alignItems: 'center', marginTop: 18 }}>
          <Orb size={220} core={120} breathing>
            <Txt variant="number" color="onNode" style={{ fontSize: 40, lineHeight: 46 }} testID="meditate-minutes">
              {String(minutes)}
            </Txt>
            <Txt variant="caption" color="onNode" style={{ fontFamily: fonts.sansBold, fontSize: 14, opacity: 0.85 }}>
              {minutes === 1 ? 'minuto' : 'minutos'}
            </Txt>
          </Orb>
        </FocusIn>
        <FocusIn focused={focused} delay={260} style={{ paddingHorizontal: 24, paddingTop: 20, gap: 10 }}>
          <Txt variant="label">Duração</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {meditation.durationOptionsMinutes().map((m) => (
              <Chip
                key={m}
                label={`${m} min`}
                round
                state={m === minutes ? 'paired' : 'default'}
                onPress={() => setMinutes(m)}
                testID={`duration-${m}`}
                style={{ flex: 1, minHeight: 0 }}
              />
            ))}
          </View>
          <Txt variant="label" style={{ marginTop: 8 }}>
            Som de fundo
          </Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {meditation.soundOptions().map((s) => (
              <Chip
                key={s.id}
                label={s.label}
                round
                state={s.id === sound ? 'paired' : 'default'}
                onPress={() => setSound(s.id)}
                testID={`sound-${s.id}`}
                style={{ flex: 1, minHeight: 0 }}
              />
            ))}
          </View>
          <Txt variant="caption" color="faint">
            Um sino suave marca o início e o fim.
          </Txt>
        </FocusIn>
      </ScrollView>
      <View style={{ paddingHorizontal: 24, paddingBottom: 8 }}>
        <Button
          label="Começar"
          testID="meditate-start"
          onPress={() => router.push({ pathname: '/meditando', params: { minutes: String(minutes), sound } })}
        />
      </View>
    </Screen>
  );
}
