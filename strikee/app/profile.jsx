import React, { useState, useEffect } from "react";
import {
  View,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
} from "react-native";
import { FontAwesome, MaterialIcons, Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { useRouter } from "expo-router";
import { getAuth, onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { firestore } from "./firebase";
import { LinearGradient } from "expo-linear-gradient";

// Character data
const characters = {
  "Nicky/Nicole": {
    male: { name: "Nicky", image: require("../assets/images/avatars/nicky.jpg") },
    female: { name: "Nicole", image: require("../assets/images/avatars/nicole.jpg") },
    traits: "Hyper-focused, goal-oriented, always busy with something",
    quote: "Let's get it done – no excuses."
  },
  "Sara/Saran": {
    male: { name: "Saran", image: require("../assets/images/avatars/saran.jpg") },
    female: { name: "Sara", image: require("../assets/images/avatars/sara.jpg") },
    traits: "Gentle, emotionally intelligent, calming presence in chaos",
    quote: "Talk to me – I'm here for you."
  },
  "Ajju/Ajay": {
    male: { name: "Ajay", image: require("../assets/images/avatars/ajay.jpg") },
    female: { name: "Ajju", image: require("../assets/images/avatars/ajju.jpg") },
    traits: "Funny, witty, always lightening the mood",
    quote: "Chill yaar, life's too short to be serious!"
  },
  "Kai/Kairav": {
    male: { name: "Kai", image: require("../assets/images/avatars/kai.jpg") },
    female: { name: "Kiran", image: require("../assets/images/avatars/kiran.jpg") },
    traits: "Inventive, clever, loves building things and solving problems",
    quote: "What if we tried it this way?"
  },
  "Lina/Leo": {
    male: { name: "Leo", image: require("../assets/images/avatars/leo.jpeg") },
    female: { name: "Lina", image: require("../assets/images/avatars/lina.jpeg") },
    traits: "Romantic, imaginative, sensitive, poetic",
    quote: "There's beauty in everything."
  },
  "Zayn/Zayna": {
    male: { name: "Zayn", image: require("../assets/images/avatars/zayn.jpg") },
    female: { name: "Zayna", image: require("../assets/images/avatars/zyana.jpg") },
    traits: "Confident, assertive, protective. Leads without forcing it",
    quote: "Let's go – we've got this!"
  },
  "Tara/Taran": {
    male: { name: "Taran", image: require("../assets/images/avatars/taran.jpg") },
    female: { name: "Tara", image: require("../assets/images/avatars/tara.jpg") },
    traits: "Fierce, independent, doesn't follow rules blindly",
    quote: "I don't follow rules – I make my own."
  },
  "Milo/Milan": {
    male: { name: "Milan", image: require("../assets/images/avatars/milan.jpg") },
    female: { name: "Milo", image: require("../assets/images/avatars/milo.jpg") },
    traits: "Smart, observant, introverted, analytical",
    quote: "I'll figure it out."
  },
  "Rhea/Rayan": {
    male: { name: "Rayan", image: require("../assets/images/avatars/rayan.jpg") },
    female: { name: "Rhea", image: require("../assets/images/avatars/rhea.jpg") },
    traits: "Energetic, outgoing, a master at making friends and hosting events",
    quote: "Everyone's invited!"
  },
  "Dev": {
    male: { name: "Dev", image: require("../assets/images/avatars/dev.jpg") },
    female: { name: "Diya", image: require("../assets/images/avatars/diya.jpg") },
    traits: "Wise, grounded, reflective, a deep thinker",
    quote: "Everything happens for a reason."
  }
};

const Profile = () => {
  const [fontsLoaded] = useFonts({
    CustomFont: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
  });

  const { width, height } = Dimensions.get("window");
  const router = useRouter();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [characterData, setCharacterData] = useState(null);
  
  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = doc(firestore, "users", user.uid);
          const userSnapshot = await getDoc(userDoc);
          if (userSnapshot.exists()) {
            const userData = userSnapshot.data();
            setProfile(userData);
            
            // Process character data based on selectedCharacterName
            if (userData.selectedCharacterName && characters[userData.selectedCharacterName]) {
              const charKey = userData.selectedCharacterName;
              const gender = userData.gender?.toLowerCase() === "male" ? "male" : "female";
              
              // Select the appropriate character based on gender
              const selectedCharacter = characters[charKey][gender];
              
              if (selectedCharacter) {
                setCharacterData({
                  ...selectedCharacterName,
                  traits: characters[charKey].traits,
                  quote: characters[charKey].quote
                });
              }
            }
          } else {
            console.error("No such document!");
          }
        } catch (error) {
          console.error("Error fetching profile:", error);
          Alert.alert("Error", "Failed to fetch profile data.");
        } finally {
          setLoading(false);
        }
      } else {
        router.push("login");
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    const auth = getAuth();
    try {
      await signOut(auth);
      router.push("login");
    } catch (error) {
      console.error("Logout failed:", error);
      Alert.alert("Error", "Failed to logout. Please try again.");
    }
  };

  const confirmLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", onPress: handleLogout, style: "destructive" },
    ]);
  };

  const navigateToSettings = () => {
    // Navigate to settings page
    router.push("settings");
  };

  if (loading || !fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="lightblue" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={60} color="#FF6347" />
        <Text style={styles.errorTitle}>No Profile Data Found</Text>
        <TouchableOpacity 
          style={styles.errorButton} 
          onPress={() => router.push("login")}
        >
          <Text style={styles.errorButtonText}>Return to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#121212', '#1a1a1a', '#1f1f1f']}
        style={styles.container}
      >
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButtonContainer} 
            onPress={() => router.back()}
          >
            <FontAwesome name="arrow-left" style={styles.backButton} />
          </TouchableOpacity>
          <Text style={styles.title}>My Profile</Text>
          <TouchableOpacity 
            style={styles.settingsButton} 
            onPress={navigateToSettings}
          >
            <Ionicons name="settings-outline" style={styles.settingsIcon} />
          </TouchableOpacity>
        </View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.profileHeader}>
            <View style={styles.profileImageContainer}>
              <Image
                source={{
                  uri:
                    profile.image ||
                    "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg",
                }}
                style={styles.profileImage}
              />
              <TouchableOpacity 
                style={styles.editProfileImageButton}
                onPress={() => router.push("edit")}
              >
                <MaterialIcons name="photo-camera" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.nameContainer}>
              <Text style={styles.profileName}>{profile.name}</Text>
              <Text style={styles.profileLocation}>
                <Ionicons name="location-outline" size={16} color="#A0A0A0" />
                {" "}{profile.city}
              </Text>
            </View>

            <View style={styles.characterContainer}>
              {characterData ? (
                <>
                  <Image
                    source={profile.selectedCharacter}
                    style={styles.characterImage}
                  />
                  <Text style={styles.characterName}>{profile.selectedCharacterName}</Text>
                  <Text style={styles.characterLabel}>Character</Text>
                </>
              ) : (
                <>
                  <Image
                    source={profile.selectedCharacter}
                    style={styles.characterImage}
                  />
                    <Text style={styles.characterName}>{profile.selectedCharacterName}</Text>
                    
                </>
              )}
            </View>
          </View>

          <View style={styles.infoSection}>
            <Text style={styles.sectionTitle}>Profile Information</Text>
            
            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Ionicons name="person-outline" size={22} color="lightblue" style={styles.infoIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Full Name</Text>
                  <Text style={styles.infoText}>{profile.name}</Text>
                </View>
              </View>
            </View>
            
            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={22} color="lightblue" style={styles.infoIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Date of Birth</Text>
                  <Text style={styles.infoText}>{profile.dob}</Text>
                </View>
              </View>
            </View>
            
            <View style={styles.infoBox}>
              <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={22} color="lightblue" style={styles.infoIcon} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>City</Text>
                  <Text style={styles.infoText}>{profile.city}</Text>
                </View>
              </View>
            </View>

            {characterData && (
              <View style={styles.infoBox}>
                <View style={styles.infoRow}>
                  <Ionicons name="sparkles-outline" size={22} color="lightblue" style={styles.infoIcon} />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Character Traits</Text>
                    <Text style={styles.infoText}>{characterData.traits}</Text>
                  </View>
                </View>
              </View>
            )}
            
            {characterData && (
              <View style={styles.infoBox}>
                <View style={styles.infoRow}>
                  <Ionicons name="chatbubble-ellipses-outline" size={22} color="lightblue" style={styles.infoIcon} />
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>Character Quote</Text>
                    <Text style={styles.infoText}>"{characterData.quote}"</Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          <View style={styles.actionButtonsContainer}>
          
            
            <TouchableOpacity 
              style={styles.logoutButton} 
              onPress={confirmLogout}
            >
              <Ionicons name="log-out-outline" size={20} color="#FFF" />
              <Text style={styles.logoutText}>Logout</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#121212",
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    color: "#FFF",
    fontFamily: "CustomFont",
    marginTop: 16,
    textAlign: "center",
  },
  errorButton: {
    marginTop: 24,
    backgroundColor: "lightblue",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    width: "80%",
  },
  errorButtonText: {
    fontSize: 16,
    color: "white",
    fontFamily: "CustomFont",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 16,
  },
  backButtonContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  backButton: {
    color: "white",
    fontSize: 18,
  },
  title: {
    fontSize: 20,
    color: "white",
    fontFamily: "CustomFont",
    fontWeight: "600",
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  settingsIcon: {
    color: "white",
    fontSize: 22,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  profileHeader: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  profileImageContainer: {
    position: "relative",
    marginBottom: 16,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderColor: "lightblue",
    borderWidth: 3,
  },
  editProfileImageButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "lightblue",
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#121212",
  },
  nameContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  profileName: {
    fontSize: 22,
    color: "white",
    fontFamily: "CustomFont",
    fontWeight: "600",
    marginBottom: 4,
  },
  profileLocation: {
    fontSize: 14,
    color: "#A0A0A0",
    fontFamily: "CustomFont",
  },
  characterContainer: {
    alignItems: "center",
  },
  characterImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderColor: "lightblue",
    borderWidth: 3,
    marginBottom: 4,
  },
  characterName: {
    fontSize: 16,
    color: "white",
    fontFamily: "CustomFont",
    fontWeight: "600",
    marginBottom: 2,
  },
  characterLabel: {
    fontSize: 14,
    color: "#A0A0A0",
    fontFamily: "CustomFont",
  },
  infoSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    color: "white",
    fontFamily: "CustomFont",
    fontWeight: "600",
    marginBottom: 16,
    paddingLeft: 8,
  },
  infoBox: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    marginBottom: 12,
    padding: 16,
    borderLeftWidth: 3,
    borderLeftColor: "lightblue",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  infoIcon: {
    marginRight: 14,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: "#A0A0A0",
    fontFamily: "CustomFont",
    marginBottom: 4,
  },
  infoText: {
    fontSize: 16,
    color: "white",
    fontFamily: "CustomFont",
  },
  actionButtonsContainer: {
    marginTop: 8,
    paddingHorizontal: 8,
  },
  editProfileButton: {
    backgroundColor: "lightblue",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 12,
  },
  editProfileText: {
    fontSize: 16,
    color: "white",
    fontFamily: "CustomFont",
    marginLeft: 8,
  },
  logoutButton: {
    backgroundColor: "#FF4757",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 10,
  },
  logoutText: {
    fontSize: 16,
    color: "white",
    fontFamily: "CustomFont",
    marginLeft: 8,
  },
});

export default Profile;