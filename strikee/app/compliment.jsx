import React, { useState, useEffect } from "react";
import {
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
  TextInput,
  Image,
  Modal,
  FlatList,
  Switch,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import Icon from "react-native-vector-icons/Ionicons";
import { useFonts } from "expo-font";
import { getFirestore, collection, getDocs, addDoc } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const { width, height } = Dimensions.get("window");

const Compliment = () => {
  const router = useRouter();
  const [selectedImage, setSelectedImage] = useState(null);
  const [inputText, setInputText] = useState("");
  const [currentUserId, setCurrentUserId] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [users, setUsers] = useState([]);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [loading, setLoading] = useState(false);

  const [fontsLoaded] = useFonts({
    "Cus": require("../assets/fonts/Quicksand/Quicksand-VariableFont_wght.ttf"),
    
  });

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUserId(user ? user.uid : null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        if (!currentUserId) return;
        setLoading(true);
        const firestore = getFirestore();
        const usersRef = collection(firestore, "users");
        const querySnapshot = await getDocs(usersRef);
        const data = [];
        querySnapshot.forEach((doc) => {
          if (doc.id !== currentUserId) {
            data.push({ id: doc.id, ...doc.data() });
          }
        });
        setUsers(data);
      } catch (error) {
        console.error("Error fetching users:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [currentUserId]);

  const sendCompliment = async () => {
    if (!selectedRecipient || !inputText) return;

    try {
      const firestore = getFirestore();
      await addDoc(collection(firestore, "compliments"), {
        senderId: currentUserId,
        receiverId: selectedRecipient.id,
        text: inputText,
        image: selectedImage || "",
        anonymous: isAnonymous,
      });
      setIsModalVisible(false);
      setInputText("");
      setSelectedImage(null);
      setSelectedRecipient(null);
    } catch (error) {
      console.error("Error sending compliment:", error);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      alert("Sorry, we need camera roll permissions to make this work!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="pink" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Icon name="arrow-back" size={width * 0.065} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Compliment</Text>
      </View>
      <View style={styles.content}>
        {selectedImage && (
          <Image source={{ uri: selectedImage }} style={styles.imagePreview} />
        )}
        <TouchableOpacity style={styles.uploadButton} onPress={pickImage}>
          <Text style={styles.uploadButtonText}>Upload Image</Text>
        </TouchableOpacity>
        <TextInput
          style={styles.inputField}
          placeholder="Enter your message..."
          placeholderTextColor="gray"
          multiline={true}
          onChangeText={setInputText}
          value={inputText}
        />
        <TouchableOpacity
          style={styles.sendButton}
          onPress={() => setIsModalVisible(true)}
        >
          <Text style={styles.sendButtonText}>Send</Text>
        </TouchableOpacity>
      </View>
      <Modal visible={isModalVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setIsModalVisible(false)}
            >
              <Icon name="close" size={width * 0.07} color="black" />
            </TouchableOpacity>
            <TextInput
              style={styles.searchInput}
              placeholder="Search user..."
              placeholderTextColor="gray"
              value={searchText}
              onChangeText={setSearchText}
            />
            {loading ? (
              <ActivityIndicator size="large" color="pink" />
            ) : (
              <FlatList
                data={users.filter((user) =>
                  user.name.toLowerCase().includes(searchText.toLowerCase())
                )}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.userRow}
                    onPress={() => setSelectedRecipient(item)}
                  >
                    <Text style={styles.recipient}>{item.name}</Text>
                    {selectedRecipient?.id === item.id && (
                      <Icon name="checkmark-circle" size={24} color="green" />
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
            <View style={styles.snd}>
              <Text style={styles.tt}>Send Anonymously</Text>
              <Switch value={isAnonymous} onValueChange={setIsAnonymous} />
            </View>
            <TouchableOpacity style={styles.sndd} onPress={sendCompliment}>
              <Text style={styles.tt}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
    paddingHorizontal: width * 0.05,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: height * 0.03,
    marginBottom: height * 0.02,
  },
  snd: {
    justifyContent: 'center',
    backgroundColor: "pink",
    padding: 10,
    borderRadius: 15,
    textAlign: "center",
    flexDirection: "row",
  },
  sndd: {
    backgroundColor: "pink",
    padding: 10,
    borderRadius: 15,
    textAlign: "center",
    marginTop: 12,
  },
  tt: {
    alignSelf: "center",
    color: "black",
    fontSize: width * 0.059,
    marginLeft: width * 0.02,
    fontFamily: "Cus",
  },
  title: {
    color: "white",
    fontSize: width * 0.079,
    marginLeft: width * 0.04,
    fontFamily: "Cus",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  imagePreview: {
    width: width * 0.8,
    height: width * 0.8,
    borderWidth: 2,
    borderColor: "pink",
    borderRadius: 10,
    marginBottom: height * 0.02,
  },
  uploadButton: {
    backgroundColor: "pink",
    paddingVertical: height * 0.02,
    paddingHorizontal: width * 0.1,
    borderWidth: 3,
    borderColor: "white",
    borderRadius: 25,
    marginBottom: height * 0.03,
  },
  uploadButtonText: {
    color: "black",
    fontSize: width * 0.06,
    fontFamily: "Cus",
    textAlign: "center",
  },
  inputField: {
    borderColor: "gray",
    borderWidth: 1,
    borderRadius: 5,
    color: "white",
    width: width * 0.8,
    padding: width * 0.04,
    fontSize: width * 0.04,
    height: height * 0.2,
    textAlignVertical: "top",
    backgroundColor: "#1a1a1a",
  },
  sendButton: {
    backgroundColor: "pink",
    paddingVertical: height * 0.02,
    paddingHorizontal: width * 0.1,
    borderWidth: 3,
    borderColor: "white",
    borderRadius: 25,
    marginTop: height * 0.03,
  },
  sendButtonText: {
    color: "black",
    fontSize: width * 0.06,
    fontFamily: "Cus",
    textAlign: "center",
  },
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.8)",
  },
  modalContent: {
    backgroundColor: "white",
    width: width * 0.9,
    padding: width * 0.05,
    borderRadius: 15,
  },
  closeButton: {
    alignSelf: "flex-end",
    marginBottom: height * 0.02,
  },
  searchInput: {
    borderColor: "gray",
    borderWidth: 1,
    borderRadius: 5,
    padding: width * 0.04,
    fontSize: width * 0.04,
    marginBottom: height * 0.02,
  },
  recipient: {
    padding: width * 0.04,
    fontSize: width * 0.05,
    color: "black",
    fontFamily: "Cus",
  },
  userRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: width * 0.01,
  },
});

export default Compliment;