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
import * as Location from "expo-location";
import Icon from "react-native-vector-icons/Ionicons";
import { useFonts } from "expo-font";
import { getFirestore, collection, getDocs, addDoc } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import MapView, { Marker } from "react-native-maps";

const { width, height } = Dimensions.get("window");

const Confess = () => {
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
  const [location, setLocation] = useState(null);
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [mapRegion, setMapRegion] = useState(null);
  const [tempLocation, setTempLocation] = useState(null);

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

  const getLocation = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      alert("Permission to access location was denied. Please enable it in settings.");
      return;
    }

    let loc = await Location.getCurrentPositionAsync({});
    const initialCoords = {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
    };
    setTempLocation(initialCoords);
    setMapRegion({
      ...initialCoords,
      latitudeDelta: 0.0922,
      longitudeDelta: 0.0421,
    });
    setIsMapVisible(true);
  };

  const sendConfession = async () => {
    if (!selectedRecipient || !inputText || !location) {
      alert("Please select a recipient, enter a message, and select a location.");
      return;
    }

    try {
      const firestore = getFirestore();
      await addDoc(collection(firestore, "confess"), {
        senderId: currentUserId,
        receiverId: selectedRecipient.id,
        text: inputText,
        image: selectedImage || "",
        anonymous: isAnonymous,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        timestamp: new Date(),
      });
      setIsModalVisible(false);
      setInputText("");
      setSelectedImage(null);
      setSelectedRecipient(null);
      setLocation(null);
      alert("Confession sent successfully!");
    } catch (error) {
      console.error("Error sending confession:", error);
      alert("Failed to send confession. Please try again.");
    }
  };

  if (!fontsLoaded) {
    return <ActivityIndicator size="large" color="pink" />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Icon name="arrow-back" size={width * 0.065} color="white" />
        </TouchableOpacity>
        <Text style={styles.title}>Confess</Text>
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
          placeholder="Enter your confession..."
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
            <TouchableOpacity style={styles.locationButton} onPress={getLocation}>
              <Text style={styles.locationButtonText}>Select Location</Text>
            </TouchableOpacity>
            <View style={styles.snd}>
              <Text style={styles.tt}>Send Anonymously</Text>
              <Switch value={isAnonymous} onValueChange={setIsAnonymous} />
            </View>
            <TouchableOpacity style={styles.sndd} onPress={sendConfession}>
              <Text style={styles.tt}>Send</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Map Selection Modal */}
      <Modal visible={isMapVisible} transparent animationType="slide">
        <View style={styles.mapModalContainer}>
          <MapView
            style={styles.map}
            region={mapRegion}
            onRegionChangeComplete={setMapRegion}
          >
            {tempLocation && (
              <Marker
                coordinate={tempLocation}
                draggable
                onDragEnd={(e) => setTempLocation(e.nativeEvent.coordinate)}
              />
            )}
          </MapView>
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={() => {
              setLocation(tempLocation);
              setIsMapVisible(false);
            }}
          >
            <Text style={styles.confirmButtonText}>Confirm</Text>
          </TouchableOpacity>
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
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    width: width * 0.9,
    backgroundColor: "white",
    borderRadius: 10,
    padding: 20,
    maxHeight: height * 0.8,
  },
  closeButton: {
    alignSelf: "flex-end",
  },
  searchInput: {
    borderColor: "gray",
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
  },
  userRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
  },
  recipient: {
    fontSize: 16,
  },
  locationButton: {
    backgroundColor: "pink",
    padding: 10,
    borderRadius: 15,
    marginTop: 10,
  },
  locationButtonText: {
    color: "black",
    fontSize: 16,
    textAlign: "center",
  },
  snd: {
    justifyContent: "center",
    backgroundColor: "pink",
    padding: 10,
    borderRadius: 15,
    textAlign: "center",
    flexDirection: "row",
    marginTop: 10,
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
  mapModalContainer: {
    flex: 1,
    width: "100%",
    height: "100%",
    justifyContent: "flex-end",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  map: {
    width: "100%",
    height: "90%",
  },
  confirmButton: {
    backgroundColor: "pink",
    padding: 15,
    borderRadius: 25,
    margin: 20,
  },
  confirmButtonText: {
    color: "black",
    fontSize: width * 0.05,
    fontFamily: "Cus",
    textAlign: "center",
  },
});

export default Confess;