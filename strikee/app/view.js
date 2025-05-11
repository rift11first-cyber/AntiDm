import React, { useState, useEffect } from "react";
import {
  View,
  Dimensions,
  StyleSheet,
  Text,
  Image,
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StatusBar,
  TouchableOpacity,
} from "react-native";
import { useFonts } from "expo-font";
import { useLocalSearchParams, useRouter } from "expo-router";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, FontAwesome } from "@expo/vector-icons";

const ProfileView = () => {
  const [fontsLoaded] = useFonts({
    CustomFont: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
  });

  const { width, height } = Dimensions.get("window");
  const { friendId } = useLocalSearchParams(); // Get friendId from the navigation params
  const router = useRouter();
  const [profile, setProfile] = useState({
    name: "",
    dob: "",
    city: "",
    profile_image: "",
    followers: 0,
    bio: "",
    character_image: "",
  });
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);

  const db = getFirestore();
  const auth = getAuth();

  // Fetch user details from Firestore using friendId
  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const userDoc = await getDoc(doc(db, "users", friendId));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setProfile({
            name: userData.name || "",
            dob: userData.dob || "",
            city: userData.city || "",
            profile_image:
              userData.profilePicture ||
              "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg",
            followers: userData.followers || 0,
            bio: userData.bio || "No bio available",
            character_image:
              userData.characterImage ||
              "https://i.pinimg.com/736x/82/4d/b0/824db05450ed6305253092e8aedb329f.jpg",
          });

          // Check if current user is following this profile
          // This would need to be implemented with your actual data structure
          setIsFollowing(false); // Default to not following
        } else {
          console.log("User not found");
        }
      } catch (error) {
        console.error("Error fetching user details:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserDetails();
  }, [friendId]);

  const handleFollowToggle = () => {
    setIsFollowing(!isFollowing);
    // Here you would implement the actual follow/unfollow logic with Firebase
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={["#121212", "#1a1a1a", "#1f1f1f"]}
        style={styles.container}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButtonContainer}
            onPress={() => router.back()}
          >
            <FontAwesome name="arrow-left" style={styles.backButton} />
          </TouchableOpacity>
          <Text style={styles.title}>{profile.name}'s Profile</Text>
          <View style={styles.headerPlaceholder}></View>
        </View>

        <View style={styles.profileHeader}>
          <View style={styles.coverPhoto}>
            <LinearGradient
              colors={["rgba(0, 0, 0, 0.3)", "rgba(0, 0, 0, 0.1)"]}
              style={styles.coverGradient}
            />
          </View>

          <View style={styles.profileImageContainer}>
            <Image
              source={{ uri: profile.profile_image }}
              style={styles.profileImage}
              resizeMode="cover"
            />
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{profile.name}</Text>
            <View style={styles.locationContainer}>
              <Ionicons name="location-outline" size={16} color="#A0A0A0" />
              <Text style={styles.locationText}>{profile.city}</Text>
            </View>

            <View style={styles.statsContainer}>
              <View style={styles.characterContainer}>
                <Image
                  source={{ uri: profile.character_image }}
                  style={styles.characterImage}
                  resizeMode="cover"
                />
                <Text style={styles.characterLabel}>Character</Text>
              </View>
            </View>
            <View style={styles.actionsContainer}>
              <TouchableOpacity
                style={styles.messageButton}
                onPress={() =>
                  router.push({
                    pathname: "chatm",
                    params: { friendName: profile.name, friendId: profile.id },
                  })
                }
              >
                <Ionicons name="chatbubble-outline" size={20} color="#FFF" />
                <Text style={styles.actionButtonText}>Message</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>Profile Information</Text>

          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons
                name="person-outline"
                size={22}
                color="#4DA3FF"
                style={styles.infoIcon}
              />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Full Name</Text>
                <Text style={styles.infoText}>{profile.name}</Text>
              </View>
            </View>
          </View>

          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons
                name="calendar-outline"
                size={22}
                color="#4DA3FF"
                style={styles.infoIcon}
              />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Date of Birth</Text>
                <Text style={styles.infoText}>{profile.dob}</Text>
              </View>
            </View>
          </View>

          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <Ionicons
                name="location-outline"
                size={22}
                color="#4DA3FF"
                style={styles.infoIcon}
              />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>City</Text>
                <Text style={styles.infoText}>{profile.city}</Text>
              </View>
            </View>
          </View>
        </View>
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
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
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
  headerPlaceholder: {
    width: 40,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  profileHeader: {
    position: "relative",
  },
  coverPhoto: {
    height: 120,
    width: "100%",
    position: "relative",
  },
  coverGradient: {
    position: "absolute",
    width: "100%",
    height: "100%",
  },
  profileImageContainer: {
    position: "absolute",
    top: 70,
    left: "50%",
    marginLeft: -50,
    zIndex: 10,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#4DA3FF",
  },
  profileInfo: {
    marginTop: 60,
    alignItems: "center",
    paddingHorizontal: 16,
  },
  profileName: {
    fontSize: 22,
    color: "white",
    fontFamily: "CustomFont",
    fontWeight: "600",
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  locationText: {
    fontSize: 14,
    color: "#A0A0A0",
    fontFamily: "CustomFont",
    marginLeft: 4,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    width: "100%",
    paddingHorizontal: 20,
  },
  statItem: {
    alignItems: "center",
    marginRight: 40,
  },
  statValue: {
    fontSize: 18,
    color: "white",
    fontFamily: "CustomFont",
    fontWeight: "600",
  },
  statLabel: {
    fontSize: 14,
    color: "#A0A0A0",
    fontFamily: "CustomFont",
  },
  characterContainer: {
    alignItems: "center",
  },
  characterImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "#4DA3FF",
    marginBottom: 4,
  },
  characterLabel: {
    fontSize: 14,
    color: "#A0A0A0",
    fontFamily: "CustomFont",
  },
  bioContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    width: "100%",
  },
  bioText: {
    fontSize: 14,
    color: "#FFFFFF",
    fontFamily: "CustomFont",
    textAlign: "center",
    lineHeight: 20,
  },
  actionsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 24,
    paddingHorizontal: 16,
    width: "100%",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 25,
    marginHorizontal: 6,
    minWidth: 120,
  },
  followButton: {
    backgroundColor: "#4DA3FF",
  },
  followingButton: {
    backgroundColor: "rgba(77, 163, 255, 0.5)",
  },
  messageButton: {
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 25,
    marginHorizontal: 6,
    minWidth: 120,
  },
  actionButtonText: {
    color: "white",
    fontSize: 14,
    fontFamily: "CustomFont",
    marginLeft: 6,
  },
  infoSection: {
    paddingHorizontal: 16,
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
    borderLeftColor: "#4DA3FF",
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
});

export default ProfileView;
