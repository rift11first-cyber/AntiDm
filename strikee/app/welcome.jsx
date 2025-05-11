import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, Dimensions, Animated } from 'react-native';
import ScreenWrapper from '../components/ScreenWrapper';
import * as Font from 'expo-font';
import { useRouter } from 'expo-router';

const Welcome = () => {
  const router = useRouter();
  const [fontLoaded, setFontLoaded] = useState(false);
  const { width, height } = Dimensions.get('window');
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const buttonSlideAnim = useRef(new Animated.Value(height)).current;
  
  useEffect(() => {
    const loadFont = async () => {
      await Font.loadAsync({
        CustomFont: require('../assets/fonts/Quicksand/static/Quicksand-Bold.ttf'),
      });
      setFontLoaded(true);
    };
    loadFont();
  }, []);
  
  useEffect(() => {
    if (fontLoaded) {
      // Start animations when fonts are loaded
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: 1,
            friction: 8,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.timing(buttonSlideAnim, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true,
          })
        ])
      ]).start();
    }
  }, [fontLoaded]);
  
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    if (fontLoaded) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnimation, {
            toValue: 1.05,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnimation, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [fontLoaded]);

  if (!fontLoaded) return null;
  
  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.gradient}>
        <Animated.View 
          style={[
            styles.imageContainer, 
            { 
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }]
            }
          ]}
        >
          <Image
            source={require('../assets/images/logo_transparent.png')}
            style={{ ...styles.image, width: width * 1.6, height: height * 0.7 }}
          />
        </Animated.View>
        
        <Animated.View 
          style={[
            styles.buttonContainer,
            {
              transform: [
                { translateY: buttonSlideAnim },
                { scale: pulseAnimation }
              ]
            }
          ]}
        >
          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.8}
            onPress={() => router.push('login')}
          >
            <Text style={styles.buttonText}>Get Started</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </ScreenWrapper>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 20, 0.9)',
  },
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
  },
  image: {
    resizeMode: 'contain',
  },
  buttonContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 50,
  },
  button: {
    backgroundColor: 'white',
    paddingVertical: 15,
    paddingHorizontal: 70,
    borderRadius: 50,
    borderWidth: 5,
    borderColor: '#2E86DE', // Changed from pink to blue
    elevation: 5,
    shadowColor: '#2E86DE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  buttonText: {
    fontFamily: 'CustomFont',
    fontSize: 24,
    color: '#151515',
    textAlign: 'center',
  },
});

export default Welcome;