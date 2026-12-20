import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const SPLASH_DURATION = 2400;

export function AnimatedSplashOverlay() {
  const [visible, setVisible] = useState(true);
  const started = useRef(false);
  const rotation = useSharedValue(0);
  const counterRotation = useSharedValue(0);
  const logoScale = useSharedValue(0.82);
  const logoOpacity = useSharedValue(0);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const secondRingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${counterRotation.value}deg` }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    void SplashScreen.hideAsync().finally(() => {
      rotation.value = withRepeat(
        withTiming(360, { duration: 2200, easing: Easing.linear }),
        -1,
        false,
      );
      counterRotation.value = withRepeat(
        withTiming(-360, { duration: 3200, easing: Easing.linear }),
        -1,
        false,
      );
      logoOpacity.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) });
      logoScale.value = withSequence(
        withTiming(1.06, { duration: 650, easing: Easing.out(Easing.back(1.4)) }),
        withTiming(1, { duration: 360, easing: Easing.out(Easing.quad) }),
      );

      timer = setTimeout(() => setVisible(false), SPLASH_DURATION);
    });

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [counterRotation, logoOpacity, logoScale, rotation]);

  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(220)}
      exiting={FadeOut.duration(300)}
      pointerEvents="none"
      style={styles.splashOverlay}>
      <View style={styles.brandLockup}>
        <View style={styles.markStage}>
          <Animated.View style={[styles.orbit, styles.orbitOuter, ringStyle]}>
            <View style={styles.orbitDot} />
          </Animated.View>
          <Animated.View style={[styles.orbit, styles.orbitInner, secondRingStyle]}>
            <View style={styles.orbitAccent} />
          </Animated.View>
          <Animated.View style={[styles.logoPlate, logoStyle]}>
            <Image
              style={styles.splashImage}
              source={require('@/assets/branding/motocare-mark.png')}
              contentFit="contain"
              accessibilityLabel="Logo MotoCare"
            />
          </Animated.View>
        </View>

        <Animated.View entering={FadeIn.delay(380).duration(500)} style={styles.wordmark}>
          <Text style={styles.brandName}>MotoCare</Text>
          <Text style={styles.tagline}>YOUR MOTORCYCLE, BETTER CARE.</Text>
        </Animated.View>

        <View style={styles.loadingTrack}>
          <Animated.View
            entering={FadeIn.delay(520).duration(420)}
            style={styles.loadingFill}
          />
        </View>
      </View>
      <Text style={styles.footer}>PERAWATAN MOTOR, LEBIH TERATUR</Text>
    </Animated.View>
  );
}

const keyframe = new Keyframe({
  0: { transform: [{ scale: 1.3 }], opacity: 0 },
  100: { transform: [{ scale: 1 }], opacity: 1, easing: Easing.out(Easing.quad) },
});

const logoKeyframe = new Keyframe({
  0: { transform: [{ scale: 1.3 }], opacity: 0 },
  40: { transform: [{ scale: 1.3 }], opacity: 0, easing: Easing.elastic(0.7) },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.elastic(0.7) },
});

const glowKeyframe = new Keyframe({
  0: { transform: [{ rotateZ: '0deg' }] },
  100: { transform: [{ rotateZ: '7200deg' }] },
});

export function AnimatedIcon() {
  return (
    <View style={styles.iconContainer}>
      <Animated.View entering={glowKeyframe.duration(60 * 1000 * 4)} style={styles.glow}>
        <Image style={styles.glow} source={require('@/assets/images/logo-glow.png')} />
      </Animated.View>
      <Animated.View entering={keyframe.duration(600)} style={styles.background} />
      <Animated.View style={styles.imageContainer} entering={logoKeyframe.duration(600)}>
        <Image
          style={styles.image}
          source={require('@/assets/branding/motocare-mark.png')}
          contentFit="contain"
          accessibilityLabel="Logo MotoCare"
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  splashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#091528',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  brandLockup: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -12,
  },
  markStage: {
    width: 196,
    height: 196,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbit: {
    position: 'absolute',
    borderRadius: 999,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  orbitOuter: {
    width: 184,
    height: 184,
    borderWidth: 1.5,
    borderColor: 'rgba(96, 165, 250, 0.42)',
    borderRightColor: 'rgba(37, 99, 235, 0.12)',
    borderBottomColor: 'rgba(37, 99, 235, 0.12)',
  },
  orbitInner: {
    width: 158,
    height: 158,
    borderWidth: 1,
    borderColor: 'rgba(37, 99, 235, 0.24)',
    borderLeftColor: 'rgba(96, 165, 250, 0.08)',
    alignItems: 'flex-end',
  },
  orbitDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#60A5FA',
    marginLeft: 19,
    shadowColor: '#60A5FA',
    shadowOpacity: 0.9,
    shadowRadius: 9,
    elevation: 5,
  },
  orbitAccent: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563EB',
    marginRight: 18,
  },
  logoPlate: {
    width: 132,
    height: 132,
    borderRadius: 36,
    backgroundColor: '#10213A',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563EB',
    shadowOpacity: 0.28,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  splashImage: {
    width: 102,
    height: 102,
  },
  wordmark: {
    alignItems: 'center',
    marginTop: 26,
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 31,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  tagline: {
    color: '#8DBBFA',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2.2,
    marginTop: 8,
  },
  loadingTrack: {
    width: 92,
    height: 3,
    borderRadius: 3,
    backgroundColor: 'rgba(96, 165, 250, 0.16)',
    overflow: 'hidden',
    marginTop: 30,
  },
  loadingFill: {
    width: '100%',
    height: '100%',
    backgroundColor: '#60A5FA',
    borderRadius: 3,
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    color: 'rgba(180, 205, 239, 0.48)',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.7,
  },
  imageContainer: { justifyContent: 'center', alignItems: 'center' },
  glow: { width: 201, height: 201, position: 'absolute' },
  iconContainer: { justifyContent: 'center', alignItems: 'center', width: 128, height: 128, zIndex: 100 },
  image: { width: 116, height: 116 },
  background: { borderRadius: 40, backgroundColor: '#12284B', width: 128, height: 128, position: 'absolute' },
});
