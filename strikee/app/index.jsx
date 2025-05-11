import React, { useState, useEffect } from 'react';
import { AppState, View, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Video } from 'expo-av';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { firebaseConfig } from './firebase';

const App = () => {
  const [isMounted, setIsMounted] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);

    const appStateListener = AppState.addEventListener('change', (state) => {
      console.log("AppState changed:", state);
    });

    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsLoggedIn(true);
      } else {
        setIsLoggedIn(false);
      }
    });

    return () => {
      appStateListener.remove();
      unsubscribe();
    };
  }, []);


  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <Video
          source={require('../assets/video/mainv.mp4')}
          style={{ width: Dimensions.get('window').width, height: Dimensions.get('window').height }}
          shouldPlay
          isLooping={false}
          isMuted
          width="100%"
          resizeMode="cover"
          onPlaybackStatusUpdate={(status) => {
            if (status.didJustFinish && !isLoggedIn) {
              router.push('/welcome');
            } else if (status.didJustFinish && isLoggedIn) {
              router.push('/home');
            }
          }}
        />
      </View>
    </View>
  );
};

export default App;
