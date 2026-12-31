import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

export function ScreenBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={require('../assets/images/devotional-background.jpg')} resizeMode="cover" style={StyleSheet.absoluteFill} />
      <View style={styles.shade} />
    </View>
  );
}

const styles = StyleSheet.create({
  shade: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(10, 11, 15, 0.58)' },
});
