import React, { useEffect, useState, useRef } from 'react';
import { View, Dimensions, StyleSheet, Image, TextInput, TouchableOpacity, Text, Animated, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import * as Font from 'expo-font';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { firebaseApp } from './firebase';

const Login = () => {
  const { width, height } = Dimensions.get('window');
  const router = useRouter();
  const [fontLoaded, setFontLoaded] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideUpLogo = useRef(new Animated.Value(50)).current;
  const slideUpForm = useRef(new Animated.Value(100)).current;
  const buttonScale = useRef(new Animated.Value(0.95)).current;
  const shineAnim = useRef(new Animated.Value(-width)).current;

  useEffect(() => {
    const loadFont = async () => {
      await Font.loadAsync({
        CustomFont: require('../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf'),
      });
      setFontLoaded(true);
    };
    loadFont();
  }, []);

  useEffect(() => {
    if (fontLoaded) {
      // Start animations when fonts are loaded
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideUpLogo, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(300),
          Animated.timing(slideUpForm, {
            toValue: 0,
            duration: 800,
            useNativeDriver: true
          })
        ]),
        Animated.sequence([
          Animated.delay(600),
          Animated.spring(buttonScale, {
            toValue: 1,
            friction: 6,
            tension: 40,
            useNativeDriver: true
          })
        ])
      ]).start();
    }
  }, [fontLoaded]);
  
  useEffect(() => {
    if (fontLoaded && !loading) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(shineAnim, {
            toValue: width * 2,
            duration: 3000,
            useNativeDriver: true,
          }),
          Animated.delay(2000),
        ])
      ).start();
    }
  }, [fontLoaded, loading]);

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }

    setLoading(true);
    setError('');
    const auth = getAuth(firebaseApp);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      console.log('Logged in successfully with email:', email);
      router.push('home');
    } catch (err) {
      setError('Invalid email or password');
    }
    setLoading(false);
  };

  if (!fontLoaded) return null;

  return (
    <View style={styles.container}>
      <View style={styles.backgroundGradient} />
      
      <Animated.View 
        style={[
          styles.logoContainer, 
          { 
            opacity: fadeAnim,
            transform: [{ translateY: slideUpLogo }] 
          }
        ]}
      >
        <Image source={require('../assets/images/logo_transparent.png')} style={styles.logo} />
      </Animated.View>
      
      <Animated.View 
        style={[
          styles.formContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideUpForm }]
          }
        ]}
      >
        {/* Input Fields */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="rgba(255, 255, 255, 0.6)"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
        </View>
        
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="rgba(255, 255, 255, 0.6)"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        </View>

        {error ? (
          <Animated.Text 
            style={[styles.errorText, { opacity: fadeAnim }]}
          >
            {error}
          </Animated.Text>
        ) : null}

        {/* Login Button */}
        <Animated.View 
          style={[
            styles.buttonWrapper,
            {
              transform: [{ scale: buttonScale }]
            }
          ]}
        >
          <TouchableOpacity 
            style={styles.button} 
            onPress={handleLogin} 
            disabled={loading}
            activeOpacity={0.8}
          >
            <Animated.View 
              style={[
                styles.shine,
                {
                  transform: [{ translateX: shineAnim }],
                }
              ]}
            />
            {loading ? (
              <ActivityIndicator color="#000" size="small" />
            ) : (
              <Text style={styles.buttonText}>Login</Text>
            )}
          </TouchableOpacity>
        </Animated.View>
        
        {/* Sign Up Link */}
        <Animated.View 
          style={[
            styles.bottomTextContainer,
            { opacity: fadeAnim }
          ]}
        >
          <Text style={styles.botText}>Don't have an account?</Text>
          <TouchableOpacity onPress={() => router.push('signup')}>
            <Text style={styles.signUpText}>Sign Up</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 20, 0.9)',
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logo: {
    width: Dimensions.get('window').width * 0.9,
    height: Dimensions.get('window').height * 0.35,
    resizeMode: 'contain',
  },
  formContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  inputContainer: {
    width: '90%',
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: 'rgba(45, 52, 80, 0.6)',
    shadowColor: '#2E86DE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  input: {
    width: '100%',
    paddingVertical: 16,
    paddingHorizontal: 20,
    fontSize: 16,
    fontFamily: 'CustomFont',
    color: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2E86DE', // Changed from pink to blue
  },
  buttonWrapper: {
    width: '90%',
    marginTop: 15,
    overflow: 'hidden',
    borderRadius: 12,
  },
  button: {
    backgroundColor: '#2E86DE', // Changed from pink to blue
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#2E86DE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  shine: {
    position: 'absolute',
    width: 50,
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    transform: [{ skewX: '-20deg' }],
  },
  buttonText: {
    fontSize: 18,
    color: 'white',
    fontFamily: 'CustomFont',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  bottomTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 25,
  },
  botText: {
    fontSize: 16,
    color: 'white',
    fontFamily: 'CustomFont',
    marginRight: 5,
  },
  signUpText: {
    fontFamily: 'CustomFont',
    fontSize: 16,
    color: '#2E86DE', // Changed from pink to blue
    fontWeight: '600',
  },
  errorText: {
    fontSize: 14,
    color: '#FF4C58',
    fontFamily: 'CustomFont',
    marginTop: 5,
    marginBottom: 5,
    textAlign: 'center',
  },
});

export default Login;