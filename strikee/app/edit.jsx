import { useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  View,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  TextInput,
  Image,
  ScrollView,
  Alert,
  Modal,
  FlatList,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Animated,
} from "react-native";
import { MaterialIcons, Ionicons, Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useFonts } from "expo-font";
import { getAuth } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { firestore } from "./firebase";
import { LinearGradient } from "expo-linear-gradient";

const UpdateProfile = () => {
  const { width, height } = Dimensions.get("window");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState("");
  const [image, setImage] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedCharacter, setSelectedCharacter] = useState(null);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [gender, setGender] = useState("male");
  const fadeAnim = useState(new Animated.Value(0))[0];

  const characters = {
    "Nicky/Nicole": {
      male: { 
        name: "Nicky", 
        image: require("../assets/images/avatars/nicky.jpg"),
        traits: "Hyper-focused, goal-oriented, always busy with something",
        quote: "Let's get it done – no excuses."
      },
      female: { 
        name: "Nicole", 
        image: require("../assets/images/avatars/nicole.jpg"),
        traits: "Hyper-focused, goal-oriented, always busy with something",
        quote: "Let's get it done – no excuses."
      },
    },
    "Sara/Saran": {
      male: { 
        name: "Saran", 
        image: require("../assets/images/avatars/saran.jpg"),
        traits: "Gentle, emotionally intelligent, calming presence in chaos",
        quote: "Talk to me – I'm here for you."
      },
      female: { 
        name: "Sara", 
        image: require("../assets/images/avatars/sara.jpg"),
        traits: "Gentle, emotionally intelligent, calming presence in chaos",
        quote: "Talk to me – I'm here for you."
      },
    },
    "Ajju/Ajay": {
      male: { 
        name: "Ajay", 
        image: require("../assets/images/avatars/ajay.jpg"),
        traits: "Funny, witty, always lightening the mood",
        quote: "Chill yaar, life's too short to be serious!"
      },
      female: { 
        name: "Ajju", 
        image: require("../assets/images/avatars/ajju.jpg"),
        traits: "Funny, witty, always lightening the mood",
        quote: "Chill yaar, life's too short to be serious!"
      },
    },
    "Kai/Kairav": {
      male: { 
        name: "Kai", 
        image: require("../assets/images/avatars/kai.jpg"),
        traits: "Inventive, clever, loves building things and solving problems",
        quote: "What if we tried it this way?"
      },
      female: { 
        name: "Kiran", 
        image: require("../assets/images/avatars/kiran.jpg"),
        traits: "Inventive, clever, loves building things and solving problems",
        quote: "What if we tried it this way?"
      },
    },
    "Lina/Leo": {
      male: { 
        name: "Leo", 
        image: require("../assets/images/avatars/leo.jpeg"),
        traits: "Romantic, imaginative, sensitive, poetic",
        quote: "There's beauty in everything."
      },
      female: { 
        name: "Lina", 
        image: require("../assets/images/avatars/lina.jpeg"),
        traits: "Romantic, imaginative, sensitive, poetic",
        quote: "There's beauty in everything."
      },
    },
    "Zayn/Zayna": {
      male: { 
        name: "Zayn", 
        image: require("../assets/images/avatars/zayn.jpg"),
        traits: "Confident, assertive, protective. Leads without forcing it",
        quote: "Let's go – we've got this!"
      },
      female: { 
        name: "Zayna", 
        image: require("../assets/images/avatars/zyana.jpg"),
        traits: "Confident, assertive, protective. Leads without forcing it",
        quote: "Let's go – we've got this!"
      },
    },
    "Tara/Taran": {
      male: { 
        name: "Taran", 
        image: require("../assets/images/avatars/taran.jpg"),
        traits: "Fierce, independent, doesn't follow rules blindly",
        quote: "I don't follow rules – I make my own."
      },
      female: { 
        name: "Tara", 
        image: require("../assets/images/avatars/tara.jpg"),
        traits: "Fierce, independent, doesn't follow rules blindly",
        quote: "I don't follow rules – I make my own."
      },
    },
    "Milo/Milan": {
      male: { 
        name: "Milan", 
        image: require("../assets/images/avatars/milan.jpg"),
        traits: "Smart, observant, introverted, analytical",
        quote: "I'll figure it out."
      },
      female: { 
        name: "Milo", 
        image: require("../assets/images/avatars/milo.jpg"),
        traits: "Smart, observant, introverted, analytical",
        quote: "I'll figure it out."
      },
    },
    "Rhea/Rayan": {
      male: { 
        name: "Rayan", 
        image: require("../assets/images/avatars/rayan.jpg"),
        traits: "Energetic, outgoing, a master at making friends and hosting events",
        quote: "Everyone's invited!"
      },
      female: { 
        name: "Rhea", 
        image: require("../assets/images/avatars/rhea.jpg"),
        traits: "Energetic, outgoing, a master at making friends and hosting events",
        quote: "Everyone's invited!"
      },
    },
    "Dev": {
      male: { 
        name: "Dev", 
        image: require("../assets/images/avatars/dev.jpg"),
        traits: "Wise, grounded, reflective, a deep thinker",
        quote: "Everything happens for a reason."
      },
      female: { 
        name: "Diya", 
        image: require("../assets/images/avatars/diya.jpg"),
        traits: "Wise, grounded, reflective, a deep thinker",
        quote: "Everything happens for a reason."
      },
    }
  };

  const [fontsLoaded] = useFonts({
    PoppinsLight: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
    PoppinsRegular: require("../assets/fonts/Quicksand/static/Quicksand-Regular.ttf"),
    PoppinsMedium: require("../assets/fonts/Quicksand/static/Quicksand-Medium.ttf"),
    PoppinsSemiBold: require("../assets/fonts/Quicksand/static/Quicksand-SemiBold.ttf"),
  });

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const router = useRouter();

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "#000",
    },
    gradientBackground: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      height: height * 0.3,
      backgroundColor: "#000",
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: width * 0.05,
      paddingTop: StatusBar.currentHeight + 10,
      paddingBottom: 20,
    },
    headerAction: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(0, 150, 255, 0.2)",
      justifyContent: "center",
      alignItems: "center",
    },
    title: {
      fontSize: 20,
      fontFamily: "PoppinsSemiBold",
      color: "#00a2ff",
      textAlign: "center",
    },
    contentContainer: {
      flex: 1,
      marginTop: 10,
    },
    card: {
      backgroundColor: "#111",
      borderRadius: 16,
      marginHorizontal: width * 0.05,
      paddingHorizontal: width * 0.06,
      paddingVertical: height * 0.03,
      borderWidth: 1,
      borderColor: "#222",
      marginBottom: 20,
    },
    profileSection: {
      alignItems: "center",
      marginBottom: height * 0.02,
    },
    avatarHeader: {
      width: "100%",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 16,
      fontFamily: "PoppinsMedium",
      color: "#00a2ff",
    },
    seeAllText: {
      fontSize: 14,
      fontFamily: "PoppinsRegular",
      color: "#00a2ff",
    },
    profileImagesContainer: {
      flexDirection: "row",
      justifyContent: "space-around",
      width: "100%",
      marginTop: 10,
    },
    profileImageColumn: {
      alignItems: "center",
      width: "45%",
    },
    profileImageWrapper: {
      width: width * 0.32,
      height: width * 0.32,
      borderRadius: width * 0.16,
      padding: 4,
      backgroundColor: "#222",
      borderWidth: 2,
      borderColor: "#00a2ff",
    },
    profileImageContainer: {
      width: "100%",
      height: "100%",
      borderRadius: width * 0.16,
      overflow: "hidden",
      position: "relative",
    },
    profileImage: {
      width: "100%",
      height: "100%",
      borderRadius: width * 0.16,
    },
    editIconOverlay: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: "rgba(0, 162, 255, 0.8)",
      height: "30%",
      justifyContent: "center",
      alignItems: "center",
    },
    imageTypeLabel: {
      fontSize: 13,
      fontFamily: "PoppinsRegular",
      color: "#888",
      marginTop: 10,
    },
    formSection: {
      marginTop: 15,
    },
    formLabel: {
      fontSize: 14,
      fontFamily: "PoppinsMedium",
      color: "#00a2ff",
      marginBottom: 6,
      marginLeft: 4,
    },
    inputContainer: {
      backgroundColor: "#222",
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: "#333",
    },
    inputContainerFocused: {
      backgroundColor: "#222",
      borderRadius: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
      marginBottom: 16,
      borderWidth: 2,
      borderColor: "#00a2ff",
    },
    inputIcon: {
      marginRight: 12,
      color: "#00a2ff",
    },
    input: {
      flex: 1,
      color: "#fff",
      fontSize: 15,
      fontFamily: "PoppinsRegular",
      padding: 0,
    },
    buttonContainer: {
      marginTop: 8,
      marginBottom: 20,
    },
    saveButton: {
      backgroundColor: "#00a2ff",
      borderRadius: 12,
      height: height * 0.065,
      justifyContent: "center",
      alignItems: "center",
    },
    saveButtonText: {
      fontSize: 16,
      color: "#000",
      fontFamily: "PoppinsMedium",
    },
    modalContainer: {
      flex: 1,
      backgroundColor: "#000",
    },
    modalHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: "#222",
      backgroundColor: "#111",
    },
    modalTitle: {
      fontSize: 18,
      fontFamily: "PoppinsMedium",
      color: "#00a2ff",
      flex: 1,
      textAlign: "center",
    },
    modalCloseButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: "#222",
      justifyContent: "center",
      alignItems: "center",
    },
    avatarGrid: {
      paddingHorizontal: 12,
      paddingVertical: 16,
    },
    avatarItem: {
      margin: 8,
      borderRadius: 16,
      overflow: "hidden",
      backgroundColor: "#111",
      borderWidth: 1,
      borderColor: "#222",
    },
    avatarItemSelected: {
      margin: 8,
      borderRadius: 16,
      overflow: "hidden",
      backgroundColor: "#111",
      borderWidth: 2,
      borderColor: "#00a2ff",
    },
    avatarImage: {
      width: width * 0.39,
      height: width * 0.39,
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
    },
    avatarInfo: {
      padding: 12,
      backgroundColor: "#111",
    },
    avatarName: {
      fontSize: 16,
      fontFamily: "PoppinsMedium",
      color: "#00a2ff",
      marginBottom: 4,
    },
    avatarDescription: {
      fontSize: 12,
      color: "#888",
      fontFamily: "PoppinsLight",
      marginBottom: 4,
    },
    avatarQuote: {
      fontSize: 11,
      color: "#00a2ff",
      fontFamily: "PoppinsLight",
      fontStyle: "italic",
    },
    genderToggle: {
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: 16,
      backgroundColor: '#222',
      borderRadius: 20,
      padding: 4,
    },
    genderOption: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 16,
      alignItems: 'center',
    },
    genderOptionActive: {
      backgroundColor: '#00a2ff',
    },
    genderText: {
      fontFamily: 'PoppinsMedium',
      color: '#888',
    },
    genderTextActive: {
      color: '#000',
    },
    loadingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(0,0,0,0.8)",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 1000,
    },
    loadingContent: {
      backgroundColor: "#111",
      padding: 24,
      borderRadius: 16,
      alignItems: "center",
      borderWidth: 1,
      borderColor: "#222",
    },
    loadingText: {
      marginTop: 16,
      fontSize: 16,
      fontFamily: "PoppinsRegular",
      color: "#00a2ff",
    },
    noFontsContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "#000",
    },
  });

  const handleSave = async () => {
    if (!name || !email) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    try {
      setLoading(true);
      const auth = getAuth();
      const user = auth.currentUser;
      
      if (user) {
        const userDoc = doc(firestore, "users", user.uid);
        
        const userData = {
          name,
          email,
          dob: dob || null,
          city: city || null,
          profileImage: image || null,
          avatar: selectedImage ? characters[selectedCharacter.key][gender].image : null,
          character: selectedCharacter || null,
          gender,
          updatedAt: new Date(),
        };

        await setDoc(userDoc, userData, { merge: true });
        
        setTimeout(() => {
          setLoading(false);
          Alert.alert(
            "Profile Updated", 
            "Your profile has been updated successfully!",
            [{ text: "OK", onPress: () => router.push("/home") }]
          );
        }, 1000);
      }
    } catch (err) {
      setLoading(false);
      console.error("Update error:", err);
      Alert.alert("Update Failed", "We couldn't update your profile. Please try again.");
    }
  };

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.granted) {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (!result.canceled) {
        setImage(result.assets[0].uri);
      }
    }
  };

  const selectCharacter = (characterKey) => {
    const character = characters[characterKey][gender];
    setSelectedCharacter({
      name: character.name,
      traits: character.traits,
      quote: character.quote,
      key: characterKey
    });
    setSelectedImage(character.image);
    setModalVisible(false);
  };

  const renderAvatarItem = ({ item }) => {
    const character = characters[item][gender];
    return (
      <TouchableOpacity
        onPress={() => selectCharacter(item)}
        activeOpacity={0.8}
        style={
          selectedCharacter?.key === item
            ? styles.avatarItemSelected
            : styles.avatarItem
        }
      >
        <Image source={character.image} style={styles.avatarImage} />
        <View style={styles.avatarInfo}>
          <Text style={styles.avatarName}>{character.name}</Text>
          <Text style={styles.avatarDescription}>{character.traits}</Text>
          <Text style={styles.avatarQuote}>"{character.quote}"</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.noFontsContainer}>
        <ActivityIndicator size="large" color="#00a2ff" />
      </View>
    );
  }

  const characterKeys = Object.keys(characters);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar barStyle="light-content" backgroundColor="#000" translucent />
      <View style={styles.container}>
        <View style={styles.gradientBackground} />
        
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.headerAction} 
            onPress={() => router.back()}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={24} color="#00a2ff" />
          </TouchableOpacity>
          <Text style={styles.title}>Edit Profile</Text>
          <View style={{ width: 40 }} />
        </View>

        <Animated.View 
          style={[
            styles.contentContainer, 
            { opacity: fadeAnim, transform: [{ translateY: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0]
            })}] }
          ]}
        >
          <ScrollView 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 30 }}
          >
            <View style={styles.card}>
              <View style={styles.profileSection}>
                <View style={styles.avatarHeader}>
                  <Text style={styles.sectionTitle}>Profile Images</Text>
                </View>
                <View style={styles.profileImagesContainer}>
                  <View style={styles.profileImageColumn}>
                    <View style={styles.profileImageWrapper}>
                      <View style={styles.profileImageContainer}>
                        <Image
                          source={
                            image
                              ? { uri: image }
                              : require("../assets/images/logo_transparent.png")
                          }
                          style={styles.profileImage}
                        />
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={pickImage}
                          style={styles.editIconOverlay}
                        >
                          <Feather name="camera" size={16} color="white" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <Text style={styles.imageTypeLabel}>Profile Photo</Text>
                  </View>
                  
                  <View style={styles.profileImageColumn}>
                    <View style={styles.profileImageWrapper}>
                      <View style={styles.profileImageContainer}>
                        <Image
                          source={
                            selectedImage
                              ? selectedImage
                              : require("../assets/images/logo_transparent.png")
                          }
                          style={styles.profileImage}
                        />
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => setModalVisible(true)}
                          style={styles.editIconOverlay}
                        >
                          <Feather name="edit-2" size={16} color="white" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <Text style={styles.imageTypeLabel}>Game Avatar</Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Personal Information</Text>
              <View style={styles.formSection}>
                <Text style={styles.formLabel}>Full Name *</Text>
                <View style={focusedField === 'name' ? styles.inputContainerFocused : styles.inputContainer}>
                  <Feather name="user" size={18} color="#00a2ff" style={styles.inputIcon} /> 
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Enter your full name"
                    placeholderTextColor="#555"
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>

                <Text style={styles.formLabel}>Email Address *</Text>
                <View style={focusedField === 'email' ? styles.inputContainerFocused : styles.inputContainer}>
                  <Feather name="mail" size={18} color="#00a2ff" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Enter your email address"
                    placeholderTextColor="#555"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>

                <Text style={styles.formLabel}>Date of Birth</Text>
                <View style={focusedField === 'dob' ? styles.inputContainerFocused : styles.inputContainer}>
                  <Feather name="calendar" size={18} color="#00a2ff" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={dob}
                    onChangeText={setDob}
                    placeholder="MM/DD/YYYY"
                    placeholderTextColor="#555"
                    onFocus={() => setFocusedField('dob')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>

                <Text style={styles.formLabel}>City</Text>
                <View style={focusedField === 'city' ? styles.inputContainerFocused : styles.inputContainer}>
                  <Feather name="map-pin" size={18} color="#00a2ff" style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    value={city}
                    onChangeText={setCity}
                    placeholder="Enter your city"
                    placeholderTextColor="#555"
                    onFocus={() => setFocusedField('city')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
              </View>

              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSave}
                  activeOpacity={0.85}
                >
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </Animated.View>

        <Modal
          animationType="slide"
          transparent={false}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity 
                style={styles.modalCloseButton} 
                onPress={() => setModalVisible(false)}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={22} color="#00a2ff" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Choose Your Character</Text>
              <View style={{ width: 36 }} />
            </View>

            <View style={styles.genderToggle}>
              <TouchableOpacity
                style={[styles.genderOption, gender === 'male' && styles.genderOptionActive]}
                onPress={() => setGender('male')}
              >
                <Text style={[styles.genderText, gender === 'male' && styles.genderTextActive]}>Male</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.genderOption, gender === 'female' && styles.genderOptionActive]}
                onPress={() => setGender('female')}
              >
                <Text style={[styles.genderText, gender === 'female' && styles.genderTextActive]}>Female</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={characterKeys}
              renderItem={renderAvatarItem}
              keyExtractor={(item) => item}
              numColumns={2}
              contentContainerStyle={styles.avatarGrid}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </Modal>

        {loading && (
          <View style={styles.loadingOverlay}>
            <View style={styles.loadingContent}>
              <ActivityIndicator size="large" color="#00a2ff" />
              <Text style={styles.loadingText}>Updating your profile...</Text>
            </View>
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

export default UpdateProfile;