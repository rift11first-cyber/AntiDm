import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { View, Dimensions, StyleSheet, Image, TextInput, TouchableOpacity, Text, StatusBar } from 'react-native';
import * as Font from 'expo-font';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { firebaseConfig } from './firebase'; 
import { LinearGradient } from 'expo-linear-gradient';

const SignUp = () => {
  const { width, height } = Dimensions.get('window');
  const router = useRouter();
  const [fontLoaded, setFontLoaded] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  // Colors
  const lightBlue = '#64B5F6';
  const darkBlue = '#1976D2';
  const bgColor = '#121212';

  useEffect(() => {
    const loadFont = async () => {
      await Font.loadAsync({
        CustomFont: require('../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf'),
        CustomFontBold: require('../assets/fonts/Quicksand/static/Quicksand-Bold.ttf'),
      });
      setFontLoaded(true);
    };
    loadFont();
  }, []);

  const handleSignUp = () => {
    if (!email || !password || !name) {
      setError('Please fill all fields.');
      return;
    }

    const auth = getAuth(); 

    createUserWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        console.log('User signed up:', { name, email, user });
        router.push('details');
      })
      .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        
        if (errorCode === 'auth/email-already-in-use') {
          setError('Email is already in use. Please try a different email.');
        } else if (errorCode === 'auth/weak-password') {
          setError('Password is too weak. Please use at least 6 characters.');
        } else if (errorCode === 'auth/invalid-email') {
          setError('Invalid email format.');
        } else {
          setError('An error occurred during signup. Please try again.');
        }
      });
  };

  if (!fontLoaded) return null;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: bgColor,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    gradientBackground: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    },
    logoContainer: {
      width: width * 0.8,
      height: height * 0.3,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: height * 0.04,
    },
    logo: {
      width: width * 0.8,
      height: height * 0.35,
      resizeMode: 'contain',
    },
    formContainer: {
      width: '100%',
      alignItems: 'center',
      paddingHorizontal: 15,
    },
    title: {
      fontSize: 28,
      color: 'white',
      fontFamily: 'CustomFontBold',
      marginBottom: 20,
      textAlign: 'center',
    },
    inputContainer: {
      width: '100%',
      marginBottom: 12,
    },
    inputLabel: {
      color: 'white',
      fontFamily: 'CustomFont',
      fontSize: 14,
      marginBottom: 5,
      marginLeft: 5,
    },
    input: {
      width: '100%',
      height: height * 0.065,
      backgroundColor: 'rgba(255, 255, 255, 0.08)',
      borderRadius: 12,
      borderWidth: 1.5,
      borderColor: lightBlue,
      paddingHorizontal: 15,
      fontSize: 16,
      fontFamily: 'CustomFont',
      color: 'white',
    },
    button: {
      width: '100%',
      height: height * 0.065,
      borderRadius: 12,
      marginTop: height * 0.03,
      overflow: 'hidden',
    },
    gradientButton: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    buttonText: {
      fontSize: 18,
      color: 'white',
      fontFamily: 'CustomFontBold',
      letterSpacing: 0.5,
    },
    errorText: {
      fontSize: 14,
      color: '#FF5252',
      fontFamily: 'CustomFont',
      marginTop: 15,
      textAlign: 'center',
    },
    bottomTextContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: height * 0.03,
    },
    botText: {
      fontSize: 16,
      color: 'white',
      fontFamily: 'CustomFont',
      marginRight: 5,
    },
    signUpText: {
      fontFamily: 'CustomFontBold',
      fontSize: 16,
      color: lightBlue,
    },
    shadowProps: {
      shadowColor: lightBlue,
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.3,
      shadowRadius: 5,
      elevation: 6,
    }
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={bgColor} />
      <LinearGradient
        colors={[bgColor, '#1a1a2e']}
        style={styles.gradientBackground}
      />
      
      <View style={styles.logoContainer}>
        <Image source={require('../assets/images/logo_transparent.png')} style={styles.logo} />
      </View>
      
      <View style={styles.formContainer}>
        <Text style={styles.title}>Create Account</Text>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Full Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your name"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={name}
            onChangeText={setName}
          />
        </View>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Email Address</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="rgba(255,255,255,0.5)"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="rgba(255,255,255,0.5)"
            secureTextEntry={!isPasswordVisible}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
          />
        </View>
        
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        
        <TouchableOpacity style={[styles.button, styles.shadowProps]} onPress={handleSignUp}>
          <LinearGradient
            colors={[lightBlue, darkBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientButton}
          >
            <Text style={styles.buttonText}>SIGN UP</Text>
          </LinearGradient>
        </TouchableOpacity>
        
        <View style={styles.bottomTextContainer}>
          <Text style={styles.botText}>Already have an account?</Text>
          <TouchableOpacity onPress={() => router.push('login')}>
            <Text style={styles.signUpText}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export default SignUp;