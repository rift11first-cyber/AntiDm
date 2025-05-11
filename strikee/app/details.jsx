import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { doc, updateDoc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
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
  Alert,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useFonts } from "expo-font";
import { firestore } from './firebase';

const UpdateProfile = () => {
  const { width, height } = Dimensions.get("window");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState("");
  const [image, setImage] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedCharacterName, setSelectedCharacterName] = useState("");
  const [userId, setUserId] = useState("");
  const [testCompleted, setTestCompleted] = useState(false);
  const [testAnswers, setTestAnswers] = useState(Array(10).fill(null));
  const [currentQuestion, setCurrentQuestion] = useState(0);

  // Character data with images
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

  // Personality test questions
  const questions = [
    {
      question: "What's your ideal weekend?",
      options: [
        { text: "Finishing a project", character: "Nicky/Nicole" },
        { text: "Talking to a friend about life", character: "Sara/Saran" },
        { text: "Watching funny reels and chilling", character: "Ajju/Ajay" },
        { text: "Building something new", character: "Kai/Kairav" },
        { text: "Sketching or reading poetry", character: "Lina/Leo" },
        { text: "Leading a team challenge", character: "Zayn/Zayna" },
        { text: "Going to a protest or debating online", character: "Tara/Taran" },
        { text: "Solving puzzles alone", character: "Milo/Milan" },
        { text: "Throwing a party or hangout", character: "Rhea/Rayan" },
        { text: "Walking in nature and thinking", character: "Dev" }
      ]
    },
    {
      question: "What's your vibe at a party?",
      options: [
        { text: "Talking about your goals", character: "Nicky/Nicole" },
        { text: "Checking on someone who seems off", character: "Sara/Saran" },
        { text: "Making everyone laugh", character: "Ajju/Ajay" },
        { text: "Finding people to brainstorm ideas with", character: "Kai/Kairav" },
        { text: "Watching from a corner, romanticizing it all", character: "Lina/Leo" },
        { text: "Naturally leading the party", character: "Zayn/Zayna" },
        { text: "Saying something that shocks people", character: "Tara/Taran" },
        { text: "Noticing small things others don't", character: "Milo/Milan" },
        { text: "Socializing with everyone", character: "Rhea/Rayan" },
        { text: "Having a deep conversation by the balcony", character: "Dev" }
      ]
    },
    {
      question: "People say you're:",
      options: [
        { text: "A machine, always hustling", character: "Nicky/Nicole" },
        { text: "The most understanding person", character: "Sara/Saran" },
        { text: "The class clown", character: "Ajju/Ajay" },
        { text: "Too smart for your age", character: "Kai/Kairav" },
        { text: "Lost in another world", character: "Lina/Leo" },
        { text: "Confident as hell", character: "Zayn/Zayna" },
        { text: "Fearless", character: "Tara/Taran" },
        { text: "Quiet but deadly smart", character: "Milo/Milan" },
        { text: "The social glue", character: "Rhea/Rayan" },
        { text: "An old soul", character: "Dev" }
      ]
    },
    {
      question: "What motivates you?",
      options: [
        { text: "Winning and growing", character: "Nicky/Nicole" },
        { text: "Helping others feel loved", character: "Sara/Saran" },
        { text: "Laughs and joy", character: "Ajju/Ajay" },
        { text: "The thrill of discovery", character: "Kai/Kairav" },
        { text: "Expressing feelings", character: "Lina/Leo" },
        { text: "Responsibility and ambition", character: "Zayn/Zayna" },
        { text: "Breaking limits", character: "Tara/Taran" },
        { text: "Understanding things deeply", character: "Milo/Milan" },
        { text: "Community and people", character: "Rhea/Rayan" },
        { text: "Inner peace and purpose", character: "Dev" }
      ]
    },
    {
      question: "You value…",
      options: [
        { text: "Progress", character: "Nicky/Nicole" },
        { text: "Compassion", character: "Sara/Saran" },
        { text: "Humor", character: "Ajju/Ajay" },
        { text: "Curiosity", character: "Kai/Kairav" },
        { text: "Art", character: "Lina/Leo" },
        { text: "Strength", character: "Zayn/Zayna" },
        { text: "Freedom", character: "Tara/Taran" },
        { text: "Intelligence", character: "Milo/Milan" },
        { text: "Connection", character: "Rhea/Rayan" },
        { text: "Wisdom", character: "Dev" }
      ]
    },
    {
      question: "What's your weakness?",
      options: [
        { text: "Workaholic", character: "Nicky/Nicole" },
        { text: "Takes on others' pain", character: "Sara/Saran" },
        { text: "Can't be serious", character: "Ajju/Ajay" },
        { text: "Overthinks everything", character: "Kai/Kairav" },
        { text: "Gets lost in fantasy", character: "Lina/Leo" },
        { text: "Too bossy at times", character: "Zayn/Zayna" },
        { text: "Too rebellious", character: "Tara/Taran" },
        { text: "Shuts people out", character: "Milo/Milan" },
        { text: "FOMO", character: "Rhea/Rayan" },
        { text: "Too detached", character: "Dev" }
      ]
    },
    {
      question: "Favorite quote vibe?",
      options: [
        { text: "Grind now, shine later.", character: "Nicky/Nicole" },
        { text: "Be kind, always.", character: "Sara/Saran" },
        { text: "Life's a joke — laugh it off!", character: "Ajju/Ajay" },
        { text: "Innovate or die.", character: "Kai/Kairav" },
        { text: "Love lives in the little things.", character: "Lina/Leo" },
        { text: "Lead with power.", character: "Zayn/Zayna" },
        { text: "Rules are meant to be broken.", character: "Tara/Taran" },
        { text: "Think more, speak less.", character: "Milo/Milan" },
        { text: "Friends are everything.", character: "Rhea/Rayan" },
        { text: "The soul knows the way.", character: "Dev" }
      ]
    },
    {
      question: "Choose a hobby:",
      options: [
        { text: "Side hustle or startup ideas", character: "Nicky/Nicole" },
        { text: "Volunteering or supporting friends", character: "Sara/Saran" },
        { text: "Comedy or mimicry", character: "Ajju/Ajay" },
        { text: "Hacking, coding, or DIY", character: "Kai/Kairav" },
        { text: "Painting, writing, or music", character: "Lina/Leo" },
        { text: "Sports or leadership roles", character: "Zayn/Zayna" },
        { text: "Debate, activism, or journaling", character: "Tara/Taran" },
        { text: "Solving riddles or reading", character: "Milo/Milan" },
        { text: "Planning events or traveling", character: "Rhea/Rayan" },
        { text: "Yoga or philosophy", character: "Dev" }
      ]
    },
    {
      question: "What makes you different?",
      options: [
        { text: "I'm always ahead of the curve", character: "Nicky/Nicole" },
        { text: "I feel people's emotions", character: "Sara/Saran" },
        { text: "I bring laughter everywhere", character: "Ajju/Ajay" },
        { text: "I find patterns no one sees", character: "Kai/Kairav" },
        { text: "I bring art to life", character: "Lina/Leo" },
        { text: "I take charge easily", character: "Zayn/Zayna" },
        { text: "I challenge norms", character: "Tara/Taran" },
        { text: "I solve things silently", character: "Milo/Milan" },
        { text: "I bring people together", character: "Rhea/Rayan" },
        { text: "I ask the big questions", character: "Dev" }
      ]
    },
    {
      question: "Pick a symbol:",
      options: [
        { text: "🔥", character: "Nicky/Nicole" },
        { text: "💗", character: "Sara/Saran" },
        { text: "😜", character: "Ajju/Ajay" },
        { text: "💡", character: "Kai/Kairav" },
        { text: "🎨", character: "Lina/Leo" },
        { text: "🦁", character: "Zayn/Zayna" },
        { text: "⚡", character: "Tara/Taran" },
        { text: "🧠", character: "Milo/Milan" },
        { text: "🎉", character: "Rhea/Rayan" },
        { text: "🧘", character: "Dev" }
      ]
    },
    {
      question: "How do you handle stress?",
      options: [
        { text: "Work harder to solve the problem", character: "Nicky/Nicole" },
        { text: "Talk it out with someone", character: "Sara/Saran" },
        { text: "Make jokes about it", character: "Ajju/Ajay" },
        { text: "Analyze and find a solution", character: "Kai/Kairav" },
        { text: "Express it through art", character: "Lina/Leo" },
        { text: "Take charge of the situation", character: "Zayn/Zayna" },
        { text: "Challenge what's causing the stress", character: "Tara/Taran" },
        { text: "Withdraw to think it through", character: "Milo/Milan" },
        { text: "Surround myself with friends", character: "Rhea/Rayan" },
        { text: "Meditate and reflect", character: "Dev" }
      ]
    }
  ];

  const [fontsLoaded] = useFonts({
    CustomFont: require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
    BoldFont: require("../assets/fonts/Quicksand/static/Quicksand-Bold.ttf"),
  });

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserId(user.uid);
        setEmail(user.email);
      }
    });

    return () => unsubscribe();
  }, []);

  if (!fontsLoaded) {
    return null;
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: "#0a0a0a",
      padding: width * 0.05,
    },
    title: {
      fontSize: 28,
      fontFamily: "BoldFont",
      color: "white",
      textAlign: "center",
      marginVertical: 20,
      letterSpacing: 0.5,
    },
    profile: {
      alignItems: "center",
      marginTop: height * 0.02,
      flexDirection: "row",
      justifyContent: "center",
      marginBottom: 20,
    },
    imageContainer: {
      position: "relative",
      width: width * 0.35,
      height: width * 0.35,
      marginRight: width * 0.05,
    },
    image: {
      width: "100%",
      height: "100%",
      borderRadius: width * 0.175,
      borderWidth: 2,
      borderColor: "#333",
    },
    editIcon: {
      position: "absolute",
      bottom: 5,
      right: 5,
      backgroundColor: "#1a1a1a",
      borderRadius: 20,
      padding: 8,
      borderWidth: 1,
      borderColor: "#444",
    },
    characterContainer: {
      width: width * 0.35,
      height: width * 0.35,
      borderRadius: width * 0.175,
      backgroundColor: "#1a1a1a",
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 2,
      borderColor: "#333",
    },
    selectedCharacterName: {
      marginTop: 10,
      color: "white",
      fontFamily: "CustomFont",
      fontSize: 16,
      textAlign: "center",
    },
    infoContainer: {
      width: "100%",
      marginTop: 10,
    },
    infoBox: {
      backgroundColor: "#1a1a1a",
      borderRadius: 12,
      padding: 15,
      marginVertical: 8,
      borderWidth: 1,
      borderColor: "#333",
    },
    infoLabel: {
      fontSize: 14,
      fontFamily: "CustomFont",
      color: "#aaa",
      marginBottom: 5,
    },
    input: {
      backgroundColor: "#252525",
      borderRadius: 8,
      padding: 12,
      color: "white",
      fontSize: 16,
      fontFamily: "CustomFont",
      borderWidth: 1,
      borderColor: "#333",
    },
    saveButton: {
      backgroundColor: "lightblue",
      borderRadius: 25,
      padding: 16,
      marginTop: 25,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: "#ff6b6b",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 6,
      elevation: 5,
    },
    saveButtonText: {
      fontSize: 18,
      color: "black",
      fontFamily: "BoldFont",
    },
    modalContainer: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: "rgba(0,0,0,0.9)",
    },
    modalContent: {
      backgroundColor: "#0a0a0a",
      borderRadius: 20,
      width: width * 0.9,
      maxHeight: height * 0.8,
      padding: 25,
      borderWidth: 1,
      borderColor: "#333",
    },
    closeButton: {
      position: "absolute",
      bottom: -60,
      alignSelf: "center",
      backgroundColor: "#333",
      borderRadius: 30,
      padding: 15,
      width: 60,
      height: 60,
      justifyContent: "center",
      alignItems: "center",
    },
    testQuestion: {
      fontSize: 20,
      fontFamily: "BoldFont",
      color: "white",
      marginBottom: 25,
      textAlign: "center",
      lineHeight: 28,
    },
    testOption: {
      backgroundColor: "#1a1a1a",
      borderRadius: 12,
      padding: 15,
      marginVertical: 8,
      borderWidth: 1,
      borderColor: "#333",
    },
    testOptionText: {
      fontSize: 16,
      color: "white",
      fontFamily: "CustomFont",
      textAlign: "center",
    },
    characterImage: {
      width: width * 0.4,
      height: width * 0.4,
      borderRadius: width * 0.2,
      alignSelf: "center",
      borderWidth: 3,
      borderColor: "#ff6b6b",
      marginBottom: 20,
    },
    characterName: {
      fontSize: 24,
      color: "white",
      fontFamily: "BoldFont",
      textAlign: "center",
      marginVertical: 10,
    },
    characterTraits: {
      fontSize: 16,
      color: "#ccc",
      fontFamily: "CustomFont",
      textAlign: "center",
      marginVertical: 10,
      lineHeight: 22,
    },
    characterQuote: {
      fontSize: 16,
      color: "#ff6b6b",
      fontFamily: "CustomFont",
      textAlign: "center",
      marginTop: 15,
      fontStyle: "italic",
    },
    cyc: {
      fontSize: 26,
      color: "white",
      fontFamily: "BoldFont",
      textAlign: "center",
      marginBottom: 20,
      letterSpacing: 0.5,
    },
    progressText: {
      fontSize: 14,
      color: "#aaa",
      fontFamily: "CustomFont",
      textAlign: "center",
      marginBottom: 15,
    },
    progressBarContainer: {
      height: 5,
      backgroundColor: "#333",
      borderRadius: 5,
      marginBottom: 20,
      overflow: "hidden",
    },
    progressBar: {
      height: "100%",
      backgroundColor: "#ff6b6b",
      borderRadius: 5,
    },
    testContainer: {
      paddingBottom: 20,
    },
    selectedOption: {
      backgroundColor: "#ff6b6b",
      borderColor: "#ff6b6b",
    },
    selectedOptionText: {
      color: "white",
      fontFamily: "BoldFont",
    },
  });


  const handleSave = async () => {
    if (!name || !email || !dob || !city) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    try {
      const userDocRef = doc(firestore, "users", userId);
      const userDocSnap = await getDoc(userDocRef);

      const characterData = {
        name: selectedCharacterName,
        traits: characters[selectedCharacterName]?.traits || "",
        quote: characters[selectedCharacterName]?.quote || ""
      };

      if (userDocSnap.exists()) {
        await updateDoc(userDocRef, {
          name,
          email,
          dob,
          city,
          image: image || "",
          selectedCharacterName : selectedCharacterName || "",
          selectedCharacter: selectedImage || "",
          characterData,
          timestamp: serverTimestamp(),
        });
      } else {
        await setDoc(userDocRef, {
          name,
          email,
          dob,
          city,
          image: image || "",
          selectedCharacterName : selectedCharacterName || "",
          selectedCharacter: selectedImage || "",
          characterData,
          timestamp: serverTimestamp(),
        });
      }

      Alert.alert("Success", "Profile updated successfully!");
      router.push("login");
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "An error occurred while saving the profile.");
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handleAnswerSelect = (character) => {
    const newAnswers = [...testAnswers];
    newAnswers[currentQuestion] = character;
    setTestAnswers(newAnswers);

    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      calculateResult();
    }
  };

  const calculateResult = () => {
    const characterCounts = {};
    testAnswers.forEach(answer => {
      if (answer) {
        characterCounts[answer] = (characterCounts[answer] || 0) + 1;
      }
    });

    let resultCharacter = "Dev";
    let maxCount = 0;
    for (const [character, count] of Object.entries(characterCounts)) {
      if (count > maxCount) {
        maxCount = count;
        resultCharacter = character;
      }
    }

    const character = characters[resultCharacter].male;
    setSelectedImage(character.image);
    setSelectedCharacterName(character.name);
    setTestCompleted(true);
  };
  
  const router = useRouter();
  const renderTest = () => (
    <ScrollView contentContainerStyle={styles.testContainer}>
      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBar, { 
          width: `${((currentQuestion + 1) / questions.length) * 100}%` 
        }]} />
      </View>
      <Text style={styles.progressText}>
        Question {currentQuestion + 1} of {questions.length}
      </Text>
      <Text style={styles.testQuestion}>
        {questions[currentQuestion].question}
      </Text>
      {questions[currentQuestion].options.map((option, index) => (
        <TouchableOpacity
          key={index}
          style={[
            styles.testOption,
            testAnswers[currentQuestion] === option.character && styles.selectedOption
          ]}
          onPress={() => handleAnswerSelect(option.character)}
        >
          <Text style={[
            styles.testOptionText,
            testAnswers[currentQuestion] === option.character && styles.selectedOptionText
          ]}>
            {option.text}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderCharacter = () => (
    <ScrollView>
      <Image source={selectedImage} style={styles.characterImage} />
      <Text style={styles.characterName}>{selectedCharacterName}</Text>
      <Text style={styles.characterTraits}>
        {characters[selectedCharacterName]?.traits}
      </Text>
      <Text style={styles.characterQuote}>
        "{characters[selectedCharacterName]?.quote}"
      </Text>
      <TouchableOpacity
        style={styles.closeButton}
        onPress={() => setModalVisible(false)}
      >
        <MaterialIcons name="check" size={30} color="white" />
      </TouchableOpacity>
    </ScrollView>
  );
  
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
      keyboardVerticalOffset={Platform.OS === "ios" ? 60 : 0}
    >
      <ScrollView 
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.container}>
          <Text style={styles.title}>Update Profile</Text>
          
          <View style={styles.profile}>
            <TouchableOpacity style={styles.imageContainer} onPress={pickImage}>
              <Image
                source={
                  image
                    ? { uri: image }
                    : require("../assets/images/avatars/nicky.jpg")
                }
                style={styles.image}
              />
              <View style={styles.editIcon}>
                <MaterialIcons name="edit" size={20} color="white" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setModalVisible(true)}
            >
              <View style={styles.characterContainer}>
                {selectedImage ? (
                  <Image 
                    source={selectedImage} 
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: width * 0.175,
                    }} 
                  />
                ) : (
                  <MaterialIcons name="person" size={50} color="#555" />
                )}
              </View>
              <Text style={styles.selectedCharacterName}>
                {selectedCharacterName || "Select Character"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoContainer}>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor="#666"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Email</Text>
              <TextInput
                style={[styles.input, { color: "#aaa" }]}
                placeholder="Your email address"
                placeholderTextColor="#666"
                value={email}
                onChangeText={setEmail}
                editable={false}
                keyboardType="email-address"
              />
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>Date of Birth</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/YYYY"
                placeholderTextColor="#666"
                value={dob}
                onChangeText={setDob}
                keyboardType="numbers-and-punctuation"
              />
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>City</Text>
              <TextInput
                style={styles.input}
                placeholder="Where you live"
                placeholderTextColor="#666"
                value={city}
                onChangeText={setCity}
                autoCapitalize="words"
              />
            </View>
          </View>

          <TouchableOpacity 
            onPress={handleSave} 
            style={styles.saveButton}
            activeOpacity={0.8}
          >
            <Text style={styles.saveButtonText}>Save Profile</Text>
          </TouchableOpacity>

          <Modal
            visible={modalVisible}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setModalVisible(false)}
          >
            <View style={styles.modalContainer}>
              <View style={styles.modalContent}>
                <Text style={styles.cyc}>
                  {testCompleted ? "Your Character" : "Choose Your Character"}
                </Text>
                {testCompleted ? renderCharacter() : renderTest()}
              </View>
            </View>
          </Modal>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default UpdateProfile;