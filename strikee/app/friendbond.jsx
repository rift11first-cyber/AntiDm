import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, Dimensions, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { router, useLocalSearchParams } from 'expo-router';
import { getFirestore, doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import LottieView from 'lottie-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';

const { width, height } = Dimensions.get('window');
const DEFAULT_PROFILE_PIC = "https://photosnow.org/wp-content/uploads/2024/04/no-dp_15.jpg";

const BondScoreScreen = () => {
  const navigation = useNavigation();
  const { friendName, friendId } = useLocalSearchParams();
  
  const [friendDetails, setFriendDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bondPercentage, setBondPercentage] = useState(0);
  const db = getFirestore();
  const auth = getAuth();

  // Fetch friend details from Firestore using friendId
  useEffect(() => {
    const fetchFriendDetails = async () => {
      try {
        const friendDoc = await getDoc(doc(db, 'users', friendId));
        if (friendDoc.exists()) {
          setFriendDetails(friendDoc.data());
        } else {
          console.log('Friend not found');
        }
      } catch (error) {
        console.error('Error fetching friend details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchFriendDetails();
  }, [friendId]);

  // Fetch bond score based on friendId and currentUserId
  useEffect(() => {
    const fetchBondScore = async () => {
      const currentUserId = auth.currentUser?.uid;
      if (currentUserId) {
        const firestore = getFirestore();
        const bondsRef = collection(firestore, "bonds");
        const querySnapshot = await getDocs(bondsRef);

        let bondScore = 0;

        querySnapshot.forEach((doc) => {
          const bondData = doc.data();
          if ((bondData.user1Id === currentUserId && bondData.user2Id === friendId) ||
              (bondData.user1Id === friendId && bondData.user2Id === currentUserId)) {
            bondScore = bondData.bondScore;
          }
        });

        setBondPercentage(bondScore);
      }
    };

    fetchBondScore();
  }, [friendId, auth.currentUser?.uid]);

  const getBondInfo = (score) => {
    if (score >= 95) {
      return { 
        emoji: "💖",
        name: "Mind-Reading Mains",
        description: "Your vibes are cosmically aligned! Deep connection, perfect understanding, and emotional telepathy. Almost like you can read each other's minds.", 
        animation: require('../assets/animations/lovee.json'),
        tip: 'Keep nurturing this bond with open communication and shared experiences. You two are meant to be!',
        color: '#FF7F50', // Coral
        secondaryColor: '#FFD166' // Light yellow
      };
    } else if (score >= 85) {
      return { 
        emoji: "🔥",
        name: "Memecore Duo",
        description: "You two are a wild, unstoppable duo, always hyping each other up. Constant meme-sharing, inside jokes, and spontaneous plans define this bond.", 
        animation: require('../assets/animations/frnd.json'),
        tip: 'Keep the energy alive by planning fun activities and sharing your thoughts regularly.',
        color: '#FF7F50', // Coral
        secondaryColor: '#FF9500' // Orange
      };
    } else if (score >= 75) {
      return { 
        emoji: "💌",
        name: "Ride-or-Die Reals",
        description: "A ride-or-die friendship where you might not talk daily, but trust and support are rock solid.", 
        animation: require('../assets/animations/homie.json'),
        tip: 'Schedule regular catch-ups to keep the bond strong, even if life gets busy.',
        color: '#5AC8FA', // Light blue
        secondaryColor: '#7B68EE' // Medium purple
      };
    } else if (score >= 65) {
      return { 
        emoji: "🤝",
        name: "Situationship Squad",
        description: "You get along well, but your energy levels might fluctuate. One moment, you're perfectly synced, the next, you're ghosting each other.", 
        animation: require('../assets/animations/vibes.json'),
        tip: 'Work on consistent communication and find common interests to strengthen your bond.',
        color: '#5AC8FA', // Light blue
        secondaryColor: '#34C759' // Green
      };
    } else if (score >= 50) {
      return { 
        emoji: "🌀",
        name: "Vibe Check Pending",
        description: "One day you're besties, next day strangers. The connection is vibey but inconsistent, leaving both unsure about what this bond really is.", 
        animation: require('../assets/animations/cry.json'),
        tip: "Try to understand each other's expectations and communicate openly to avoid misunderstandings.",
        color: '#5AC8FA', // Light blue
        secondaryColor: '#FFCC00' // Yellow
      };
    } else if (score >= 30) {
      return { 
        emoji: "⚠️",
        name: "Almost But Nah",
        description: "You both try to vibe, but something is off. Maybe different interests, communication gaps, or inconsistent energy levels.", 
        animation: require('../assets/animations/fight.json'),
        tip: "Focus on finding common ground and being patient with each other's differences.",
        color: '#FF7F50', // Coral
        secondaryColor: '#FF3B30' // Red
      };
    } else {
      return { 
        emoji: "🚨",
        name: "Red Flag Roulette",
        description: "Red flags everywhere 🚩. This bond is either one-sided, draining, or built on misunderstandings. Might be time to let go.", 
        animation: require('../assets/animations/missyou.json'),
        tip: 'Reflect on whether this bond is healthy for you. Sometimes, letting go is the best option.',
        color: '#FF3B30', // Red
        secondaryColor: '#FF7F50' // Coral
      };
    }
  };

  const bondInfo = getBondInfo(bondPercentage);
  
  const [fontsLoaded] = useFonts({
    'custom-font': require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
    'custom-font-bold': require("../assets/fonts/Quicksand/static/Quicksand-Bold.ttf")
  });

  if (!fontsLoaded) {
    return null;
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LottieView
          source={require('../assets/animations/Animation - 1740152308767.json')}
          autoPlay
          loop
          style={styles.loadingAnimation}
        />
        <Text style={styles.loadingText}>Calculating your bond...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#0A0A0A', '#121212', '#1A1A1A']}
        style={styles.container}
      >
        <Image 
          source={{ uri: friendDetails?.profilePicture || DEFAULT_PROFILE_PIC }}
          style={styles.backgroundImage} 
          blurRadius={20}
        />
        <BlurView intensity={90} style={styles.blurOverlay} tint="dark" />
        
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.headerContainer}>
            <TouchableOpacity 
              style={styles.backButton} 
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={28} color="#5AC8FA" />
            </TouchableOpacity>
            <Text style={styles.header}>Bond Analysis</Text>
            <View style={styles.headerPlaceholder} />
          </View>

          <View style={styles.profileCard}>
            <LinearGradient
              colors={['#FF7F50', '#FF6347']}
              style={styles.profileImageGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Image
                source={{ uri: friendDetails?.profilePicture || DEFAULT_PROFILE_PIC }}
                style={styles.profileImage}
              />
            </LinearGradient>
            <View style={styles.nameContainer}>
              <Text style={styles.name}>{friendName || 'Friend'}</Text>
              {friendDetails?.city && (
                <View style={styles.locationContainer}>
                  <Ionicons name="location" size={14} color="#5AC8FA" />
                  <Text style={styles.location}>{friendDetails.city}</Text>
                </View>
              )}
            </View>
          </View>

          <View style={[styles.bondCard, { borderColor: bondInfo.color }]}>
            <View style={styles.bondTitleContainer}>
              <Text style={styles.bondLabel}>Your Bond</Text>
              <Text style={[styles.bondName, { color: bondInfo.color }]}>
                {bondInfo.emoji} {bondInfo.name}
              </Text>
            </View>
            
            <View style={styles.bondProgressContainer}>
              <View style={styles.progressTextContainer}>
                <Text style={styles.connectionText}>Connection Level</Text>
                <Text style={[styles.percentText, { color: bondInfo.color }]}>{bondPercentage}%</Text>
              </View>
              
              <View style={styles.bondBarContainer}>
                <LinearGradient
                  colors={[bondInfo.color, bondInfo.secondaryColor]}
                  style={[styles.bondBar, { width: `${bondPercentage}%` }]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                />
              </View>
            </View>
          </View>

          <View style={[styles.bondInfoCard, { borderColor: bondInfo.color }]}>
            <LottieView
              source={bondInfo.animation}
              autoPlay
              loop
              style={styles.animation}
            />
            
            <Text style={[styles.bondDescriptionTitle, { color: bondInfo.color }]}>What This Means</Text>
            <Text style={styles.bondDescription}>
              {bondInfo.description}
            </Text>
          </View>

          <View style={[styles.tipCard, { borderColor: '#5AC8FA' }]}>
            <View style={styles.tipHeader}>
              <Ionicons name="bulb" size={24} color="#5AC8FA" />
              <Text style={[styles.tipTitle, { color: '#5AC8FA' }]}>Relationship Insight</Text>
            </View>
            <Text style={styles.tipText}>
              {bondInfo.tip}
            </Text>
          </View>

          <TouchableOpacity 
            style={[styles.viewProfileButton, { 
              backgroundColor: bondInfo.color,
              shadowColor: bondInfo.color 
            }]} 
            onPress={() => router.push({ pathname: 'view', params: { friendName, friendId } })}
            activeOpacity={0.8}
          >
            <Text style={styles.viewProfileText}>View Full Profile</Text>
            <Ionicons name="person" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#000000',
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.15,
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000000',
  },
  loadingAnimation: {
    width: 200,
    height: 200,
  },
  loadingText: {
    color: '#5AC8FA',
    fontSize: 18,
    marginTop: 16,
    fontFamily: 'custom-font',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginTop: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(90, 200, 250, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(90, 200, 250, 0.3)',
  },
  headerPlaceholder: {
    width: 40,
  },
  header: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'custom-font-bold',
    textShadowColor: 'rgba(90, 200, 250, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    backgroundColor: 'rgba(30, 30, 30, 0.7)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#5AC8FA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  profileImageGradient: {
    width: width * 0.22,
    height: width * 0.22,
    borderRadius: width * 0.11,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 2,
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: width * 0.11,
    borderWidth: 2,
    borderColor: '#000000',
  },
  nameContainer: {
    marginLeft: 16,
    flex: 1,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'custom-font-bold',
    marginBottom: 6,
    textShadowColor: 'rgba(255, 255, 255, 0.1)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(90, 200, 250, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  location: {
    fontSize: 14,
    color: '#5AC8FA',
    fontFamily: 'custom-font',
    marginLeft: 4,
  },
  bondCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 24,
    backgroundColor: 'rgba(30, 30, 30, 0.7)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#FF7F50',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  bondTitleContainer: {
    marginBottom: 20,
  },
  bondLabel: {
    fontSize: 16,
    color: '#A0A0A0',
    fontFamily: 'custom-font',
    marginBottom: 8,
  },
  bondName: {
    fontSize: 24,
    fontWeight: '700',
    fontFamily: 'custom-font-bold',
    textShadowColor: 'rgba(255, 127, 80, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  bondProgressContainer: {
    marginTop: 8,
  },
  progressTextContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  connectionText: {
    fontSize: 16,
    color: '#E0E0E0',
    fontFamily: 'custom-font',
  },
  percentText: {
    fontSize: 20,
    fontWeight: '700',
    fontFamily: 'custom-font-bold',
  },
  bondBarContainer: {
    height: 12,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    overflow: 'hidden',
  },
  bondBar: {
    height: '100%',
    borderRadius: 8,
  },
  bondInfoCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 24,
    backgroundColor: 'rgba(30, 30, 30, 0.7)',
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  animation: {
    width: 160,
    height: 160,
    marginBottom: 16,
  },
  bondDescriptionTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'custom-font-bold',
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  bondDescription: {
    fontSize: 16,
    lineHeight: 24,
    color: '#E0E0E0',
    fontFamily: 'custom-font',
    textAlign: 'left',
  },
  tipCard: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 24,
    backgroundColor: 'rgba(30, 30, 30, 0.7)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  tipTitle: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: 'custom-font-bold',
    marginLeft: 10,
  },
  tipText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#E0E0E0',
    fontFamily: 'custom-font',
  },
  viewProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginTop: 30,
    marginBottom: 10,
    padding: 18,
    borderRadius: 50,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  viewProfileText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: 'custom-font-bold',
    marginRight: 8,
  },
});

export default BondScoreScreen;