import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet } from 'react-native';
import { AppBox } from '../primitives';

export interface MunchMascotProps {
  onPress?: () => void;
}

export function MunchMascot({ onPress }: MunchMascotProps): React.ReactElement {
  const translateY = useRef(new Animated.Value(0)).current;
  const scaleX = useRef(new Animated.Value(1)).current;
  const scaleY = useRef(new Animated.Value(1)).current;
  const tapBounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 2000ms idle sit-and-hop loop matching Figma get_motion_context 93:1921
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(translateY, {
            toValue: 2,
            duration: 80,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: -10,
            duration: 130,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 190,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: -2,
            duration: 90,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: 90,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.delay(1420),
        ]),
        Animated.sequence([
          Animated.timing(scaleX, {
            toValue: 1.035,
            duration: 100,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scaleX, {
            toValue: 0.985,
            duration: 160,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scaleX, {
            toValue: 1,
            duration: 320,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.delay(1420),
        ]),
        Animated.sequence([
          Animated.timing(scaleY, {
            toValue: 0.96,
            duration: 100,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scaleY, {
            toValue: 1.025,
            duration: 160,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(scaleY, {
            toValue: 1,
            duration: 320,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.delay(1420),
        ]),
      ]),
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [scaleX, scaleY, translateY]);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(tapBounce, {
        toValue: -12,
        duration: 110,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.spring(tapBounce, {
        toValue: 0,
        friction: 4,
        tension: 160,
        useNativeDriver: true,
      }),
    ]).start();
    onPress?.();
  };

  return (
    <AppBox
      onPress={handlePress}
      accessibilityLabel="Munch 小包子吉祥物，點一下打招呼"
      style={styles.stage}
    >
      <AppBox
        bg="munchHeroPad"
        radius={46}
        style={styles.ovalPad}
      />
      <AppBox bg="slateAccent" radius={6.5} style={styles.marbleTopLeft} />
      <AppBox bg="primaryGold" radius={5.5} style={styles.marbleTopRight} />
      <AppBox bg="slateAccent" radius={4} style={styles.marbleMidRight} />
      <AppBox bg="peachAccent" radius={4} style={styles.marbleBottomLeft} />

      <Animated.View
        style={[
          styles.mascotWrap,
          {
            transform: [
              { translateY: Animated.add(translateY, tapBounce) },
              { scaleX },
              { scaleY },
            ],
          },
        ]}
      >
        <Image
          source={require('../../../assets/figma/munch-mascot.png')}
          accessibilityLabel="Munch 小包子吉祥物"
          style={styles.mascotImage}
          resizeMode="contain"
        />
      </Animated.View>
    </AppBox>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: 210,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ovalPad: {
    position: 'absolute',
    width: 165,
    height: 92,
    top: 18,
  },
  marbleTopLeft: {
    position: 'absolute',
    width: 13,
    height: 13,
    left: 16,
    top: 38,
  },
  marbleTopRight: {
    position: 'absolute',
    width: 11,
    height: 11,
    right: 26,
    top: 22,
  },
  marbleMidRight: {
    position: 'absolute',
    width: 8,
    height: 8,
    right: 17,
    top: 66,
  },
  marbleBottomLeft: {
    position: 'absolute',
    width: 8,
    height: 8,
    left: 15,
    bottom: 16,
  },
  mascotWrap: {
    width: 176,
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotImage: {
    width: 176,
    height: 118,
  },
});
