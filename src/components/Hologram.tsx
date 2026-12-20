import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DeviceMotion } from 'expo-sensors';

const CYAN = '#38f2ff';
const SIZE = 250;

type Props = { imageUrl: string };

/**
 * Tek bir fotoğraftan, tamamen telefonda çalışan "hologram" görünümü:
 * - Yemek havada süzülür, sağa sola yavaşça döner
 * - Telefon eğildikçe katmanlar farklı hızda kayar (paralaks / derinlik hissi)
 * - Tarama çizgileri, kayan parıltı, titreme, projektör ışığı ve yansıma
 */
export default function Hologram({ imageUrl }: Props) {
  const sway = useRef(new Animated.Value(0)).current; // -1..1 otomatik salınım
  const float = useRef(new Animated.Value(0)).current; // 0..1 yukarı aşağı
  const sheen = useRef(new Animated.Value(0)).current; // 0..1 parıltı geçişi
  const flicker = useRef(new Animated.Value(1)).current;
  const appear = useRef(new Animated.Value(0)).current;
  const tiltX = useRef(new Animated.Value(0)).current; // -1..1 (telefon sağa/sola)
  const tiltY = useRef(new Animated.Value(0)).current; // -1..1 (öne/arkaya)
  const [loaded, setLoaded] = useState(false);

  // Sürekli animasyonlar
  useEffect(() => {
    const native = Platform.OS !== 'web';
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(sway, { toValue: 1, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
          Animated.timing(sway, { toValue: -1, duration: 6400, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
          Animated.timing(sway, { toValue: 0, duration: 3200, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
          Animated.timing(float, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(sheen, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: native }),
          Animated.delay(1400),
          Animated.timing(sheen, { toValue: 0, duration: 0, useNativeDriver: native }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.delay(2600),
          Animated.timing(flicker, { toValue: 0.55, duration: 60, useNativeDriver: native }),
          Animated.timing(flicker, { toValue: 1, duration: 80, useNativeDriver: native }),
          Animated.timing(flicker, { toValue: 0.75, duration: 50, useNativeDriver: native }),
          Animated.timing(flicker, { toValue: 1, duration: 120, useNativeDriver: native }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, []);

  // Görsel yüklenince "ışınlanma" girişi
  useEffect(() => {
    if (!loaded) return;
    Animated.timing(appear, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [loaded]);

  // Telefonun eğimi (jiroskop) -> paralaks
  const [needsMotionTap, setNeedsMotionTap] = useState(false);
  const motionStop = useRef<() => void>(undefined);
  const smooth = useRef({ x: 0, y: 0 });
  const feedTilt = (gamma: number, beta: number) => {
    // gamma: sağa/sola, beta: öne/arkaya eğim (radyan)
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    const s = smooth.current;
    s.x = s.x * 0.8 + clamp(gamma / 0.6) * 0.2;
    s.y = s.y * 0.8 + clamp((beta - 0.9) / 0.6) * 0.2;
    tiltX.setValue(s.x);
    tiltY.setValue(s.y);
  };

  const startWebMotion = () => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      feedTilt((e.gamma * Math.PI) / 180, (e.beta * Math.PI) / 180);
    };
    window.addEventListener('deviceorientation', onOrient);
    motionStop.current = () => window.removeEventListener('deviceorientation', onOrient);
  };

  // iPhone Safari izni yalnızca bir dokunuşla istenebilir
  const askWebMotion = async () => {
    try {
      const res = await (DeviceOrientationEvent as any).requestPermission();
      if (res === 'granted') startWebMotion();
    } catch {}
    setNeedsMotionTap(false);
  };

  useEffect(() => {
    let cancelled = false;
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || typeof DeviceOrientationEvent === 'undefined') return;
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') setNeedsMotionTap(true);
      else startWebMotion();
    } else {
      DeviceMotion.isAvailableAsync()
        .then((ok) => {
          if (!ok || cancelled) return;
          DeviceMotion.setUpdateInterval(33);
          const sub = DeviceMotion.addListener(({ rotation }) => {
            if (rotation) feedTilt(rotation.gamma, rotation.beta);
          });
          motionStop.current = () => sub.remove();
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
      motionStop.current?.();
    };
  }, []);

  const yaw = Animated.add(Animated.multiply(sway, 22), Animated.multiply(tiltX, 18));
  const rotateY = yaw.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] });
  const rotateX = tiltY.interpolate({ inputRange: [-1, 1], outputRange: ['22deg', '2deg'] });
  const floatY = float.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const sheenX = sheen.interpolate({ inputRange: [0, 1], outputRange: [-SIZE * 1.2, SIZE * 1.2] });
  const parallaxBack = tiltX.interpolate({ inputRange: [-1, 1], outputRange: [14, -14] });
  const parallaxFront = Animated.add(Animated.multiply(tiltX, 10), Animated.multiply(sway, 4));
  const appearScaleY = appear.interpolate({ inputRange: [0, 1], outputRange: [0.02, 1] });
  const beamOpacity = Animated.multiply(flicker, 0.55);

  return (
    <View style={styles.stage}>
      {/* Arka plandaki ışık halesi (telefona göre ters yönde kayar) */}
      <Animated.View style={[styles.halo, { transform: [{ translateX: parallaxBack }] }]} />
      <Animated.View style={[styles.halo2, { transform: [{ translateX: parallaxBack }] }]} />

      {/* Projektörden yükselen ışık konisi */}
      <Animated.View style={[styles.beamWrap, { opacity: beamOpacity }]} pointerEvents="none">
        <LinearGradient
          colors={['rgba(56,242,255,0)', 'rgba(56,242,255,0.06)', 'rgba(56,242,255,0.28)']}
          style={styles.beam}
        />
      </Animated.View>

      {/* Yemek */}
      <Animated.View
        style={{
          opacity: Animated.multiply(appear, flicker),
          transform: [
            { translateY: floatY },
            { perspective: 700 },
            { rotateX },
            { rotateY },
            { scaleY: appearScaleY },
          ],
        }}
      >
        <View style={styles.card}>
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            resizeMode="cover"
            onLoad={() => setLoaded(true)}
          />
          {/* Mavi hologram tonu */}
          <LinearGradient
            colors={['rgba(56,242,255,0.28)', 'rgba(56,242,255,0.04)', 'rgba(120,90,255,0.25)']}
            style={StyleSheet.absoluteFill}
          />
          {/* Tarama çizgileri */}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {Array.from({ length: 42 }).map((_, i) => (
              <View key={i} style={[styles.scanline, { top: i * (SIZE / 42) }]} />
            ))}
          </View>
          {/* Kayan parıltı */}
          <Animated.View
            pointerEvents="none"
            style={[styles.sheenWrap, { transform: [{ translateX: sheenX }, { rotate: '18deg' }] }]}
          >
            <LinearGradient
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              colors={['rgba(255,255,255,0)', 'rgba(200,255,255,0.45)', 'rgba(255,255,255,0)']}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
      </Animated.View>

      {/* Ön katmandaki ışık parçacıkları (telefonla aynı yönde, daha hızlı kayar) */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { transform: [{ translateX: parallaxFront }] }]}
      >
        {PARTICLES.map((p, i) => (
          <View key={i} style={[styles.particle, { left: p.x, top: p.y, opacity: p.o, width: p.s, height: p.s }]} />
        ))}
      </Animated.View>

      {/* Projektör tabanı */}
      <View style={styles.baseGlow} />
      <View style={styles.base} />

      {needsMotionTap && (
        <Pressable style={styles.motionChip} onPress={askWebMotion}>
          <Text style={styles.motionText}>Telefonu eğerek döndürmek için dokun</Text>
        </Pressable>
      )}

    </View>
  );
}

const PARTICLES = Array.from({ length: 16 }).map((_, i) => ({
  x: 30 + ((i * 97) % 290),
  y: 30 + ((i * 53) % 280),
  o: 0.25 + ((i * 7) % 5) / 10,
  s: 2 + (i % 3),
}));

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    height: 420,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  halo: {
    position: 'absolute',
    top: 40,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(56,242,255,0.07)',
  },
  halo2: {
    position: 'absolute',
    top: 90,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(56,242,255,0.08)',
  },
  beamWrap: {
    position: 'absolute',
    bottom: 52,
    width: 200,
    height: 330,
    borderRadius: 100,
    overflow: 'hidden',
  },
  beam: { flex: 1 },
  card: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(56,242,255,0.7)',
    backgroundColor: '#061321',
    shadowColor: CYAN,
    shadowOpacity: 0.9,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  image: { width: '100%', height: '100%' },
  scanline: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0,10,20,0.22)',
  },
  sheenWrap: {
    position: 'absolute',
    top: -SIZE * 0.25,
    left: SIZE * 0.25,
    width: SIZE * 0.35,
    height: SIZE * 1.5,
  },
  particle: {
    position: 'absolute',
    borderRadius: 3,
    backgroundColor: CYAN,
  },
  baseGlow: {
    position: 'absolute',
    bottom: 30,
    width: 240,
    height: 40,
    borderRadius: 120,
    backgroundColor: 'rgba(56,242,255,0.18)',
    transform: [{ scaleX: 1.1 }],
  },
  base: {
    position: 'absolute',
    bottom: 40,
    width: 200,
    height: 24,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: CYAN,
    backgroundColor: 'rgba(56,242,255,0.15)',
  },
  motionChip: {
    position: 'absolute',
    top: 8,
    borderWidth: 1,
    borderColor: 'rgba(56,242,255,0.5)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(3,6,15,0.7)',
  },
  motionText: { color: CYAN, fontSize: 13 },
});
